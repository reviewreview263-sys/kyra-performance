export const MOS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
export const CUR_MO = new Date().getMonth();

export const STAFF = [
  {id:"u1", name:"Sarah Chen",    role:"Client Solutions – CSM", dept:"Client Solutions", mgr:null},
  {id:"u2", name:"James Okafor",  role:"Client Solutions – CSM", dept:"Client Solutions", mgr:"u1"},
  {id:"u3", name:"Lily Tan",      role:"Client Solutions – CSM", dept:"Client Solutions", mgr:"u1"},
  {id:"u4", name:"Marcus Webb",   role:"Campaign Manager – CM",  dept:"Campaigns",        mgr:null},
  {id:"u5", name:"Priya Shah",    role:"Campaign Manager – CM",  dept:"Campaigns",        mgr:"u4"},
  {id:"u6", name:"Tom Blake",     role:"Campaign Manager – CM",  dept:"Campaigns",        mgr:"u4"},
];

export const DEPT_COLORS: Record<string, string> = {
  "Client Solutions": "#3ecf8e",
  "Campaigns":        "#4f9eff",
};

export const GOAL_STATUSES = [
  {k:"not_started", lbl:"Not started", col:"#555555"},
  {k:"in_progress", lbl:"In progress", col:"#4f9eff"},
  {k:"on_track",    lbl:"On track",    col:"#3ecf8e"},
  {k:"at_risk",     lbl:"At risk",     col:"#f97316"},
  {k:"complete",    lbl:"Complete",    col:"#14b8a6"},
];

export const GOAL_CATS = ["Commercial","Delivery","Client","Development","Process","Performance","Project"];
export const GOAL_PRIS = ["Critical","High","Medium","Low"];
export const PRI_RANK: Record<string,number> = { Critical: 0, High: 1, Medium: 2, Low: 3 };

export const SCORE_LABELS = [
  { n: 4, lbl: "Exceed",   col: "var(--color-app-green)"  },
  { n: 3, lbl: "Meet",     col: "var(--color-app-blue)"   },
  { n: 2, lbl: "Miss",     col: "var(--color-app-orange)" },
  { n: 1, lbl: "Critical", col: "var(--color-app-red)"    },
];

// rubric[0] = score 1 (Critical), rubric[1] = score 2 (Miss),
// rubric[2] = score 3 (Meet),     rubric[3] = score 4 (Exceed)
export const IF_MAP: Record<string, any[]> = {
  "Client Solutions – CSM": [
    { id:"i1", t:"NRR",         w:5, rubric: ["< 85%",      "85 – 94%",   "95 – 109%",  "> 110%"         ] },
    { id:"i2", t:"Upsell rate", w:3, rubric: ["< 10%",      "10 – 19%",   "20 – 30%",   "> 30%"          ] },
    { id:"i3", t:"Account NPS", w:4, rubric: ["< 30",       "30 – 49",    "50 – 64",    "> 65"           ] },
  ],
  "Campaign Manager – CM": [
    { id:"i4", t:"On-time delivery rate",              w:4, rubric: ["< 80%",      "80 – 94%",   "95 – 99%",   "> 99%"          ] },
    { id:"i5", t:"Resource variance",                  w:4, rubric: ["> 20%",      "11 – 20%",   "5 – 10%",    "< 5%"           ] },
    { id:"i6", t:"Creator approval rate (first-pass)", w:3, rubric: ["< 60%",      "60 – 79%",   "80 – 89%",   "> 90%"          ] },
    { id:"i7", t:"Escalations from CS team",           w:4, rubric: ["> 3",        "2",          "1",          "0"              ] },
    { id:"i8", t:"Platform adoption",                  w:2, rubric: ["< 60%",      "60 – 89%",   "90 – 94%",   "95 – 100%"      ] },
  ],
};

export const BH_MAP: Record<string, any[]> = {
  "Client Solutions – CSM": [
    { id:"b1", t:"Respect",        w:3, rubric: ["Rude or dismissive",        "Inconsistent under pressure",    "Treats everyone respectfully",        "Models respectful culture actively" ] },
    { id:"b2", t:"Accountability", w:5, rubric: ["Habitually deflects",        "Follow-through inconsistent",    "Owns mistakes, does what they said",  "Proactively surfaces risk & learnings"] },
    { id:"b3", t:"Integrity",      w:5, rubric: ["Takes credit for others",    "Behaviour shifts by audience",   "Honest even when uncomfortable",      "Speaks up regardless of consequences" ] },
  ],
  "Campaign Manager – CM": [
    { id:"b4", t:"Respect",        w:3, rubric: ["Rude or dismissive",        "Inconsistent under pressure",    "Treats everyone respectfully",        "Models respectful culture actively" ] },
    { id:"b5", t:"Accountability", w:5, rubric: ["Habitually deflects",        "Follow-through inconsistent",    "Owns mistakes, does what they said",  "Proactively surfaces risk & learnings"] },
    { id:"b6", t:"Integrity",      w:5, rubric: ["Takes credit for others",    "Behaviour shifts by audience",   "Honest even when uncomfortable",      "Speaks up regardless of consequences" ] },
  ],
};
