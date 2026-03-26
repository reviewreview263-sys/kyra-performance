import React, { useState } from "react";
import { GOAL_STATUSES, GOAL_CATS, GOAL_PRIS } from "@/lib/constants";
import { fmtShort, uid } from "@/lib/utils";
import { Button, Input, Textarea, Badge } from "@/components/ui/core";
import { RefreshCw } from "lucide-react";
import { useSaveGoalsMutation } from "@/hooks/use-perf-data";

export function GoalsTab({ pid, selP, me, canSc, goals: initialGoals }: any) {
  const [mode, setMode] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");
  const saveGoalsMutation = useSaveGoalsMutation();
  
  const goals = initialGoals || [];
  const list = goals.slice().sort((a:any, b:any) => {
    const o:any = { at_risk: 0, in_progress: 1, on_track: 1, not_started: 2, complete: 3 };
    return (o[a.status] ?? 2) - (o[b.status] ?? 2) || (a.dueDate || "").localeCompare(b.dueDate || "");
  });
  const filtered = filter === "all" ? list : filter === "active" ? list.filter((g:any) => !["complete", "not_started"].includes(g.status)) : list.filter((g:any) => g.status === filter);
  const stats = {
    total: list.length,
    complete: list.filter((g:any) => g.status === "complete").length,
    atRisk: list.filter((g:any) => g.status === "at_risk").length,
    avg: list.length ? Math.round(list.reduce((a:any, g:any) => a + g.progress, 0) / list.length) : 0
  };

  const [form, setForm] = useState({ title: "", description: "", category: "Performance", priority: "Medium", status: "not_started", dueDate: "", progress: 0 });

  const openNew = () => {
    setForm({ title: "", description: "", category: "Performance", priority: "Medium", status: "not_started", dueDate: "", progress: 0 });
    setMode("new");
  };

  const openEdit = (g: any) => {
    setForm({ title: g.title, description: g.description||"", category: g.category, priority: g.priority, status: g.status, dueDate: g.dueDate||"", progress: g.progress });
    setMode(g.id);
  };

  const commit = () => {
    if (!form.title.trim()) return;
    const isNew = mode === "new";
    const existing = isNew ? [] : goals.filter((g:any) => g.id !== mode);
    const ts = new Date().toISOString();
    
    const newGoal = {
      id: isNew ? uid() : mode,
      ...form,
      comments: isNew ? [] : (goals.find((g:any) => g.id === mode)?.comments || []),
      ts: isNew ? ts : (goals.find((g:any) => g.id === mode)?.ts || ts),
      updatedAt: ts,
      by: me.name
    };

    saveGoalsMutation.mutate({ personId: pid, data: [...existing, newGoal] });
    setMode(null);
  };

  const delGoal = (id: string) => {
    saveGoalsMutation.mutate({ personId: pid, data: goals.filter((g:any) => g.id !== id) });
  };

  const updateGoal = (updatedGoal: any) => {
    saveGoalsMutation.mutate({ personId: pid, data: goals.map((g:any) => g.id === updatedGoal.id ? updatedGoal : g) });
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 lg:p-6 animate-in fade-in duration-300">
      {list.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {[
            { l: "Total", v: stats.total, c: "var(--color-k2)" },
            { l: "Complete", v: stats.complete, c: "var(--color-app-teal)" },
            { l: "At risk", v: stats.atRisk, c: "var(--color-app-orange)" },
            { l: "Avg progress", v: `${stats.avg}%`, c: "var(--color-app-blue)" }
          ].map(s => (
            <div key={s.l} className="bg-app-card border border-app-border rounded-xl p-3 md:p-4 shadow-sm">
              <div className="text-2xl font-bold tracking-tight" style={{ color: s.c }}>{s.v}</div>
              <div className="text-[10px] text-k3 uppercase tracking-widest mt-1">{s.l}</div>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between mb-5 gap-3">
        <div className="flex bg-app-card border border-app-border rounded-lg p-1 gap-1">
          {[["all", "All", list.length], ["active", "Active", list.filter((g:any)=>!["complete","not_started"].includes(g.status)).length], ["at_risk", "At risk", stats.atRisk], ["complete", "Complete", stats.complete]].map(([k, l, cnt]) => (
            <button key={k as string} onClick={() => setFilter(k as string)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 ${filter === k ? 'bg-app-rose-dim text-app-rose' : 'text-k3 hover:text-k2 hover:bg-white/5'}`}
            >
              {l as string} {Number(cnt) > 0 && <span className="opacity-60 text-[10px]">{cnt as number}</span>}
            </button>
          ))}
        </div>
        {canSc && mode === null && <Button accent="var(--color-app-rose)" onClick={openNew}>+ New goal</Button>}
      </div>

      {mode !== null && (
        <div className="bg-app-card border border-app-rose/30 rounded-xl p-5 mb-5 shadow-lg shadow-black/20 animate-in slide-in-from-top-2">
          <div className="flex items-center justify-between mb-5">
            <span className="text-sm font-bold text-app-rose">{mode === "new" ? `New goal — ${selP.name}` : "Edit goal"}</span>
            <Button size="sm" variant="ghost" onClick={() => setMode(null)}>✕</Button>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-k2 uppercase tracking-widest mb-1.5">Title</label>
              <Input autoFocus value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="e.g. Launch Q3 campaign" className="border-app-rose/20 focus-visible:ring-app-rose" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-k2 uppercase tracking-widest mb-1.5">Description</label>
              <Textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} placeholder="Specifics, deliverables, measures of success..." className="border-app-rose/20 focus-visible:ring-app-rose h-20" />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-k2 uppercase tracking-widest mb-1.5">Category</label>
                <select className="w-full h-9 rounded-md border border-app-rose/20 bg-app-input px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-app-rose" value={form.category} onChange={e => setForm({...form, category: e.target.value})}>
                  {GOAL_CATS.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-k2 uppercase tracking-widest mb-1.5">Priority</label>
                <select className="w-full h-9 rounded-md border border-app-rose/20 bg-app-input px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-app-rose" value={form.priority} onChange={e => setForm({...form, priority: e.target.value})}>
                  {GOAL_PRIS.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-k2 uppercase tracking-widest mb-1.5">Status</label>
                <select className="w-full h-9 rounded-md border border-app-rose/20 bg-app-input px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-app-rose" value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                  {GOAL_STATUSES.map(s => <option key={s.k} value={s.k}>{s.lbl}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-k2 uppercase tracking-widest mb-1.5">Due Date</label>
                <Input type="date" value={form.dueDate} onChange={e => setForm({...form, dueDate: e.target.value})} className="border-app-rose/20 focus-visible:ring-app-rose" />
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1.5">
                <label className="block text-[10px] font-bold text-k2 uppercase tracking-widest">Progress</label>
                <span className="text-xs text-app-rose font-bold">{form.progress}%</span>
              </div>
              <input type="range" min="0" max="100" step="5" value={form.progress} onChange={e => setForm({...form, progress: parseInt(e.target.value)})} className="w-full" style={{ accentColor: "var(--color-app-rose)" }} />
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-app-border">
              <Button variant="ghost" onClick={() => setMode(null)}>Cancel</Button>
              <Button accent="var(--color-app-rose)" disabled={!form.title.trim()} onClick={commit}>Save Goal</Button>
            </div>
          </div>
        </div>
      )}

      {filtered.length === 0 && mode === null && (
        <div className="py-20 flex flex-col items-center justify-center text-center opacity-70">
          <div className="text-4xl mb-4">🎯</div>
          <h3 className="text-sm font-semibold mb-2">No goals found</h3>
          <p className="text-xs text-k3 max-w-xs">There are no goals matching the current filter criteria.</p>
        </div>
      )}

      <div className="flex flex-col gap-4">
        {filtered.map((g: any) => {
          const st = GOAL_STATUSES.find(s => s.k === g.status) || GOAL_STATUSES[0];
          return (
            <div key={g.id} className="bg-app-card border border-app-border rounded-xl p-4 lg:p-5 card-hover group">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2 flex-wrap">
                    <h3 className="text-sm font-semibold text-k1">{g.title}</h3>
                    <Badge color={st.col}>{st.lbl}</Badge>
                    {g.priority === "Critical" && <Badge color="#ef4444">Critical</Badge>}
                    {g.priority === "High" && g.priority !== "Critical" && <Badge color="var(--color-app-red)">High Priority</Badge>}
                    {g.source === "1on1" && (
                      <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded border border-app-blue/30 bg-app-blue/10 text-app-blue">
                        ↗ From 1:1
                      </span>
                    )}
                    {g.recurring && (
                      <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded border border-amber-400/30 bg-amber-400/10 text-amber-400">
                        <RefreshCw className="w-2.5 h-2.5"/> Recurring
                      </span>
                    )}
                  </div>
                  {g.description && <p className="text-xs text-k2 leading-relaxed mb-3">{g.description}</p>}
                  <div className="flex flex-wrap items-center gap-4 text-[11px] text-k3">
                    <span className="flex items-center gap-1.5"><div className="w-1.5 h-1.5 rounded-full bg-app-border"/> {g.category}</span>
                    {g.dueDate && <span className="flex items-center gap-1.5"><div className="w-1.5 h-1.5 rounded-full bg-app-border"/> Due: {fmtShort(g.dueDate)}</span>}
                    <span className="flex items-center gap-1.5"><div className="w-1.5 h-1.5 rounded-full bg-app-border"/> {g.by}</span>
                  </div>
                </div>
                
                <div className="flex flex-col items-end gap-3 min-w-[120px] shrink-0">
                  <div className="w-full">
                    <div className="flex justify-between text-[10px] font-bold text-k2 uppercase tracking-widest mb-1.5">
                      <span>Progress</span>
                      <span style={{ color: st.col }}>{g.progress}%</span>
                    </div>
                    <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${g.progress}%`, backgroundColor: st.col }} />
                    </div>
                  </div>
                  {canSc && (
                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button size="sm" variant="outline" onClick={() => openEdit(g)}>Edit</Button>
                      <Button size="sm" variant="ghost" className="text-app-red hover:bg-app-red/10 hover:text-app-red border border-transparent hover:border-app-red/20" onClick={() => delGoal(g.id)}>Delete</Button>
                    </div>
                  )}
                </div>
              </div>

              <GoalComments goal={g} me={me} canSc={canSc} onUpdate={updateGoal} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function GoalComments({ goal, me, canSc, onUpdate }: any) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const comments = goal.comments || [];

  const add = () => {
    if (!draft.trim()) return;
    onUpdate({
      ...goal, 
      comments: [...comments, { id: uid(), text: draft.trim(), ts: new Date().toISOString(), by: me.name }]
    });
    setDraft("");
  };

  return (
    <div className="border-t border-app-border pt-3 mt-1">
      <button onClick={() => setOpen(!open)} className="flex items-center w-full justify-between hover:bg-white/5 p-1.5 rounded-md transition-colors">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold text-k3 uppercase tracking-widest">Manager Notes</span>
          {comments.length > 0 && <Badge color="var(--color-app-amber)">{comments.length}</Badge>}
        </div>
        <span className="text-xs text-k3">{open ? "▲" : "▼"}</span>
      </button>

      {open && (
        <div className="mt-3 space-y-3 animate-in fade-in slide-in-from-top-1">
          {comments.length === 0 && <p className="text-[11px] text-k3 italic opacity-60">No notes yet.</p>}
          {comments.map((c: any) => (
            <div key={c.id} className="bg-app-raised border-l-2 border-app-amber/40 rounded-r-md p-3 text-xs shadow-sm">
              <p className="text-k2 leading-relaxed mb-2 whitespace-pre-wrap">{c.text}</p>
              <div className="flex justify-between items-center text-[10px] text-k3">
                <span>{c.by} · {fmtShort(c.ts)}</span>
                {canSc && c.by === me.name && (
                  <button onClick={() => onUpdate({ ...goal, comments: comments.filter((x:any) => x.id !== c.id) })} className="text-app-red hover:underline">Remove</button>
                )}
              </div>
            </div>
          ))}
          {canSc && (
            <div className="flex gap-2 items-end pt-2">
              <Textarea 
                value={draft} onChange={e => setDraft(e.target.value)} 
                placeholder="Add a note... (Enter to post)" 
                className="min-h-[40px] h-10 resize-none py-2 border-app-amber/30 focus-visible:ring-app-amber bg-black/20"
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); add(); } }}
              />
              <Button size="sm" accent="var(--color-app-amber)" disabled={!draft.trim()} onClick={add}>Post</Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
