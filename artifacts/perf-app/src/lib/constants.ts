export const MOS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
export const CUR_MO = new Date().getMonth();

export const STAFF = [
  {id:"u1", name:"Steph Holt", role:"Chief People Officer", dept:"People", mgr:null},
  {id:"u2", name:"Marcus Webb", role:"Head of Marketing", dept:"Marketing", mgr:"u1"},
  {id:"u3", name:"Zoe Park", role:"Head of Engineering", dept:"Engineering", mgr:"u1"},
  {id:"u4", name:"Priya Shah", role:"Senior Designer", dept:"Marketing", mgr:"u2"},
  {id:"u5", name:"Tom Blake", role:"Content Strategist", dept:"Marketing", mgr:"u2"},
  {id:"u6", name:"Dan Carter", role:"Senior Engineer", dept:"Engineering", mgr:"u3"},
  {id:"u7", name:"Mei Lin", role:"Frontend Engineer", dept:"Engineering", mgr:"u3"},
  {id:"u8", name:"Aisha Okonkwo", role:"Marketing Executive", dept:"Marketing", mgr:"u2"},
];

export const DEPT_COLORS: Record<string, string> = {
  People: "#fb923c",
  Marketing: "#4f9eff",
  Engineering: "#3ecf8e"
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
  "Chief People Officer":  [{id:"i1",t:"Headcount plan fully resourced",w:5},{id:"i2",t:"Engagement score above 75",w:4},{id:"i3",t:"100% manager adoption of perf framework",w:4},{id:"i4",t:"Pay equity gap within 5%",w:5}],
  "Head of Marketing":     [{id:"i5",t:"Campaign pipeline delivers 3× coverage",w:5},{id:"i6",t:"Briefs turned around in 48hrs",w:3},{id:"i7",t:"Team retains 90%+",w:4}],
  "Head of Engineering":   [{id:"i8",t:"Uptime above 99.9%",w:5},{id:"i9",t:"Sprint velocity within 15%",w:4},{id:"i10",t:"Documented career plans by H1",w:3}],
  "Senior Designer":       [{id:"i11",t:"Designs shipped <2 revision rounds",w:4},{id:"i12",t:"Brand system maintained",w:4},{id:"i13",t:"Handoffs before sprint end",w:3}],
  "Content Strategist":    [{id:"i14",t:"4 long-form pieces per month",w:5},{id:"i15",t:"Content >60% read-through",w:4},{id:"i16",t:"Calendar maintained 4 weeks ahead",w:2}],
  "Senior Engineer":       [{id:"i17",t:"Zero regression bugs",w:5},{id:"i18",t:"PRs merged within 1 day",w:3},{id:"i19",t:"Features to spec on first QA pass",w:4}],
  "Frontend Engineer":     [{id:"i20",t:"WCAG AA on all features",w:4},{id:"i21",t:"Core Web Vitals green",w:4},{id:"i22",t:"Component library contributions",w:2}],
  "Marketing Executive":   [{id:"i23",t:"Campaign briefs within scope",w:5},{id:"i24",t:"Weekly reporting by Monday",w:2},{id:"i25",t:"Assets to brand guidelines",w:3}],
};

export const BH_MAP: Record<string, any[]> = {
  "Chief People Officer":  [{id:"b1",t:"Builds psychological safety",w:5},{id:"b2",t:"Commercial acumen in people decisions",w:4},{id:"b3",t:"Visible culture carrier",w:4},{id:"b4",t:"Direct feedback to seniors",w:3}],
  "Head of Marketing":     [{id:"b5",t:"Creative rigour — beyond the obvious",w:4},{id:"b6",t:"Collaborates with Sales and Product",w:4},{id:"b7",t:"Creates clarity under ambiguity",w:3}],
  "Head of Engineering":   [{id:"b8",t:"Champions engineering best practice",w:4},{id:"b9",t:"Escalates risk early with solutions",w:5},{id:"b10",t:"Invests in team development",w:4}],
  "Senior Designer":       [{id:"b11",t:"Advocates for the user",w:5},{id:"b12",t:"Accepts feedback without defensiveness",w:3},{id:"b13",t:"Proactively shares WIP",w:3}],
  "Content Strategist":    [{id:"b14",t:"Curiosity — spots angles others miss",w:4},{id:"b15",t:"Editorial independence",w:4},{id:"b16",t:"Adapts tone across brand contexts",w:3}],
  "Senior Engineer":       [{id:"b17",t:"Mentors junior engineers",w:4},{id:"b18",t:"Constructive in code review",w:4},{id:"b19",t:"Flags blockers early",w:3}],
  "Frontend Engineer":     [{id:"b20",t:"Communicates constraints clearly",w:3},{id:"b21",t:"Owns quality end-to-end",w:4},{id:"b22",t:"Learning agility with new tooling",w:3}],
  "Marketing Executive":   [{id:"b23",t:"Asks good questions first",w:3},{id:"b24",t:"Brings solutions not problems",w:4},{id:"b25",t:"Reliable — follows through",w:5}],
};
