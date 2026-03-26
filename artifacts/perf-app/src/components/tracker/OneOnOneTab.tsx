import React, { useState, useRef } from "react";
import * as mammoth from "mammoth";
import { fmtShort, timeAgo, uid } from "@/lib/utils";
import { Button, Input, Textarea, Spinner, Badge } from "@/components/ui/core";
import { FileUp, FileText, Plus, Sparkles, X, Check, Pencil, RefreshCw, ChevronDown, ChevronUp } from "lucide-react";
import { useSaveMeetingsMutation, useSuggestGoalsMutation, useSaveGoalsMutation } from "@/hooks/use-perf-data";
import { GOAL_CATS, GOAL_PRIS, PRI_RANK } from "@/lib/constants";

async function extractTextFromFile(file: File) {
  const ext = file.name.split(".").pop()?.toLowerCase();
  if (ext === "txt") {
    return new Promise<string>((res, rej) => {
      const r = new FileReader();
      r.onload = e => res(e.target?.result as string);
      r.onerror = () => rej(new Error("Read failed"));
      r.readAsText(file);
    });
  }
  if (ext === "docx") {
    return new Promise<string>((res, rej) => {
      const r = new FileReader();
      r.onload = async e => {
        try {
          const x = await mammoth.extractRawText({ arrayBuffer: e.target?.result as ArrayBuffer });
          res(x.value.trim());
        } catch(err) { rej(err); }
      };
      r.onerror = () => rej(new Error("Read failed"));
      r.readAsArrayBuffer(file);
    });
  }
  throw new Error(`Unsupported: .${ext} — use .docx, or .txt`);
}

const PRI_COL: Record<string,string> = {
  critical: "#ef4444", Critical: "#ef4444",
  high: "#f97316",    High: "#f97316",
  medium: "#eab308",  Medium: "#eab308",
  low: "#60a5fa",     Low: "#60a5fa",
};

function normPri(p: string): string {
  const map: Record<string,string> = { critical:"Critical", high:"High", medium:"Medium", low:"Low" };
  return map[p?.toLowerCase()] || "Medium";
}

function normCat(c: string): string {
  const valid = new Set(GOAL_CATS);
  if (valid.has(c)) return c;
  const map: Record<string,string> = {
    commercial:"Commercial", delivery:"Delivery", client:"Client",
    development:"Development", process:"Process",
    performance:"Performance", project:"Project",
  };
  return map[c?.toLowerCase()] || "Development";
}

function bumpPriority(p: string): string {
  const order = ["Critical","High","Medium","Low"];
  const idx = order.indexOf(p);
  return idx > 0 ? order[idx - 1] : p;
}

function findMatchingGoal(suggestion: any, goals: any[]): any | null {
  const words = suggestion.title.toLowerCase().split(/\s+/).filter((w:string) => w.length > 4);
  return goals.find((g: any) => {
    const gt = g.title.toLowerCase();
    return words.filter((w: string) => gt.includes(w)).length >= 2;
  }) || null;
}

type SuggestionItem = {
  _id: string;
  _status: "pending" | "accepted" | "dismissed";
  _editing: boolean;
  title: string;
  why: string;
  measure: string;
  deadline: string;
  priority: string;
  source_quote: string;
  category: string;
  recurring?: boolean;
};

type ReviewState = {
  sessionTitle: string;
  items: SuggestionItem[];
};

