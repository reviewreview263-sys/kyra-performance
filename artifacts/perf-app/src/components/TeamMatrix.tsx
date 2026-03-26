import React from "react";
import { MOS, CUR_MO, IF_MAP, BH_MAP } from "@/lib/constants";
import { Avatar, Badge } from "@/components/ui/core";
import { ytdAvg, wavg, mix, rcol } from "@/lib/utils";

export function TeamMatrix({ visible, me, setPid, setView, getScoresForPerson }: any) {
  const team = visible.filter((s:any) => s.id !== me.id);

  return (
    <div className="flex-1 overflow-y-auto p-4 lg:p-6 animate-in fade-in duration-300">
      <h2 className="text-lg font-bold text-k1 tracking-tight mb-4">Team Performance</h2>
      
      <div className="grid gap-0.5 mb-1 px-1" style={{ gridTemplateColumns: "180px repeat(12, 1fr) 80px" }}>
        <div/>
        {MOS.map((mn, mi) => (
          <div key={mn} className={`text-center text-[9px] uppercase tracking-widest ${mi === CUR_MO ? 'text-app-blue font-bold' : 'text-k3 font-medium'}`}>
            {mn}
          </div>
        ))}
        <div className="text-center text-[9px] text-k3 uppercase tracking-widest font-medium">YTD</div>
      </div>

      <div className="bg-app-card border border-app-border rounded-xl overflow-hidden shadow-lg">
        {team.map((s:any, idx:number) => {
          const ps = getScoresForPerson(s.id) || {};
          const cr = IF_MAP[s.role] || [];
          const bh = BH_MAP[s.role] || [];
          const ifY = ytdAvg(cr, ps);
          const bhY = ytdAvg(bh, ps);
          const ovY = mix(ifY, bhY);

          return (
            <div 
              key={s.id} 
              onClick={() => { setPid(s.id); setView("tracker"); }}
              className={`grid gap-0.5 p-1 cursor-pointer items-center transition-colors hover:bg-white/[0.04] ${idx < team.length - 1 ? 'border-b border-app-border' : ''}`}
              style={{ gridTemplateColumns: "180px repeat(12, 1fr) 80px" }}
            >
              <div className="flex items-center gap-3 p-1.5 overflow-hidden">
                <Avatar p={s} size={28} />
                <div className="overflow-hidden">
                  <div className="text-xs font-semibold text-k1 truncate tracking-tight">{s.name}</div>
                  <div className="text-[9px] text-k3 truncate mt-0.5">{s.role.split(" ").slice(0, 2).join(" ")}</div>
                </div>
              </div>

              {MOS.map((_, mi) => {
                const cs:Record<string,number> = {};
                const bs:Record<string,number> = {};
                cr.forEach(c => { const v = ps[c.id]?.[mi]?.v; if(v != null) cs[c.id] = v; });
                bh.forEach(b => { const v = ps[b.id]?.[mi]?.v; if(v != null) bs[b.id] = v; });
                const iv = wavg(cr, cs);
                const bv = wavg(bh, bs);

                if (iv == null && bv == null) return <div key={mi} className="h-10 rounded-md bg-white/[0.01]" />;

                return (
                  <div key={mi} className="rounded-md border border-app-border bg-app-surface p-1 flex flex-col justify-center gap-0.5 shadow-sm h-10">
                    <div className="flex items-center justify-between px-0.5">
                      <span className="text-[7px] font-bold text-app-blue">IF</span>
                      <span className="text-[9px] font-bold tracking-tighter" style={{ color: rcol(iv) }}>{iv != null ? iv.toFixed(1) : "—"}</span>
                    </div>
                    <div className="h-[1px] bg-app-border w-full opacity-50" />
                    <div className="flex items-center justify-between px-0.5">
                      <span className="text-[7px] font-bold text-app-green">BH</span>
                      <span className="text-[9px] font-bold tracking-tighter" style={{ color: rcol(bv) }}>{bv != null ? bv.toFixed(1) : "—"}</span>
                    </div>
                  </div>
                );
              })}

              <div className="flex flex-col items-center justify-center gap-1 p-1 h-10 bg-black/20 rounded-md ml-1 border border-white/5">
                <div className="flex items-center justify-between w-full px-2">
                  <span className="text-[8px] font-bold text-app-blue">IF</span>
                  <span className="text-[10px] font-bold" style={{ color: rcol(ifY) }}>{ifY != null ? ifY.toFixed(1) : "—"}</span>
                </div>
                <div className="flex items-center justify-between w-full px-2">
                  <span className="text-[8px] font-bold text-app-green">BH</span>
                  <span className="text-[10px] font-bold" style={{ color: rcol(bhY) }}>{bhY != null ? bhY.toFixed(1) : "—"}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
