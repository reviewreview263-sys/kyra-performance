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

export { getConfig, saveConfig, sendMonthlyReminder, startScheduler };
