import React, { useState, useRef } from "react";
import * as mammoth from "mammoth";
import { fmtShort, timeAgo, uid } from "@/lib/utils";
import { Button, Input, Textarea, Spinner } from "@/components/ui/core";
import { FileUp, FileText, Plus } from "lucide-react";
import { useSaveMeetingsMutation } from "@/hooks/use-perf-data";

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

export function OneOnOneTab({ pid, me, meetings: initialMeetings }: any) {
  const [mode, setMode] = useState<string | null>(null);
  const [form, setForm] = useState({ date: new Date().toISOString().slice(0,10), title: "1:1 Sync", text: "" });
  const [parsing, setParsing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const saveMeetingsMutation = useSaveMeetingsMutation();

  const meetings = initialMeetings || [];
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

  return (
    <div className="flex-1 overflow-y-auto p-4 lg:p-6 animate-in fade-in duration-300 flex flex-col h-full relative">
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
              <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button size="sm" variant="outline" onClick={() => { reset(m); setMode(m.id); }}>Edit</Button>
                <Button size="sm" variant="ghost" className="text-app-red hover:bg-app-red/10 hover:text-app-red" onClick={() => delMeeting(m.id)}>Delete</Button>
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
