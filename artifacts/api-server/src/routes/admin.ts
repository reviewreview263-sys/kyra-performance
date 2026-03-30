import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { perfDataTable } from "@workspace/db/schema";
import { and, eq } from "drizzle-orm";

const router: IRouter = Router();

const SYSTEM_ID = "system";

const DEFAULT_STAFF = [
  { id: "u1", name: "Sarah Chen",   role: "Client Solutions – CSM", dept: "Client Solutions", mgr: null },
  { id: "u2", name: "James Okafor", role: "Client Solutions – CSM", dept: "Client Solutions", mgr: "u1" },
  { id: "u3", name: "Lily Tan",     role: "Client Solutions – CSM", dept: "Client Solutions", mgr: "u1" },
  { id: "u4", name: "Marcus Webb",  role: "Campaign Manager – CM",  dept: "Campaigns",        mgr: null },
  { id: "u5", name: "Priya Shah",   role: "Campaign Manager – CM",  dept: "Campaigns",        mgr: "u4" },
  { id: "u6", name: "Tom Blake",    role: "Campaign Manager – CM",  dept: "Campaigns",        mgr: "u4" },
];

const DEFAULT_IF_MAP: Record<string, any[]> = {
  "Client Solutions – CSM": [
    { id: "i1", t: "NRR",         w: 5, rubric: ["< 85%",   "85 – 94%",  "95 – 109%", "> 110%"     ] },
    { id: "i2", t: "Upsell rate", w: 3, rubric: ["< 10%",   "10 – 19%",  "20 – 30%",  "> 30%"      ] },
    { id: "i3", t: "Account NPS", w: 4, rubric: ["< 30",    "30 – 49",   "50 – 64",   "> 65"        ] },
  ],
  "Campaign Manager – CM": [
    { id: "i4", t: "On-time delivery rate",              w: 4, rubric: ["< 80%",  "80 – 94%",  "95 – 99%",  "> 99%"      ] },
    { id: "i5", t: "Resource variance",                  w: 4, rubric: ["> 20%",  "11 – 20%",  "5 – 10%",   "< 5%"       ] },
    { id: "i6", t: "Creator approval rate (first-pass)", w: 3, rubric: ["< 60%",  "60 – 79%",  "80 – 89%",  "> 90%"      ] },
    { id: "i7", t: "Escalations from CS team",           w: 4, rubric: ["> 3",    "2",         "1",         "0"          ] },
    { id: "i8", t: "Platform adoption",                  w: 2, rubric: ["< 60%",  "60 – 89%",  "90 – 94%",  "95 – 100%"  ] },
  ],
};

const DEFAULT_BH_MAP: Record<string, any[]> = {
  "Client Solutions – CSM": [
    { id: "b1", t: "Respect",        w: 3, rubric: ["Rude or dismissive",     "Inconsistent under pressure", "Treats everyone respectfully",       "Models respectful culture actively"    ] },
    { id: "b2", t: "Accountability", w: 5, rubric: ["Habitually deflects",    "Follow-through inconsistent", "Owns mistakes, does what they said", "Proactively surfaces risk & learnings"] },
    { id: "b3", t: "Integrity",      w: 5, rubric: ["Takes credit for others","Behaviour shifts by audience","Honest even when uncomfortable",     "Speaks up regardless of consequences"  ] },
  ],
  "Campaign Manager – CM": [
    { id: "b4", t: "Respect",        w: 3, rubric: ["Rude or dismissive",     "Inconsistent under pressure", "Treats everyone respectfully",       "Models respectful culture actively"    ] },
    { id: "b5", t: "Accountability", w: 5, rubric: ["Habitually deflects",    "Follow-through inconsistent", "Owns mistakes, does what they said", "Proactively surfaces risk & learnings"] },
    { id: "b6", t: "Integrity",      w: 5, rubric: ["Takes credit for others","Behaviour shifts by audience","Honest even when uncomfortable",     "Speaks up regardless of consequences"  ] },
  ],
};

async function getSysRecord(dataType: string) {
  const rows = await db.select().from(perfDataTable)
    .where(and(eq(perfDataTable.personId, SYSTEM_ID), eq(perfDataTable.dataType, dataType)))
    .limit(1);
  return rows[0] ?? null;
}

async function upsertSysRecord(dataType: string, data: unknown) {
  const existing = await getSysRecord(dataType);
  if (existing) {
    await db.update(perfDataTable)
      .set({ data: data as Record<string, unknown>, updatedAt: new Date() })
      .where(and(eq(perfDataTable.personId, SYSTEM_ID), eq(perfDataTable.dataType, dataType)));
  } else {
    await db.insert(perfDataTable).values({ personId: SYSTEM_ID, dataType, data: data as Record<string, unknown> });
  }
}

router.get("/staff", async (_req, res) => {
  const row = await getSysRecord("admin_staff");
  const staff = (row?.data as any)?.list ?? DEFAULT_STAFF;
  res.json(staff);
});

router.put("/staff", async (req, res) => {
  const list = req.body;
  if (!Array.isArray(list)) { res.status(400).json({ error: "Expected array" }); return; }
  await upsertSysRecord("admin_staff", { list });
  res.json(list);
});

router.get("/criteria", async (_req, res) => {
  const row = await getSysRecord("admin_criteria");
  const data = row?.data as any;
  res.json({
    IF_MAP: data?.IF_MAP ?? DEFAULT_IF_MAP,
    BH_MAP: data?.BH_MAP ?? DEFAULT_BH_MAP,
  });
});

router.put("/criteria", async (req, res) => {
  const { IF_MAP, BH_MAP } = req.body;
  if (!IF_MAP || !BH_MAP) { res.status(400).json({ error: "IF_MAP and BH_MAP required" }); return; }
  await upsertSysRecord("admin_criteria", { IF_MAP, BH_MAP });
  res.json({ IF_MAP, BH_MAP });
});

export default router;
