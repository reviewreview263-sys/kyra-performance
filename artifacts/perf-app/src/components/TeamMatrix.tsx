import React from "react";
import { MOS, CUR_MO, IF_MAP, BH_MAP } from "@/lib/constants";
import { Avatar, Badge } from "@/components/ui/core";
import { ytdAvg, wavg, mix, rcol } from "@/lib/utils";

const MEMBER_COLORS = ["#60a5fa", "#a78bfa", "#34d399", "#fb923c", "#f472b6"];

function SparkChart({ series }: { series: { name: string; color: string; points: (number | null)[] }[] }) {
  const W = 840;
  const H = 140;
  const PAD = { top: 16, right: 24, bottom: 28, left: 36 };
  const chartW = W - PAD.left - PAD.right;
  const chartH = H - PAD.top - PAD.bottom;
  const MIN = 1; const MAX = 4;

  const xPos = (mi: number) => PAD.left + (mi / 11) * chartW;
  const yPos = (v: number) => PAD.top + chartH - ((v - MIN) / (MAX - MIN)) * chartH;

  const gridLines = [1, 2, 3, 4];

  const makeD = (points: (number | null)[]) => {
    let d = "";
    let lastValid: number | null = null;
    points.forEach((v, mi) => {
      if (v == null) return;
      const x = xPos(mi);
      const y = yPos(v);
      if (lastValid == null) d += `M ${x} ${y}`;
      else d += ` L ${x} ${y}`;
      lastValid = mi;
    });
    return d;
  };

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: H }}>
      {gridLines.map(g => (
        <g key={g}>
          <line
            x1={PAD.left} y1={yPos(g)} x2={W - PAD.right} y2={yPos(g)}
            stroke="rgba(255,255,255,0.07)" strokeWidth={1}
            strokeDasharray={g === 1 || g === 4 ? "none" : "4,3"}
          />
          <text x={PAD.left - 8} y={yPos(g) + 4} textAnchor="end" fill="rgba(255,255,255,0.3)" fontSize={9} fontWeight={600}>{g}</text>
        </g>
      ))}

      {MOS.map((mn, mi) => (
        <text
          key={mn} x={xPos(mi)} y={H - 6}
          textAnchor="middle" fill={mi === CUR_MO ? "#60a5fa" : "rgba(255,255,255,0.25)"}
          fontSize={8} fontWeight={mi === CUR_MO ? 700 : 400}
        >
          {mn}
        </text>
      ))}

      {series.map(({ name, color, points }) => {
        const d = makeD(points);
        return (
          <g key={name}>
            {d && (
              <path d={d} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" opacity={0.9} />
            )}
            {points.map((v, mi) =>
              v != null ? (
                <circle key={mi} cx={xPos(mi)} cy={yPos(v)} r={3.5} fill={color} stroke="#0f172a" strokeWidth={1.5} />
              ) : null
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function TeamMatrix({ visible, me, setPid, setView, getScoresForPerson }: any) {
  const team = visible.filter((s: any) => s.id !== me.id);

  const chartSeries = team.map((s: any, idx: number) => {
    const ps = getScoresForPerson(s.id) || {};
    const cr = IF_MAP[s.role] || [];
    const bh = BH_MAP[s.role] || [];

    const points = MOS.map((_, mi) => {
      const cs: Record<string, number> = {};
      const bs: Record<string, number> = {};
      cr.forEach((c: any) => { const v = ps[c.id]?.[mi]?.v; if (v != null) cs[c.id] = v; });
      bh.forEach((b: any) => { const v = ps[b.id]?.[mi]?.v; if (v != null) bs[b.id] = v; });
      const iv = wavg(cr, cs);
      const bv = wavg(bh, bs);
      if (iv == null && bv == null) return null;
      return mix(iv, bv);
    });

    return { name: s.name, color: MEMBER_COLORS[idx % MEMBER_COLORS.length], points };
  });

  const hasAnyData = chartSeries.some(s => s.points.some(p => p != null));

  return (
    <div className="flex-1 overflow-y-auto p-4 lg:p-6 animate-in fade-in duration-300">
      <h2 className="text-lg font-bold text-k1 tracking-tight mb-4">Team Performance</h2>

      <div className="grid gap-0.5 mb-1 px-1" style={{ gridTemplateColumns: "180px repeat(12, 1fr) 80px" }}>
        <div />
        {MOS.map((mn, mi) => (
          <div key={mn} className={`text-center text-[9px] uppercase tracking-widest ${mi === CUR_MO ? 'text-app-blue font-bold' : 'text-k3 font-medium'}`}>
            {mn}
          </div>
        ))}
        <div className="text-center text-[9px] text-k3 uppercase tracking-widest font-medium">YTD</div>
      </div>

      <div className="bg-app-card border border-app-border rounded-xl overflow-hidden shadow-lg">
        {team.map((s: any, idx: number) => {
          const ps = getScoresForPerson(s.id) || {};
          const cr = IF_MAP[s.role] || [];
          const bh = BH_MAP[s.role] || [];
          const ifY = ytdAvg(cr, ps);
          const bhY = ytdAvg(bh, ps);

          return (
            <div
              key={s.id}
              onClick={() => { setPid(s.id); setView("tracker"); }}
              className={`grid gap-0.5 p-1 cursor-pointer items-center transition-colors hover:bg-white/[0.04] ${idx < team.length - 1 ? 'border-b border-app-border' : ''}`}
              style={{ gridTemplateColumns: "180px repeat(12, 1fr) 80px" }}
            >
              <div className="flex items-center gap-3 p-1.5 overflow-hidden">
                <div className="w-1.5 h-8 rounded-full flex-shrink-0" style={{ backgroundColor: MEMBER_COLORS[idx % MEMBER_COLORS.length] }} />
                <Avatar p={s} size={28} />
                <div className="overflow-hidden">
                  <div className="text-xs font-semibold text-k1 truncate tracking-tight">{s.name}</div>
                  <div className="text-[9px] text-k3 truncate mt-0.5">{s.role.split(" ").slice(0, 2).join(" ")}</div>
                </div>
              </div>

              {MOS.map((_, mi) => {
                const cs: Record<string, number> = {};
                const bs: Record<string, number> = {};
                cr.forEach((c: any) => { const v = ps[c.id]?.[mi]?.v; if (v != null) cs[c.id] = v; });
                bh.forEach((b: any) => { const v = ps[b.id]?.[mi]?.v; if (v != null) bs[b.id] = v; });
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

      {hasAnyData && (
        <div className="mt-4 bg-app-card border border-app-border rounded-xl p-4 shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-semibold text-k2 tracking-wide uppercase">Overall Score Trend</h3>
            <div className="flex items-center gap-3">
              {chartSeries.map(s => (
                <div key={s.name} className="flex items-center gap-1.5">
                  <span className="inline-block w-5 h-[2px] rounded-full" style={{ backgroundColor: s.color }} />
                  <span className="text-[9px] text-k3 font-medium">{s.name.split(" ")[0]}</span>
                </div>
              ))}
            </div>
          </div>
          <SparkChart series={chartSeries} />
          <div className="flex justify-between mt-1 px-9">
            <span className="text-[8px] text-k4">Critical · 1</span>
            <span className="text-[8px] text-orange-400">Miss · 2</span>
            <span className="text-[8px] text-app-blue">Meet · 3</span>
            <span className="text-[8px] text-app-green">Exceed · 4</span>
          </div>
        </div>
      )}
    </div>
  );
}