function SuggestionCard({
  item, onAccept, onDismiss, onEdit, onUpdate,
}: {
  item: SuggestionItem;
  onAccept: () => void;
  onDismiss: () => void;
  onEdit: () => void;
  onUpdate: (patch: Partial<SuggestionItem>) => void;
}) {
  const isDismissed = item._status === "dismissed";
  const isAccepted = item._status === "accepted";
  const priColor = PRI_COL[item.priority] || "#60a5fa";

  return (
    <div className={`rounded-xl border p-4 transition-all duration-200 ${
      isDismissed ? "opacity-30 border-app-border bg-app-surface" :
      isAccepted  ? "border-green-500/40 bg-green-950/20" :
                    "border-app-border bg-app-card"
    }`}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[10px] font-bold uppercase tracking-widest rounded px-2 py-0.5 border"
            style={{ color: priColor, borderColor: priColor + "40", backgroundColor: priColor + "15" }}>
            {item.priority}
          </span>
          <span className="text-[10px] font-medium text-k3 bg-white/5 border border-app-border rounded px-2 py-0.5">{item.category}</span>
          {item.recurring && (
            <span className="flex items-center gap-1 text-[10px] font-bold text-amber-400 bg-amber-400/10 border border-amber-400/30 rounded px-2 py-0.5">
              <RefreshCw className="w-2.5 h-2.5"/> Recurring
            </span>
          )}
          {isAccepted && <span className="flex items-center gap-1 text-[10px] font-bold text-green-400"><Check className="w-3 h-3"/> Accepted</span>}
        </div>
        {!isDismissed && (
          <div className="flex gap-1.5 shrink-0">
            {!isAccepted && <button onClick={onEdit} className="p-1.5 rounded-md hover:bg-white/10 text-k3 hover:text-k1 transition-colors"><Pencil className="w-3 h-3"/></button>}
            {!isAccepted
              ? <button onClick={onAccept} className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-md bg-green-600/20 text-green-400 hover:bg-green-600/30 border border-green-600/30 transition-colors"><Check className="w-3 h-3"/> Accept</button>
              : <button onClick={onDismiss} className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-md bg-white/5 text-k3 hover:bg-white/10 border border-app-border transition-colors">Undo</button>
            }
            {!isAccepted && <button onClick={onDismiss} className="p-1.5 rounded-md hover:bg-red-500/10 text-k3 hover:text-app-red transition-colors"><X className="w-3 h-3"/></button>}
          </div>
        )}
      </div>

      {item._editing ? (
        <div className="space-y-3">
          <div>
            <label className="block text-[9px] font-bold text-k3 uppercase tracking-widest mb-1">Title</label>
            <Input value={item.title} onChange={e => onUpdate({ title: e.target.value })} className="text-xs" autoFocus />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[9px] font-bold text-k3 uppercase tracking-widest mb-1">Priority</label>
              <select value={item.priority} onChange={e => onUpdate({ priority: e.target.value })}
                className="w-full h-8 rounded-md border border-app-border bg-app-input px-2 text-xs">
                {GOAL_PRIS.map(p => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[9px] font-bold text-k3 uppercase tracking-widest mb-1">Category</label>
              <select value={item.category} onChange={e => onUpdate({ category: e.target.value })}
                className="w-full h-8 rounded-md border border-app-border bg-app-input px-2 text-xs">
                {GOAL_CATS.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[9px] font-bold text-k3 uppercase tracking-widest mb-1">Deadline</label>
              <Input type="date" value={item.deadline} onChange={e => onUpdate({ deadline: e.target.value })} className="text-xs h-8" />
            </div>
          </div>
          <button onClick={() => onUpdate({ _editing: false })}
            className="text-[11px] text-app-blue hover:underline">Done editing</button>
        </div>
      ) : (
        <div className="space-y-2.5">
          <h4 className="text-sm font-semibold text-k1 leading-snug">{item.title}</h4>
          <div className="grid grid-cols-1 gap-2">
            <div>
              <span className="text-[9px] font-bold text-k3 uppercase tracking-widest">Why it matters</span>
              <p className="text-xs text-k2 mt-0.5 leading-relaxed">{item.why}</p>
            </div>
            <div>
              <span className="text-[9px] font-bold text-k3 uppercase tracking-widest">How to measure</span>
              <p className="text-xs text-k2 mt-0.5 leading-relaxed">{item.measure}</p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-[10px] text-k3">
            {item.deadline && <span>Due: <span className="text-k2 font-medium">{item.deadline}</span></span>}
          </div>
          {item.source_quote && (
            <blockquote className="border-l-2 border-app-blue/40 pl-3 text-[11px] text-k3 italic leading-relaxed">
              "{item.source_quote}"
            </blockquote>
          )}
        </div>
      )}
    </div>
  );
}

function ReviewModal({ review, goals, pid, me, onClose }: {
  review: ReviewState;
  goals: any[];
  pid: string;
  me: any;
  onClose: () => void;
}) {
  const [items, setItems] = useState<SuggestionItem[]>(review.items);
  const saveGoalsMutation = useSaveGoalsMutation();

  const update = (id: string, patch: Partial<SuggestionItem>) => {
    setItems(prev => prev.map(it => it._id === id ? { ...it, ...patch } : it));
  };

  const accepted = items.filter(it => it._status === "accepted");

  const handleSave = () => {
    const ts = new Date().toISOString();
    let updatedGoals = [...goals];

    accepted.forEach(item => {
      if (item.recurring) {
        const match = findMatchingGoal(item, updatedGoals);
        if (match) {
          updatedGoals = updatedGoals.map(g =>
            g.id === match.id
              ? { ...g, priority: bumpPriority(g.priority), recurring: true, updatedAt: ts }
              : g
          );
          return;
        }
      }
      updatedGoals.push({
        id: uid(),
        title: item.title,
        description: `${item.why}\n\nHow to measure: ${item.measure}`,
        category: item.category,
        priority: item.priority,
        status: "not_started",
        dueDate: item.deadline || "",
        progress: 0,
        comments: [],
        source: "1on1",
        sourceTitle: review.sessionTitle,
        recurring: !!item.recurring,
        ts,
        updatedAt: ts,
        by: me.name,
      });
    });

    saveGoalsMutation.mutate({ personId: pid, data: updatedGoals }, {
      onSuccess: onClose,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 backdrop-blur-sm overflow-y-auto py-8 px-4">
      <div className="w-full max-w-2xl bg-app-raised border border-app-border rounded-2xl shadow-2xl animate-in fade-in slide-in-from-top-4 duration-300">
        <div className="flex items-center justify-between p-5 border-b border-app-border">
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <Sparkles className="w-4 h-4 text-app-blue"/>
              <span className="text-sm font-bold text-k1">AI Goal Suggestions</span>
            </div>
            <p className="text-[11px] text-k3">From: <span className="text-k2 font-medium">{review.sessionTitle}</span></p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 text-k3 hover:text-k1 transition-colors">
            <X className="w-4 h-4"/>
          </button>
        </div>

        {items.length === 0 ? (
          <div className="p-10 text-center text-k3 text-sm">No improvement areas identified in this transcript.</div>
        ) : (
          <div className="p-5 space-y-4">
            {items.map(item => (
              <SuggestionCard
                key={item._id}
                item={item}
                onAccept={() => update(item._id, { _status: "accepted", _editing: false })}
                onDismiss={() => update(item._id, { _status: item._status === "accepted" ? "pending" : "dismissed", _editing: false })}
                onEdit={() => update(item._id, { _editing: true })}
                onUpdate={patch => update(item._id, patch)}
              />
            ))}
          </div>
        )}

        <div className="flex items-center justify-between p-5 border-t border-app-border">
          <p className="text-xs text-k3">
            {accepted.length} of {items.length} accepted
          </p>
          <div className="flex gap-3">
            <Button variant="ghost" onClick={onClose}>Discard all</Button>
            <Button
              disabled={accepted.length === 0 || saveGoalsMutation.isPending}
              onClick={handleSave}
              accent="var(--color-app-rose)"
            >
              {saveGoalsMutation.isPending ? <><Spinner className="w-3.5 h-3.5 mr-2"/>Saving…</> : `Save ${accepted.length} goal${accepted.length !== 1 ? "s" : ""}`}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function OneOnOneTab({ pid, me, meetings: initialMeetings, goals }: any) {
  const [mode, setMode] = useState<string | null>(null);
  const [form, setForm] = useState({ date: new Date().toISOString().slice(0,10), title: "1:1 Sync", text: "" });
  const [parsing, setParsing] = useState(false);
  const [suggestingId, setSuggestingId] = useState<string | null>(null);
  const [review, setReview] = useState<ReviewState | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const saveMeetingsMutation = useSaveMeetingsMutation();
  const suggestMutation = useSuggestGoalsMutation();

  const meetings = initialMeetings || [];
  const existingGoals = goals || [];
  const list = meetings.slice().sort((a:any, b:any) => b.date.localeCompare(a.date));

  const reset = (m:any = null) => {
    setForm({
      date: m?.date || new Date().toISOString().slice(0,10),
      title: m?.title || "1:1 Sync",
      text: m?.text || ""
    });
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParsing(true);
    try {
      const text = await extractTextFromFile(file);
      setForm(prev => ({ ...prev, text: text + (prev.text ? "\n\n" + prev.text : "") }));
    } catch (err: any) {
      alert(err.message);
    } finally {
      setParsing(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const commit = () => {
    if (!form.text.trim()) return;
    const isNew = mode === "new";
    const existing = isNew ? meetings : meetings.filter((m:any) => m.id !== mode);
    const newMeeting = {
      id: isNew ? uid() : mode,
      ...form,
      ts: isNew ? new Date().toISOString() : (meetings.find((m:any) => m.id === mode)?.ts || new Date().toISOString()),
      by: me.name
    };
    saveMeetingsMutation.mutate({ personId: pid, data: [...existing, newMeeting] });
    setMode(null);
  };

  const delMeeting = (id: string) => {
    saveMeetingsMutation.mutate({ personId: pid, data: meetings.filter((m:any) => m.id !== id) });
  };

  const handleSuggest = async (session: any) => {
    setSuggestingId(session.id);
    try {
      const result = await suggestMutation.mutateAsync({
        personId: pid,
        transcript: session.text,
        sessionTitle: session.title,
        existingGoals,
      });
      const items: SuggestionItem[] = (result.suggestions || []).map((s: any) => ({
        _id: uid(),
        _status: "pending" as const,
        _editing: false,
        title: s.title || "",
        why: s.why || "",
        measure: s.measure || "",
        deadline: s.deadline || "",
        priority: normPri(s.priority),
        source_quote: s.source_quote || "",
        category: normCat(s.category),
        recurring: !!s.recurring,
      }));
      setReview({ sessionTitle: session.title, items });
    } catch (err: any) {
      alert("Goal suggestion failed: " + err.message);
    } finally {
      setSuggestingId(null);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 lg:p-6 animate-in fade-in duration-300 flex flex-col h-full relative">
      {review && (
        <ReviewModal
          review={review}
          goals={existingGoals}
          pid={pid}
          me={me}
          onClose={() => setReview(null)}
        />
      )}

      <div className="flex justify-between items-center mb-6">
        <h2 className="text-lg font-bold text-k1">1:1 Notes & Transcripts</h2>
        {mode === null && <Button onClick={() => { reset(); setMode("new"); }}><Plus className="w-4 h-4 mr-2"/> Add record</Button>}
      </div>

      {mode !== null && (
        <div className="bg-app-card border border-app-border rounded-xl p-5 mb-6 shadow-xl shadow-black/40 animate-in slide-in-from-top-2">
          <div className="flex justify-between items-center mb-4">
            <span className="text-sm font-bold text-k1">{mode === "new" ? "New 1:1 Record" : "Edit Record"}</span>
            <Button variant="ghost" size="sm" onClick={() => setMode(null)}>✕</Button>
          </div>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-[10px] font-bold text-k2 uppercase tracking-widest mb-1.5">Date</label>
              <Input type="date" value={form.date} onChange={e => setForm({...form, date: e.target.value})} />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-k2 uppercase tracking-widest mb-1.5">Title</label>
              <Input value={form.title} onChange={e => setForm({...form, title: e.target.value})} />
            </div>
          </div>
          <div className="mb-4">
            <div className="flex justify-between items-end mb-1.5">
              <label className="block text-[10px] font-bold text-k2 uppercase tracking-widest">Transcript / Notes</label>
              <div>
                <input type="file" ref={fileRef} className="hidden" accept=".txt,.docx" onChange={handleFile} />
                <Button size="sm" variant="outline" className="h-6 text-[10px]" onClick={() => fileRef.current?.click()} disabled={parsing}>
                  {parsing ? <Spinner className="w-3 h-3 mr-1.5"/> : <FileUp className="w-3 h-3 mr-1.5"/>}
                  Extract from .docx / .txt
                </Button>
              </div>
            </div>
            <Textarea
              className="min-h-[200px] font-mono text-[11px] leading-relaxed resize-y bg-black/40"
              value={form.text}
              onChange={e => setForm({...form, text: e.target.value})}
              placeholder="Paste raw transcript or typed notes here..."
            />
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setMode(null)}>Cancel</Button>
            <Button disabled={!form.text.trim() || !form.title.trim()} onClick={commit}>Save Record</Button>
          </div>
        </div>
      )}

      {list.length === 0 && mode === null && (
        <div className="flex-1 flex flex-col items-center justify-center text-center opacity-60 m-auto py-20">
          <FileText className="w-12 h-12 mb-4 text-k3"/>
          <h3 className="text-sm font-semibold mb-2">No 1:1 records</h3>
          <p className="text-xs text-k3 max-w-xs">Track meeting notes and transcripts to generate AI profiles based on continuous evidence.</p>
        </div>
      )}

      <div className="space-y-4">
        {list.map((m: any) => (
          <div key={m.id} className="bg-app-card border border-app-border rounded-xl p-5 card-hover group">
            <div className="flex justify-between items-start mb-3">
              <div>
                <h3 className="text-sm font-bold text-k1">{m.title}</h3>
                <div className="text-[11px] text-k3 mt-1 flex items-center gap-2">
                  <span className="text-k2 font-medium">{fmtShort(m.date)}</span>
                  <span className="w-1 h-1 rounded-full bg-app-border"/>
                  <span>Added by {m.by} {timeAgo(m.ts)}</span>
                </div>
              </div>
              <div className="flex gap-2 items-center">
                {m.text?.trim() && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-[11px] gap-1.5 border-app-blue/30 text-app-blue hover:bg-app-blue/10 hover:border-app-blue/50"
                    disabled={suggestingId === m.id}
                    onClick={() => handleSuggest(m)}
                  >
                    {suggestingId === m.id
                      ? <><Spinner className="w-3 h-3"/> Analysing…</>
                      : <><Sparkles className="w-3 h-3"/> Suggest goals</>
                    }
                  </Button>
                )}
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button size="sm" variant="outline" onClick={() => { reset(m); setMode(m.id); }}>Edit</Button>
                  <Button size="sm" variant="ghost" className="text-app-red hover:bg-app-red/10 hover:text-app-red" onClick={() => delMeeting(m.id)}>Delete</Button>
                </div>
              </div>
            </div>
            <div className="bg-black/20 rounded-lg p-4 border border-white/5 max-h-60 overflow-y-auto">
              <p className="text-xs text-k2 font-mono whitespace-pre-wrap leading-relaxed m-0">
                {m.text}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
