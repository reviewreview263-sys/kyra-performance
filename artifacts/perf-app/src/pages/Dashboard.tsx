import React, { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { MOS, CUR_MO } from "@/lib/constants";
import { cn, getKids, mix, ytdAvg, rcol, wavg } from "@/lib/utils";
import { Avatar, Button, Spinner, Badge } from "@/components/ui/core";
import { useScores, useNotes, useGoals, useMeetings, useSaveScoresMutation, useAllScores } from "@/hooks/use-perf-data";
import { IfBhTab } from "@/components/tracker/IfBhTab";
import { GoalsTab } from "@/components/tracker/GoalsTab";
import { OneOnOneTab } from "@/components/tracker/OneOnOneTab";
import { ProfileTab } from "@/components/tracker/ProfileTab";
import { BonusTab } from "@/components/tracker/BonusTab";
import { TeamMatrix } from "@/components/TeamMatrix";
import { AdminPanel } from "@/components/admin/AdminPanel";
import { useAppData } from "@/lib/app-context";
import { Target, Users, BookOpen, BrainCircuit, Activity, BarChart2, CheckCircle2, ShieldCheck, DollarSign } from "lucide-react";

export function Dashboard() {
  const [, setLocation] = useLocation();
  const { auth } = useAppData();

  useEffect(() => {
    if (!auth.isLoading && !auth.user) {
      setLocation("/login");
    }
  }, [auth.isLoading, auth.user, setLocation]);

  if (auth.isLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-app-bg">
        <Spinner />
      </div>
    );
  }

  if (!auth.user) return null;

  return <DashboardContent />;
}

