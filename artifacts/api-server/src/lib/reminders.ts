import { getSlackClient } from "./slack";
import { getStaffList } from "./auth";
import { db } from "@workspace/db";
import { perfDataTable } from "@workspace/db/schema";
import { and, eq } from "drizzle-orm";

const MOS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

interface ReminderConfig {
  enabled: boolean;
  channelId: string;
  dayOfMonth: number;
}

const SYSTEM_ID = "system";

async function getConfig(): Promise<ReminderConfig> {
  try {
    const rows = await db
      .select()
      .from(perfDataTable)
      .where(and(eq(perfDataTable.personId, SYSTEM_ID), eq(perfDataTable.dataType, "slack_config")))
      .limit(1);
    const data = rows[0]?.data as any;
    if (data) return data;
  } catch {}
  return { enabled: false, channelId: "", dayOfMonth: 25 };
}

async function saveConfig(config: ReminderConfig) {
  const existing = await db
    .select()
    .from(perfDataTable)
    .where(and(eq(perfDataTable.personId, SYSTEM_ID), eq(perfDataTable.dataType, "slack_config")))
    .limit(1);

  if (existing.length > 0) {
    await db
      .update(perfDataTable)
      .set({ data: config as any, updatedAt: new Date() })
      .where(and(eq(perfDataTable.personId, SYSTEM_ID), eq(perfDataTable.dataType, "slack_config")));
  } else {
    await db
      .insert(perfDataTable)
      .values({ personId: SYSTEM_ID, dataType: "slack_config", data: config as any });
  }
}

async function sendMonthlyReminder() {
  const config = await getConfig();
  if (!config.enabled || !config.channelId) return { sent: false, reason: "not configured" };

  const now = new Date();
  const mo = MOS[now.getMonth()];
  const staff = await getStaffList();
  const managers = staff.filter((s) => !s.mgr || staff.some((o) => o.mgr === s.id));
  const managerNames = managers.map((m) => m.name).join(", ");

  const slack = await getSlackClient();

  await slack.chat.postMessage({
    channel: config.channelId,
    text: `📊 *Monthly Performance Reminder — ${mo}*\n\nHey team! It's time to update scores and goals for ${mo}.\n\n*Managers* (${managerNames}):\n• Score your team's Impact Factors & Conduct\n• Review and update team goals\n• Schedule your 1:1s if you haven't already\n\n*Everyone*:\n• Check in on your goals progress\n• Add any notes to your performance tracker\n\nHead to Kyra to get started! 🚀`,
  });

  return { sent: true, month: mo };
}

async function sendDmToManagers() {
  const config = await getConfig();
  const slack = await getSlackClient();

  const now = new Date();
  const mo = MOS[now.getMonth()];
  const staff = await getStaffList();
  const managers = staff.filter((s) => staff.some((o) => o.mgr === s.id));

  if (managers.length === 0) return { sent: false, reason: "no managers found" };

  const usersRes = await slack.users.list({ limit: 500 });
  const slackUsers = usersRes.members ?? [];

  let sentCount = 0;
  const errors: string[] = [];

  for (const mgr of managers) {
    if (!mgr.email) {
      errors.push(`${mgr.name}: no email set`);
      continue;
    }

    const slackUser = slackUsers.find(
      (u) => u.profile?.email?.toLowerCase() === mgr.email!.toLowerCase()
    );

    if (!slackUser || !slackUser.id) {
      errors.push(`${mgr.name}: no matching Slack user for ${mgr.email}`);
      continue;
    }

    try {
      const dm = await slack.conversations.open({ users: slackUser.id });
      if (!dm.channel?.id) {
        errors.push(`${mgr.name}: could not open DM`);
        continue;
      }

      const directReports = staff.filter((s) => s.mgr === mgr.id);
      const names = directReports.map((d) => d.name).join(", ");

      await slack.chat.postMessage({
        channel: dm.channel.id,
        text: `📊 *Performance Reminder — ${mo}*\n\nHi ${mgr.name}! Here's your monthly reminder:\n\n• *Score* Impact Factors & Conduct for your team (${names})\n• *Review* and update team goals\n• *Schedule* your 1:1s if you haven't already\n\nHead to Kyra to get started! 🚀`,
      });
      sentCount++;
    } catch (err: any) {
      errors.push(`${mgr.name}: ${err.message}`);
    }
  }

  return {
    sent: sentCount > 0,
    sentCount,
    totalManagers: managers.length,
    errors: errors.length > 0 ? errors : undefined,
  };
}

let reminderInterval: ReturnType<typeof setInterval> | null = null;

function startScheduler() {
  if (reminderInterval) clearInterval(reminderInterval);

  reminderInterval = setInterval(async () => {
    try {
      const config = await getConfig();
      if (!config.enabled) return;

      const now = new Date();
      if (now.getDate() === config.dayOfMonth && now.getHours() === 9 && now.getMinutes() === 0) {
        await sendMonthlyReminder();
      }
    } catch (err) {
      console.error("Reminder check failed:", err);
    }
  }, 60_000);
}

export { getConfig, saveConfig, sendMonthlyReminder, sendDmToManagers, startScheduler };
