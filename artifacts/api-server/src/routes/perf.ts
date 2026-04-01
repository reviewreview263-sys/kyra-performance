import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { perfDataTable } from "@workspace/db/schema";
import { and, eq } from "drizzle-orm";
import {
  GetScoresResponse,
  SaveScoresBody,
  GetNotesResponse,
  SaveNotesBody,
  GetGoalsResponse,
  SaveGoalsBody,
  GetMeetingsResponse,
  SaveMeetingsBody,
  GenerateProfileBody,
  GenerateProfileResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function getRecord(personId: string, dataType: string) {
  const rows = await db
    .select()
    .from(perfDataTable)
    .where(
      and(
        eq(perfDataTable.personId, personId),
        eq(perfDataTable.dataType, dataType)
      )
    )
    .limit(1);
  return rows[0] ?? null;
}

async function upsertRecord(personId: string, dataType: string, data: unknown) {
  const existing = await getRecord(personId, dataType);
  if (existing) {
    await db
      .update(perfDataTable)
      .set({ data: data as Record<string, unknown>, updatedAt: new Date() })
      .where(
        and(
          eq(perfDataTable.personId, personId),
          eq(perfDataTable.dataType, dataType)
        )
      );
  } else {
    await db.insert(perfDataTable).values({
      personId,
      dataType,
      data: data as Record<string, unknown>,
    });
  }
}

router.get("/bonus/:personId", async (req, res) => {
  const { personId } = req.params;
  const row = await getRecord(personId, "bonus");
  res.json(row?.data ?? {});
});

router.put("/bonus/:personId", async (req, res) => {
  const { personId } = req.params;
  const data = req.body;
  if (typeof data !== "object" || data === null) {
    res.status(400).json({ error: "Invalid bonus data" });
    return;
  }
  await upsertRecord(personId, "bonus", data);
  res.json(data);
});

router.post("/bonus/:personId/suggest", async (req, res) => {
  const { personId } = req.params;
  const { personName, personRole, quarter, scores, goals, meetings, criteria } = req.body;

  const apiKey = process.env["AI_INTEGRATIONS_ANTHROPIC_API_KEY"] || process.env["ANTHROPIC_API_KEY"];
  const baseUrl = process.env["AI_INTEGRATIONS_ANTHROPIC_BASE_URL"] || "https://api.anthropic.com";
  if (!apiKey) {
    res.status(500).json({ error: "Anthropic API key not configured" });
    return;
  }

  const quarterMonths: Record<string, number[]> = {
    Q1: [0, 1, 2], Q2: [3, 4, 5], Q3: [6, 7, 8], Q4: [9, 10, 11],
  };
  const months = quarterMonths[quarter] || [0, 1, 2];
  const MOS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  let scoresBlock = "PERFORMANCE SCORES THIS QUARTER:\n";
  if (scores && criteria) {
    const allItems = [...(criteria.ifItems || []), ...(criteria.bhItems || [])];
    for (const item of allItems) {
      const itemScores = scores[item.id];
      if (!itemScores) continue;
      const vals = months.map(m => itemScores[m]?.v).filter((v: any) => v != null);
      if (vals.length === 0) continue;
      const avg = vals.reduce((a: number, b: number) => a + b, 0) / vals.length;
      scoresBlock += `- ${item.t} (weight: ${item.w}): ${vals.map((v: number, i: number) => `${MOS[months[i]]}=${v}`).join(", ")} → avg ${avg.toFixed(1)}\n`;
    }
  }

  let goalsBlock = "GOALS:\n";
  if (goals && goals.length > 0) {
    for (const g of goals) {
      goalsBlock += `- ${g.title} [status: ${g.status}, progress: ${g.progress ?? "?"}%${g.priority ? `, priority: ${g.priority}` : ""}]\n`;
    }
  } else {
    goalsBlock += "None set.\n";
  }

  let meetingsBlock = "1:1 MEETING SUMMARIES THIS QUARTER:\n";
  if (meetings && meetings.length > 0) {
    const qMeetings = meetings.filter((m: any) => {
      const d = new Date(m.date);
      return months.includes(d.getMonth());
    });
    if (qMeetings.length > 0) {
      for (const m of qMeetings) {
        meetingsBlock += `--- ${m.date}: ${m.title} ---\n${(m.text || "").slice(0, 800)}\n\n`;
      }
    } else {
      meetingsBlock += "No meetings this quarter.\n";
    }
  } else {
    meetingsBlock += "No meetings recorded.\n";
  }

  const prompt = `You are a performance management AI. Based on the following evidence for ${personName} (${personRole}), suggest a quarterly bonus score for ${quarter}.

Score scale: 1.0-4.0 where ≥3.5=Exceeds Expectations, 2.5-3.4=Meets Expectations, 1.5-2.4=Below Expectations, <1.5=Critical.

${scoresBlock}
${goalsBlock}
${meetingsBlock}

Return ONLY valid JSON:
{
  "suggestedScore": <number 1.0-4.0 to one decimal>,
  "rationale": "<2-3 sentence evidence-based justification referencing specific scores, goals, and meeting themes>",
  "strengths": ["<specific strength>", "<specific strength>"],
  "concerns": ["<specific concern or gap>"],
  "recommendation": "<one sentence recommendation for the manager>"
}

Be specific, reference actual data points. Do not use generic language.`;

  try {
    const resp = await fetch(`${baseUrl}/v1/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 1024,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    const aiData = (await resp.json()) as { content?: Array<{ type: string; text: string }> };
    const raw = aiData.content?.find((b) => b.type === "text")?.text ?? "{}";
    const parsed = JSON.parse(raw.replace(/```json|```/g, "").trim());
    res.json(parsed);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/scores/:personId", async (req, res) => {
  const { personId } = req.params;
  const row = await getRecord(personId, "scores");
  const data = GetScoresResponse.parse(row?.data ?? {});
  res.json(data);
});

router.put("/scores/:personId", async (req, res) => {
  const { personId } = req.params;
  const body = SaveScoresBody.parse(req.body);
  await upsertRecord(personId, "scores", body);
  res.json(body);
});

router.get("/notes/:personId", async (req, res) => {
  const { personId } = req.params;
  const row = await getRecord(personId, "notes");
  const data = GetNotesResponse.parse(row?.data ?? {});
  res.json(data);
});

router.put("/notes/:personId", async (req, res) => {
  const { personId } = req.params;
  const body = SaveNotesBody.parse(req.body);
  await upsertRecord(personId, "notes", body);
  res.json(body);
});

router.get("/goals/:personId", async (req, res) => {
  const { personId } = req.params;
  const row = await getRecord(personId, "goals");
  const data = GetGoalsResponse.parse(row?.data ?? []);
  res.json(data);
});

router.put("/goals/:personId", async (req, res) => {
  const { personId } = req.params;
  const body = SaveGoalsBody.parse(req.body);
  await upsertRecord(personId, "goals", body);
  res.json(body);
});

router.get("/meetings/:personId", async (req, res) => {
  const { personId } = req.params;
  const row = await getRecord(personId, "meetings");
  const data = GetMeetingsResponse.parse(row?.data ?? []);
  res.json(data);
});

router.put("/meetings/:personId", async (req, res) => {
  const { personId } = req.params;
  const body = SaveMeetingsBody.parse(req.body);
  await upsertRecord(personId, "meetings", body);
  res.json(body);
});

router.post("/goals/:personId/suggest", async (req, res) => {
  const { transcript, sessionTitle, existingGoals = [] } = req.body;

  if (!transcript?.trim()) {
    res.status(400).json({ error: "Transcript is required" });
    return;
  }

  const apiKey = process.env["AI_INTEGRATIONS_ANTHROPIC_API_KEY"] || process.env["ANTHROPIC_API_KEY"];
  const baseUrl = process.env["AI_INTEGRATIONS_ANTHROPIC_BASE_URL"] || "https://api.anthropic.com";

  if (!apiKey) {
    res.status(500).json({ error: "Anthropic API key not configured" });
    return;
  }

  const existingBlock = (existingGoals as any[]).length
    ? (existingGoals as any[]).map((g: any) => `- ${g.title} [${g.status}, priority: ${g.priority}]`).join("\n")
    : "None";

  const prompt = `Analyse this 1:1 transcript. Extract max 3 improvement areas as trackable goals. Each must have:
- title: one-line outcome (a result, not a task)
- why: commercial consequence if not fixed (tie to NRR/delivery/NPS where possible)
- measure: exactly how success is verified — a number, date, or observable behaviour
- deadline: YYYY-MM-DD (default = end of next month)
- priority: critical | high | medium
- source_quote: exact phrase from transcript that surfaced this
- category: Commercial | Delivery | Client | Development | Process

If the same issue appears in existing goals, flag as recurring instead of duplicating. Return JSON array only, no markdown.

EXISTING GOALS:
${existingBlock}

TRANSCRIPT (Session: "${sessionTitle}"):
${transcript}`;

  const resp = await fetch(`${baseUrl}/v1/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 2048,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  const aiData = (await resp.json()) as { content?: Array<{ type: string; text: string }> };
  const raw = aiData.content?.find((b) => b.type === "text")?.text ?? "[]";

  let suggestions: unknown[];
  try {
    const parsed = JSON.parse(raw.replace(/```json|```/g, "").trim());
    suggestions = Array.isArray(parsed) ? parsed : [parsed];
  } catch {
    suggestions = [];
  }

  res.json({ suggestions });
});

router.post("/profile/:personId/generate", async (req, res) => {
  const { personId } = req.params;
  const body = GenerateProfileBody.parse(req.body);

  const transcripts = body.meetings
    .map(
      (e, i) =>
        `--- Session ${i + 1}: ${e.date} — ${e.title} ---\n${e.text}`
    )
    .join("\n\n");

  const goalsBlock = body.goals.length
    ? body.goals
        .map(
          (g) =>
            `- ${g.title} [${g.status}, ${g.progress}%]${g.managerFeedback ? ` | Feedback: ${g.managerFeedback}` : ""}`
        )
        .join("\n")
    : "None";

  const prevBlock = body.prevSummary
    ? `Previous profile summary: "${body.prevSummary}"`
    : "No previous profile.";

  const prompt = `You are an AI performance coach. Analyse all available evidence for ${body.personName} (${body.personRole}) and return a live employee profile.

${prevBlock}

Return ONLY valid JSON:
{
  "summary": "2-3 sentence current state — direct, specific, evidence-grounded",
  "sentiment": "positive|mixed|concerning",
  "confidence": "high|medium|low",
  "what_changed": ["Present-tense signal or delta"],
  "risks": [{"severity":"high|medium|low","description":"Specific risk"}],
  "strengths": [{"theme":"Short label","detail":"Evidence-backed"}],
  "development_areas": [{"theme":"Short label","detail":"Specific gap"}],
  "recurring_patterns": ["Behaviour across multiple sessions"],
  "recommended_actions": [{"action":"Concrete action","reason":"Why"}],
  "next_1on1_agenda": ["Specific agenda item"]
}
Rules: specific — no generic filler. 3-5 strengths/dev areas. 3 actions. 3-4 agenda items. Return ONLY JSON.

TRANSCRIPTS:
${transcripts || "None."}

GOALS:
${goalsBlock}

EVIDENCE: ${body.meetings.length} sessions, ${body.goals.length} goals`;

  const apiKey = process.env["AI_INTEGRATIONS_ANTHROPIC_API_KEY"] || process.env["ANTHROPIC_API_KEY"];
  const baseUrl = process.env["AI_INTEGRATIONS_ANTHROPIC_BASE_URL"] || "https://api.anthropic.com";
  if (!apiKey) {
    res.status(500).json({ error: "Anthropic API key not configured" });
    return;
  }

  const resp = await fetch(`${baseUrl}/v1/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  const aiData = (await resp.json()) as {
    content?: Array<{ type: string; text: string }>;
  };
  const raw = aiData.content?.find((b) => b.type === "text")?.text ?? "{}";
  const parsed = JSON.parse(raw.replace(/```json|```/g, "").trim());
  const result = GenerateProfileResponse.parse(parsed);
  res.json(result);
});

export default router;
