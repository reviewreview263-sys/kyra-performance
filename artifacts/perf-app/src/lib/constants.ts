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

export const GOAL_CATS = ["Performance","Development","Project","Behaviour"];
export const GOAL_PRIS = ["High","Medium","Low"];

export const IF_MAP: Record<string, any[]> = {
  "Client Solutions – CSM": [
    {id:"i1", t:"NRR",         w:5},
    {id:"i2", t:"Upsell rate", w:3},
    {id:"i3", t:"Account NPS", w:4},
  ],
  "Campaign Manager – CM": [
    {id:"i4", t:"On-time delivery rate",              w:4},
    {id:"i5", t:"Resource variance",                  w:4},
    {id:"i6", t:"Creator approval rate (first-pass)", w:3},
    {id:"i7", t:"Escalations from CS team",           w:4},
    {id:"i8", t:"Platform adoption",                  w:2},
  ],
};

export const BH_MAP: Record<string, any[]> = {
  "Client Solutions – CSM": [
    {id:"b1", t:"Respect",        w:3},
    {id:"b2", t:"Accountability", w:5},
    {id:"b3", t:"Integrity",      w:5},
  ],
  "Campaign Manager – CM": [
    {id:"b4", t:"Respect",        w:3},
    {id:"b5", t:"Accountability", w:5},
    {id:"b6", t:"Integrity",      w:5},
  ],
};
