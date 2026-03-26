import React, { useState } from "react";
import { Button, Badge, Spinner } from "@/components/ui/core";
import { Sparkles, AlertTriangle, Lightbulb, Zap, Activity, RefreshCw } from "lucide-react";
import { useProfileMutation } from "@/hooks/use-perf-data";

export function ProfileTab({ pid, selP, meetings, goals, prevProfile }: any) {
  const [data, setData] = useState<any>(prevProfile || null);
  const profileMut = useProfileMutation();

  const handleGenerate = () => {
    profileMut.mutate({
      personId: pid,
      data: {
        personName: selP.name,
        personRole: selP.role,
        meetings: meetings || [],
        goals: goals || [],
        prevSummary: data?.summary
      }
    }, {
      onSuccess: (res) => {
        setData(res);
      }
    });
  };

  const isProcessing = profileMut.isPending;

  if (!data && !isProcessing) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center p-8 animate-in fade-in">
        <div className="w-16 h-16 rounded-full bg-app-purple-dim flex items-center justify-center mb-6 border border-app-purple/20">
          <Sparkles className="w-8 h-8 text-app-purple" />
        </div>
        <h3 className="text-lg font-bold text-k1 mb-2">AI-Native Employee Profile</h3>
        <p className="text-sm text-k3 max-w-md leading-relaxed mb-6">
          Synthesize all 1:1 transcripts, goals, and feedback into a living profile. Automatically spots patterns, risks, and provides concrete coaching actions.
        </p>
        <div className="flex gap-4 text-xs text-k2 bg-app-card border border-app-border rounded-lg p-4 mb-8">
          <div className="flex flex-col items-center"><span className="text-lg font-bold text-k1">{meetings?.length || 0}</span> 1:1 sessions</div>
          <div className="w-px bg-app-border"/>
          <div className="flex flex-col items-center"><span className="text-lg font-bold text-k1">{goals?.length || 0}</span> Goals</div>
        </div>
        <Button accent="var(--color-app-purple)" size="lg" onClick={handleGenerate} disabled={meetings?.length === 0}>
          <Sparkles className="w-4 h-4 mr-2" /> 
          {meetings?.length === 0 ? "Add 1:1s to generate" : "Generate Profile"}
        </Button>
      </div>
    );
  }

  if (isProcessing) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
        <Spinner className="w-12 h-12 text-app-purple mb-6" />
        <h3 className="text-base font-bold text-k1 mb-2 animate-pulse">Synthesizing evidence...</h3>
        <p className="text-xs text-k3">Analysing transcripts, evaluating goals, pattern matching.</p>
      </div>
    );
  }

  const riskCol = data.sentiment === "positive" ? "var(--color-app-green)" : data.sentiment === "concerning" ? "var(--color-app-red)" : "var(--color-app-orange)";

  return (
    <div className="flex-1 overflow-y-auto p-4 lg:p-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-app-purple-dim border border-app-purple/20">
            <Sparkles className="w-5 h-5 text-app-purple" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-k1 leading-tight">Live Profile</h2>
            <div className="text-[11px] text-k3 mt-0.5">AI Synthesis</div>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={handleGenerate}>
          <RefreshCw className="w-3 h-3 mr-2" /> Update Profile
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-app-card border border-app-border rounded-xl p-6 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full" style={{ backgroundColor: riskCol }} />
            <h3 className="text-[10px] font-bold text-k3 uppercase tracking-widest mb-3">Executive Summary</h3>
            <p className="text-sm text-k1 leading-relaxed">{data.summary}</p>
            
            <div className="flex items-center gap-3 mt-5 pt-4 border-t border-app-border">
              <Badge color={riskCol} className="uppercase">{data.sentiment}</Badge>
              <span className="text-[11px] text-k3">Confidence: <span className="text-k2 font-medium">{data.confidence}</span></span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-app-card border border-app-border rounded-xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <Zap className="w-4 h-4 text-app-green" />
                <h3 className="text-[10px] font-bold text-k2 uppercase tracking-widest">Strengths</h3>
              </div>
              <ul className="space-y-4">
                {data.strengths?.map((s:any, i:number) => (
                  <li key={i}>
                    <div className="text-xs font-semibold text-k1 mb-1">{s.theme}</div>
                    <div className="text-[11px] text-k3 leading-relaxed">{s.detail}</div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-app-card border border-app-border rounded-xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <Activity className="w-4 h-4 text-app-orange" />
                <h3 className="text-[10px] font-bold text-k2 uppercase tracking-widest">Development Areas</h3>
              </div>
              <ul className="space-y-4">
                {data.development_areas?.map((d:any, i:number) => (
                  <li key={i}>
                    <div className="text-xs font-semibold text-k1 mb-1">{d.theme}</div>
                    <div className="text-[11px] text-k3 leading-relaxed">{d.detail}</div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {data.risks && data.risks.length > 0 && (
            <div className="bg-app-red-dim border border-app-red/20 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle className="w-4 h-4 text-app-red" />
                <h3 className="text-[10px] font-bold text-app-red uppercase tracking-widest">Identified Risks</h3>
              </div>
              <ul className="space-y-2">
                {data.risks.map((r:any, i:number) => (
                  <li key={i} className="text-xs text-app-red/90 flex gap-2">
                    <span className="font-bold uppercase text-[10px] bg-app-red/20 px-1.5 py-0.5 rounded">{r.severity}</span>
                    <span className="mt-0.5">{r.description}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          <div className="bg-app-card border border-app-border rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Lightbulb className="w-4 h-4 text-app-amber" />
              <h3 className="text-[10px] font-bold text-k2 uppercase tracking-widest">Recommended Actions</h3>
            </div>
            <ul className="space-y-4">
              {data.recommended_actions?.map((a:any, i:number) => (
                <li key={i} className="bg-black/30 rounded-lg p-3 border border-white/5">
                  <div className="text-xs font-semibold text-k1 mb-1.5">{a.action}</div>
                  <div className="text-[10px] text-k3 italic">{a.reason}</div>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-app-card border border-app-border rounded-xl p-5">
            <h3 className="text-[10px] font-bold text-k2 uppercase tracking-widest mb-4">Next 1:1 Agenda</h3>
            <ul className="space-y-2 text-xs text-k2">
              {data.next_1on1_agenda?.map((item:string, i:number) => (
                <li key={i} className="flex gap-2">
                  <span className="text-app-purple">•</span> {item}
                </li>
              ))}
            </ul>
          </div>

          {data.what_changed && data.what_changed.length > 0 && (
            <div className="bg-app-card border border-app-border rounded-xl p-5">
              <h3 className="text-[10px] font-bold text-k2 uppercase tracking-widest mb-4">Recent Signals</h3>
              <ul className="space-y-2 text-xs text-k2">
                {data.what_changed.map((item:string, i:number) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-app-blue">↗</span> {item}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