function DashboardContent() {
  const [, setLocation] = useLocation();
  const { staff, criteria, auth } = useAppData();

  const me = staff.find(s => s.id === auth.user!.userId) ?? {
    id: auth.user!.userId,
    name: auth.user!.name,
    role: auth.user!.role,
    dept: auth.user!.dept,
    mgr: auth.user!.mgr,
  };

  const directReports = getKids(me.id, staff);
  const isMgr = directReports.length > 0;
  const visible = isMgr ? [me, ...directReports] : [me];

  const [view, setView] = useState("tracker");
  const [pid, setPid] = useState<string | null>(me.id);
  const [tab, setTab] = useState("if");
  const [mo, setMo] = useState(CUR_MO);
  const [drafts, setDrafts] = useState<Record<string, any>>({});

  const selP = visible.find(s => s.id === pid) || visible[0];
  const isSelf = selP.id === me.id;
  const canSc = !isSelf && visible.some(v => v.id === selP.id && v.mgr === me.id) || me.role === "Chief People Officer";

  // Data fetching for selected person
  const { data: scoresData } = useScores(selP.id);
  const { data: notesData } = useNotes(selP.id);
  const { data: goalsData } = useGoals(selP.id);
  const { data: meetingsData } = useMeetings(selP.id);
  const saveScoresMut = useSaveScoresMutation();

  const scores = scoresData || {};
  const notes = notesData || {};
  const goals = goalsData || [];
  const meetings = meetingsData || [];

  const allScoresMap = useAllScores(visible.map(s => s.id));
  const getScoresForPerson = (id: string) => allScoresMap[id] || {};

  const ifIt = criteria.IF_MAP[selP.role] || [];
  const bhIt = criteria.BH_MAP[selP.role] || [];

  const dirtyCount = Object.keys(drafts).length;

  const persist = () => {
    const merged = JSON.parse(JSON.stringify(scores));
    Object.entries(drafts).forEach(([itemId, monthData]) => {
      if (!merged[itemId]) merged[itemId] = {};
      Object.assign(merged[itemId], monthData);
    });
    saveScoresMut.mutate({ personId: selP.id, data: merged }, {
      onSuccess: () => setDrafts({})
    });
  };

  const discard = () => setDrafts({});

  // Computed Hero Stats
  const ifNow = wavg(ifIt, (() => { const v:any={}; ifIt.forEach(i => { const d = drafts[i.id]?.[mo]?.v ?? scores[i.id]?.[mo]?.v; if(d!=null)v[i.id]=d;}); return v; })());
  const bhNow = wavg(bhIt, (() => { const v:any={}; bhIt.forEach(i => { const d = drafts[i.id]?.[mo]?.v ?? scores[i.id]?.[mo]?.v; if(d!=null)v[i.id]=d;}); return v; })());
  const ovNow = mix(ifNow, bhNow);
  const ovYTD = mix(ytdAvg(ifIt, scores), ytdAvg(bhIt, scores));

  const TABS = [
    { k: "if", lbl: "Impact", icon: <Target className="w-3.5 h-3.5"/>, val: ifNow },
    { k: "bh", lbl: "Conduct", icon: <Activity className="w-3.5 h-3.5"/>, val: bhNow },
    { k: "goals", lbl: "Goals", icon: <CheckCircle2 className="w-3.5 h-3.5"/> },
    { k: "bonus", lbl: "Bonus", icon: <DollarSign className="w-3.5 h-3.5"/> },
    { k: "1on1", lbl: "1:1s", icon: <BookOpen className="w-3.5 h-3.5"/>, badge: meetings.length },
    { k: "profile", lbl: "Profile", icon: <BrainCircuit className="w-3.5 h-3.5"/> }
  ];

  return (
    <div className="h-screen flex flex-col bg-app-bg text-k1 font-sans overflow-hidden">
      {/* Navbar */}
      <div className="h-14 bg-[#060606]/90 backdrop-blur-xl border-b border-app-border flex items-center px-4 shrink-0 z-20 shadow-sm">
        <div className="flex items-center gap-2 px-2 py-1 bg-white/5 border border-app-border rounded-lg mr-6">
          <div className="w-4 h-4 rounded-sm bg-gradient-to-br from-app-teal to-app-purple shadow-inner" />
          <span className="text-sm font-bold tracking-tight">Kyra</span>
        </div>
        
        <div className="flex bg-white/[0.04] rounded-md p-1 gap-1 border border-white/5 shadow-inner">
          <button onClick={() => setView("tracker")} className={`px-4 py-1.5 rounded text-xs font-semibold transition-all ${view === "tracker" ? "bg-white/10 text-white shadow-sm" : "text-k3 hover:text-k2"}`}>Tracker</button>
          {isMgr && <button onClick={() => setView("team")} className={`px-4 py-1.5 rounded text-xs font-semibold transition-all ${view === "team" ? "bg-white/10 text-white shadow-sm" : "text-k3 hover:text-k2"}`}>Team</button>}
          {isMgr && (
            <button onClick={() => setView("admin")}
              className={`px-4 py-1.5 rounded text-xs font-semibold transition-all flex items-center gap-1.5 ${view === "admin" ? "bg-app-amber/15 text-app-amber shadow-sm" : "text-k3 hover:text-k2"}`}>
              <ShieldCheck className="w-3 h-3"/>Admin
            </button>
          )}
        </div>

        <div className="flex-1" />
        
        <div className="flex items-center gap-2 mr-4">
          <div className="w-1.5 h-1.5 rounded-full bg-app-green animate-pulse shadow-[0_0_8px_var(--color-app-green)]" />
          <span className="text-[10px] text-app-green font-bold uppercase tracking-widest">Live</span>
        </div>
        
        <div className="flex items-center gap-3 px-2 py-1.5 bg-white/[0.03] border border-app-border rounded-lg">
          <Avatar p={me} size={24} />
          <span className="text-xs font-semibold text-k2">{me.name.split(" ")[0]}</span>
        </div>
        
        <button 
          onClick={() => auth.logout()}
          className="ml-4 text-xs text-k3 hover:text-white transition-colors"
        >
          Sign out
        </button>
      </div>

      {view === "tracker" ? (
        <div className="flex flex-1 min-h-0 overflow-hidden">
          {/* Sidebar */}
          <div className="w-60 bg-app-surface border-r border-app-border flex-shrink-0 flex flex-col pt-4 overflow-y-auto">
            <div className="text-[10px] font-bold text-k3 uppercase tracking-widest px-5 mb-3">{isMgr ? "Your Organization" : "Profile"}</div>
            <div className="flex-1 px-3 space-y-0.5">
              {visible.map((s) => {
                const sel = pid === s.id;
                const dep = !s.mgr ? 0 : s.mgr === me.id ? 1 : 2;
                return (
                  <div key={s.id} onClick={() => { setPid(s.id); setTab("if"); }}
                    className={cn(
                      "flex items-center gap-3 py-2 pr-3 rounded-lg cursor-pointer transition-all duration-200 border border-transparent",
                      sel ? "bg-white/[0.08] border-white/5 shadow-sm" : "hover:bg-white/[0.03]"
                    )}
                    style={{ paddingLeft: `${12 + dep * 12}px` }}
                  >
                    <Avatar p={s} size={24} />
                    <div className="flex-1 min-w-0">
                      <div className={cn("text-xs truncate tracking-tight", sel ? "font-bold text-white" : "font-medium text-k2")}>{s.name}</div>
                      <div className="text-[10px] text-k3 truncate mt-0.5">{s.role.split(" ").slice(-2).join(" ")}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Main Detail */}
          {selP ? (
            <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-app-bg relative">
              <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-app-teal/5 blur-[120px] rounded-full pointer-events-none" />
              
              {/* Hero */}
              <div className="pt-6 px-6 shrink-0 relative z-10">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center gap-5">
                    <Avatar p={selP} size={56} className="shadow-xl" />
                    <div>
                      <h1 className="text-3xl font-bold tracking-tight text-white mb-1">{selP.name}</h1>
                      <div className="text-sm text-k2 font-medium">{selP.role}</div>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    {[{l:"IF", v:ifNow, c:"var(--color-app-blue)"},{l:"BH", v:bhNow, c:"var(--color-app-green)"}].map(s => (
                      <div key={s.l} className="bg-white/[0.03] border border-white/5 rounded-xl p-3 min-w-[70px] text-center">
                        <div className="text-2xl font-bold tracking-tighter" style={{ color: rcol(s.v) }}>{s.v != null ? s.v.toFixed(1) : "—"}</div>
                        <div className="text-[10px] font-bold text-k3 uppercase tracking-widest mt-1" style={{ color: s.c }}>{s.l}</div>
                      </div>
                    ))}
                    <div className="w-px h-12 bg-app-border mx-2 self-center" />
                    {[{l:MOS[mo], v:ovNow},{l:"YTD", v:ovYTD}].map(s => (
                      <div key={s.l} className="bg-app-card border border-app-border rounded-xl p-3 min-w-[80px] text-center shadow-lg">
                        <div className="text-3xl font-bold tracking-tighter" style={{ color: rcol(s.v) }}>{s.v != null ? s.v.toFixed(1) : "—"}</div>
                        <div className="text-[10px] font-bold text-k3 uppercase tracking-widest mt-1">{s.l}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Month strip */}
                {["if", "bh"].includes(tab) && (
                  <div className="flex mb-4">
                    {MOS.map((mn, mi) => {
                      const iv = wavg(ifIt, (() => { const v:any={}; ifIt.forEach(i => { const d = drafts[i.id]?.[mi]?.v ?? scores[i.id]?.[mi]?.v; if(d!=null)v[i.id]=d;}); return v; })());
                      const bv = wavg(bhIt, (() => { const v:any={}; bhIt.forEach(i => { const d = drafts[i.id]?.[mi]?.v ?? scores[i.id]?.[mi]?.v; if(d!=null)v[i.id]=d;}); return v; })());
                      const ms = mix(iv, bv);
                      const act = mi === mo;
                      return (
                        <button key={mn} onClick={() => setMo(mi)} 
                          className={cn("flex-1 pb-2 border-b-2 transition-all flex flex-col items-center gap-1", act ? "border-white opacity-100" : "border-transparent opacity-40 hover:opacity-70", mi > CUR_MO && "opacity-20 hover:opacity-20 cursor-default")}
                          disabled={mi > CUR_MO}
                        >
                          <span className={cn("text-[10px] uppercase tracking-widest", act ? "font-bold text-white" : "font-semibold text-k3")}>{mn}</span>
                          {ms != null ? <span className="text-[10px] font-bold tracking-tighter" style={{ color: rcol(ms) }}>{ms.toFixed(1)}</span> : <div className="w-1 h-1 rounded-full bg-app-border mt-1" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Tab Bar */}
              <div className="flex items-center justify-between px-6 border-b border-app-border bg-app-bg/50 backdrop-blur shrink-0 z-10">
                <div className="flex gap-2 py-3">
                  {TABS.map(t => (
                    <button key={t.k} onClick={() => setTab(t.k)}
                      className={cn(
                        "flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all border",
                        tab === t.k ? "bg-white/10 text-white border-white/10 shadow-sm" : "bg-transparent text-k3 border-transparent hover:bg-white/5 hover:text-k2"
                      )}
                    >
                      {t.icon}
                      {t.lbl}
                      {t.val != null && <span className="text-[11px] font-bold ml-1" style={{ color: rcol(t.val) }}>{t.val.toFixed(1)}</span>}
                      {t.badge != null && <span className="bg-white/10 text-[10px] px-1.5 py-0.5 rounded ml-1">{t.badge}</span>}
                    </button>
                  ))}
                </div>
                {canSc && dirtyCount > 0 && ["if", "bh"].includes(tab) && (
                  <div className="flex items-center gap-3 animate-in slide-in-from-right-4">
                    <div className="flex items-center gap-2 text-app-orange">
                      <div className="w-2 h-2 rounded-full bg-app-orange animate-ping" />
                      <span className="text-xs font-bold">{dirtyCount} unsaved</span>
                    </div>
                    <Button variant="ghost" size="sm" onClick={discard}>Discard</Button>
                    <Button accent="white" size="sm" onClick={persist} disabled={saveScoresMut.isPending}>
                      {saveScoresMut.isPending ? "Saving..." : "Save Changes"}
                    </Button>
                  </div>
                )}
              </div>

              {/* Tab Content */}
              <div className="flex-1 overflow-hidden relative z-10">
                {tab === "if" && <IfBhTab items={ifIt} type="if" pid={pid} mo={mo} canSc={canSc} me={me} scores={scores} drafts={drafts} setDrafts={setDrafts} notes={notes} />}
                {tab === "bh" && <IfBhTab items={bhIt} type="bh" pid={pid} mo={mo} canSc={canSc} me={me} scores={scores} drafts={drafts} setDrafts={setDrafts} notes={notes} />}
                {tab === "goals" && <GoalsTab pid={pid} selP={selP} me={me} canSc={canSc} goals={goals} />}
                {tab === "bonus" && <BonusTab pid={pid} canSc={canSc} selP={selP} scores={scores} goals={goals} meetings={meetings} ifItems={ifIt} bhItems={bhIt} />}
                {tab === "1on1" && <OneOnOneTab pid={pid} me={me} meetings={meetings} goals={goals} />}
                {tab === "profile" && <ProfileTab pid={pid} selP={selP} meetings={meetings} goals={goals} />}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-k3 text-sm">Select a person from the sidebar</div>
          )}
        </div>
      ) : view === "team" ? (
        <TeamMatrix visible={visible} me={me} setPid={setPid} setView={setView} getScoresForPerson={getScoresForPerson} />
      ) : (
        <AdminPanel />
      )}
    </div>
  );
}
