import { Router, type Request, type Response } from "express";
import { getSlackClient } from "../lib/slack";
import { getConfig, saveConfig, sendMonthlyReminder, sendDmToManagers } from "../lib/reminders";

const router = Router();

router.get("/slack/config", async (_req: Request, res: Response) => {
  try {
    const config = await getConfig();
    res.json(config);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/slack/config", async (req: Request, res: Response) => {
  try {
    const { enabled, channelId, dayOfMonth } = req.body;
    await saveConfig({
      enabled: !!enabled,
      channelId: channelId || "",
      dayOfMonth: dayOfMonth ?? 25,
    });
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/slack/channels", async (_req: Request, res: Response) => {
  try {
    const slack = await getSlackClient();
    const result = await slack.conversations.list({
      types: "public_channel,private_channel",
      limit: 200,
      exclude_archived: true,
    });
    const channels = (result.channels ?? []).map((c) => ({
      id: c.id!,
      name: c.name!,
    }));
    res.json(channels);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/slack/test", async (_req: Request, res: Response) => {
  try {
    const result = await sendMonthlyReminder();
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/slack/dm-managers", async (_req: Request, res: Response) => {
  try {
    const result = await sendDmToManagers();
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
