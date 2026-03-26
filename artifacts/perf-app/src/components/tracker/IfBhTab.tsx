import React, { useState } from "react";
import { MOS, CUR_MO, SCORE_LABELS } from "@/lib/constants";
import { cn, fmtShort, rcol, rdim } from "@/lib/utils";
import { Button, Textarea } from "@/components/ui/core";
import { useSaveNotesMutation } from "@/hooks/use-perf-data";

export function IfBhTab({ 
  items, type, pid, mo, canSc, me, 
  scores, drafts, setDrafts, notes 
}: any) {
  const [expCard, setExpCard] = useState<string | null>(null);
  const saveNotesMutation = useSaveNotesMutation();

  const handleSaveNote = (itemId: string, monthIndex: number, text: string | null) => {
    const currentNotes = notes || {};
    const newNotes = { ...currentNotes };
    if (!newNotes[itemId]) newNotes[itemId] = {};
    if (text) {
      newNotes[itemId][monthIndex] = { text, by: me.name, ts: new Date().toISOString() };
    } else {
      delete newNotes[itemId][monthIndex];
    }
    saveNotesMutation.mutate({ personId: pid, data: newNotes });
  };

  const stage = (itemId: string, monthIndex: number, val: number | null) => {
    setDrafts((prev: any) => {
      const n = { ...prev };
      if (!n[itemId]) n[itemId] = {};
      if (val === null) {
        delete n[itemId][monthIndex];
        if (Object.keys(n[itemId]).length === 0) delete n[itemId];
      } else {
        n[itemId][monthIndex] = { v: val, by: me.name, ts: new Date().toISOString() };
      }
      return n;
    });
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 lg:p-6 animate-in fade-in duration-300">
      {!canSc && (
        <div className="bg-app-orange-dim border border-app-orange/20 rounded-lg p-3 text-xs text-app-orange mb-4 shadow-sm">
          Your manager scores these each month.
        </div>
      )}
      
      <div className="flex flex-col gap-3">
        {items.map((item: any) => {
          const cm = scores?.[item.id]?.[mo] ?? null;
          const st = drafts?.[item.id]?.[mo];
          const ef = st !== undefined ? st : cm;
          const val = ef?.v ?? null;
          const pend = st !== undefined && (st?.v ?? null) !== (cm?.v ?? null);
          const open = expCard === item.id;
          const acc = type === "if" ? "var(--color-app-blue)" : "var(--color-app-green)";
          
          const cells = MOS.map((mn, mi) => {
            const c = scores?.[item.id]?.[mi] ?? null;
            const d = drafts?.[item.id]?.[mi];
            return { mn, mi, eff: d !== undefined ? d : c, pend: d !== undefined && (d?.v ?? null) !== (c?.v ?? null) };
          }).filter(x => x.mi <= CUR_MO);

          return (
            <div key={item.id} className={cn(
              "rounded-xl bg-app-card border overflow-hidden transition-all duration-300",
              pend ? "border-app-orange/40 shadow-md shadow-app-orange/5" : "border-app-border hover:border-app-border-mid"
            )}>
              <div className="flex items-center gap-3 p-3 lg:p-4">
                <div 
                  className="w-1 h-8 rounded-full shrink-0" 
                  style={{ background: pend ? "var(--color-app-orange)" : val != null ? acc : "var(--color-app-border)" }}
                />
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-medium text-k1 tracking-tight leading-snug">{item.t}</div>
                  {ef?.ts && (
                    <div className="text-[10px] mt-1 tracking-tight" style={{ color: pend ? "var(--color-app-orange)" : "var(--color-k3)" }}>
                      {pend ? "⏳ Staged · " : "✓ "}{ef.by} · {fmtShort(ef.ts)}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-[10px] text-k3 bg-white/5 rounded-md px-2 py-0.5">×{item.w}</span>
                  <span className="text-xl font-bold min-w-[28px] text-right tracking-tight" style={{ color: pend ? "var(--color-app-orange)" : rcol(val) }}>
                    {val != null ? val : "—"}
                  </span>
                  <Button variant="outline" size="sm" className="h-7 w-7 p-0 rounded-md bg-white/5" onClick={() => setExpCard(open ? null : item.id)}>
                    {open ? "▲" : "▼"}
                  </Button>
                </div>
              </div>

              {open && (
                <div className="p-3 lg:p-4 bg-black/40 border-t border-app-border">
                  {item.rubric && (
                    <div className="mb-4 rounded-lg border border-white/5 overflow-hidden">
                      <div className="px-3 py-1.5 bg-white/[0.03] border-b border-white/5">
                        <span className="text-[10px] font-bold text-k3 uppercase tracking-widest">Scoring guide</span>
                      </div>
                      <div className="divide-y divide-white/[0.04]">
                        {SCORE_LABELS.map(({ n, lbl, col }) => (
                          <div key={n} className="flex items-center gap-3 px-3 py-2">
                            <span className="w-4 h-4 rounded flex items-center justify-center text-[10px] font-bold shrink-0"
                              style={{ color: col, border: `1px solid ${col}40`, background: `${col}12` }}>
                              {n}
                            </span>
                            <span className="text-[11px] font-semibold w-14 shrink-0" style={{ color: col }}>{lbl}</span>
                            <span className="text-[11px] text-k2">{item.rubric[n - 1]}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="text-[10px] text-k3 mb-3 tracking-tight">{canSc ? "Click to stage — save to commit" : "Read only"}</div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-7 gap-2">
                    {cells.map(({ mn, mi, eff: a, pend: pp }) => (
                      <div key={mn} 
                        className="rounded-lg p-2 flex flex-col gap-1.5 border transition-colors"
                        style={{ 
                          background: a?.v != null ? (pp ? "var(--color-app-orange-dim)" : rdim(a.v)) : "rgba(255,255,255,0.02)",
                          borderColor: a?.v != null ? (pp ? "var(--color-app-orange)" : rcol(a.v)) : "var(--color-app-border)"
                        }}
                      >
                        <div className="text-[10px] text-center uppercase tracking-widest" style={{ fontWeight: mi === mo ? 700 : 500, color: mi === mo ? acc : "var(--color-k3)" }}>
                          {mn}
                        </div>
                        <div className="flex flex-wrap gap-1 justify-center">
                          {[4,3,2,1].map(n => {
                            const sel = a?.v === n;
                            return (
                              <button key={n} disabled={!canSc} 
                                onClick={() => { if(canSc) stage(item.id, mi, a?.v === n ? null : n); }}
                                className="w-5 h-5 rounded flex items-center justify-center text-[10px] transition-all hover:scale-110"
                                style={{
                                  border: `1px solid ${sel ? (pp ? "var(--color-app-orange)" : rcol(n)) : "rgba(255,255,255,0.07)"}`,
                                  background: sel ? (pp ? "var(--color-app-orange-dim)" : rdim(n)) : "transparent",
                                  color: sel ? (pp ? "var(--color-app-orange)" : rcol(n)) : "var(--color-k3)",
                                  fontWeight: sel ? 700 : 400,
                                  cursor: canSc ? "pointer" : "default"
                                }}
                              >
                                {n}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <NoteBlock itemId={item.id} pid={pid} mo={mo} notes={notes} me={me} onSave={handleSaveNote} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function NoteBlock({ itemId, pid, mo, notes, me, onSave }: any) {
  const [editing, setEditing] = useState(false);
  const [txt, setTxt] = useState("");
  const [showLog, setShowLog] = useState(false);

  const allN = Object.entries(notes?.[itemId] || {})
    .filter(([, n]: any) => n?.text)
    .map(([mi, n]: any) => ({ mi: Number(mi), ...n }))
    .sort((a, b) => b.mi - a.mi);
  const cur = notes?.[itemId]?.[mo];
  const has = !!cur?.text?.trim();
  const past = allN.filter(n => n.mi !== mo);

  return (
    <div className="border-t border-app-amber/30 bg-app-amber-dim">
      <div className="p-3 lg:p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <div className="w-0.5 h-3 rounded-full bg-app-amber shrink-0"/>
            <span className="text-[10px] font-bold text-app-amber tracking-widest uppercase">Note · {MOS[mo]}</span>
          </div>
          {!editing && (has ? (
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => { setTxt(cur.text); setEditing(true); }}>Edit</Button>
              <Button size="sm" variant="ghost" onClick={() => onSave(itemId, mo, null)} className="text-app-red hover:text-app-red hover:bg-app-red/10">Remove</Button>
            </div>
          ) : (
            <Button size="sm" variant="outline" onClick={() => { setTxt(""); setEditing(true); }} className="border-dashed border-app-amber/30 text-app-amber hover:bg-app-amber/10">
              + Add note
            </Button>
          ))}
        </div>

        {has && !editing && (
          <p className="text-xs text-k2 leading-relaxed whitespace-pre-wrap border-l-2 border-app-amber/30 pl-3 m-0 py-1">
            {cur.text}
          </p>
        )}
        {!has && !editing && <p className="text-[11px] text-k3 italic m-0 opacity-50">No note for {MOS[mo]}</p>}

        {editing && (
          <div className="mt-2 animate-in slide-in-from-top-1">
            <Textarea
              autoFocus value={txt} onChange={e => setTxt(e.target.value)}
              placeholder={`Note for ${MOS[mo]}…`}
              className="border-app-amber/40 focus-visible:ring-app-amber min-h-[80px] mb-3 bg-black/20"
            />
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
              <Button size="sm" accent="var(--color-app-amber)" disabled={!txt.trim()} onClick={() => { if (txt.trim()) { onSave(itemId, mo, txt.trim()); setEditing(false); } }}>Save</Button>
            </div>
          </div>
        )}
      </div>

      {has && !editing && (
        <div className="border-t border-app-amber/20 px-4 py-1.5 bg-black/10 flex items-center justify-between">
          <span className="text-[10px] text-app-amber/70">{cur.by} · {fmtShort(cur.ts)}</span>
          {past.length > 0 && (
            <button onClick={() => setShowLog(v => !v)} className="text-[10px] text-app-amber/60 hover:text-app-amber transition-colors">
              {showLog ? "Hide" : `${past.length} previous note${past.length > 1 ? "s" : ""}`} ▾
            </button>
          )}
        </div>
      )}

      {!has && past.length > 0 && !editing && (
        <div className="border-t border-app-amber/20 px-4 py-1.5 bg-black/10">
          <button onClick={() => setShowLog(v => !v)} className="text-[10px] text-app-amber/60 hover:text-app-amber transition-colors">
            {showLog ? "Hide log" : `${past.length} past note${past.length > 1 ? "s" : ""}`} ▾
          </button>
        </div>
      )}

      {showLog && past.length > 0 && (
        <div className="border-t border-app-amber/20 px-4 py-3 space-y-3 bg-black/20 animate-in fade-in slide-in-from-top-1">
          <p className="text-[10px] font-bold text-app-amber/50 uppercase tracking-widest mb-2">Note log</p>
          {past.map((n: any) => (
            <div key={n.mi} className="border-l-2 border-app-amber/20 pl-3">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] font-semibold text-app-amber/70 uppercase tracking-wider">{MOS[n.mi]}</span>
                <span className="text-[10px] text-k3">{n.by} · {fmtShort(n.ts)}</span>
              </div>
              <p className="text-[11px] text-k2 leading-relaxed whitespace-pre-wrap">{n.text}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

