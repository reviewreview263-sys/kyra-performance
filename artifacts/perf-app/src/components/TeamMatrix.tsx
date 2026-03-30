import React, { useState, useRef, useEffect } from "react";
import * as XLSX from "xlsx";
import { MOS, CUR_MO, IF_MAP, BH_MAP } from "@/lib/constants";
import { Avatar, Badge, Button } from "@/components/ui/core";
import { ytdAvg, wavg, mix, rcol } from "@/lib/utils";
import { Download, ChevronDown, FileSpreadsheet, TableProperties, ExternalLink } from "lucide-react";

const MEMBER_COLORS = ["#60a5fa", "#a78bfa", "#34d399", "#fb923c", "#f472b6"];


function QuadrantMatrix({ people }: {
  people: { name: string; color: string; ifScore: number; bhScore: number }[];
}) {
  const [hovered, setHovered] = useState<string | null>(null);

  const W = 480; const H = 400;
  const PAD = { top: 24, right: 24, bottom: 52, left: 56 };
  const cW = W - PAD.left - PAD.right;
  const cH = H - PAD.top - PAD.bottom;
  const MID = 2.5; const MIN = 1; const MAX = 4;

  const xPos = (v: number) => PAD.left + ((v - MIN) / (MAX - MIN)) * cW;
  const yPos = (v: number) => PAD.top + (1 - (v - MIN) / (MAX - MIN)) * cH;
  const midX = xPos(MID);
  const midY = yPos(MID);

  const initials = (name: string) => name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();

  const gridVals = [1, 1.5, 2, 2.5, 3, 3.5, 4];

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ maxHeight: 360 }}>
        {/* Quadrant fills */}
        <rect x={midX} y={PAD.top} width={PAD.left + cW - midX} height={midY - PAD.top} fill="rgba(52,211,153,0.05)" />
        <rect x={PAD.left} y={PAD.top} width={midX - PAD.left} height={midY - PAD.top} fill="rgba(96,165,250,0.05)" />
        <rect x={midX} y={midY} width={PAD.left + cW - midX} height={PAD.top + cH - midY} fill="rgba(251,146,60,0.05)" />
        <rect x={PAD.left} y={midY} width={midX - PAD.left} height={PAD.top + cH - midY} fill="rgba(239,68,68,0.05)" />

        {/* Subtle score grid lines */}
        {gridVals.map(v => (
          <React.Fragment key={v}>
            <line x1={xPos(v)} y1={PAD.top} x2={xPos(v)} y2={PAD.top + cH}
              stroke={v === MID ? "rgba(255,255,255,0.15)" : "rgba(255,255,255,0.04)"}
              strokeWidth={v === MID ? 1.5 : 1} strokeDasharray={v === MID ? "none" : "2,4"} />
            <line x1={PAD.left} y1={yPos(v)} x2={PAD.left + cW} y2={yPos(v)}
              stroke={v === MID ? "rgba(255,255,255,0.15)" : "rgba(255,255,255,0.04)"}
              strokeWidth={v === MID ? 1.5 : 1} strokeDasharray={v === MID ? "none" : "2,4"} />
          </React.Fragment>
        ))}

        {/* Border */}
        <rect x={PAD.left} y={PAD.top} width={cW} height={cH}
          fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={1} rx={4} />

        {/* Quadrant labels */}
        <text x={PAD.left + cW - 6} y={PAD.top + 14} textAnchor="end" fill="#34d399" fontSize={9} fontWeight={700} opacity={0.7} letterSpacing={0.5}>TOP PERFORMER</text>
        <text x={PAD.left + 6}      y={PAD.top + 14} textAnchor="start" fill="#60a5fa" fontSize={9} fontWeight={700} opacity={0.7} letterSpacing={0.5}>NEEDS IMPACT</text>
        <text x={PAD.left + cW - 6} y={PAD.top + cH - 8} textAnchor="end" fill="#fb923c" fontSize={9} fontWeight={700} opacity={0.7} letterSpacing={0.5}>CULTURE RISK</text>
        <text x={PAD.left + 6}      y={PAD.top + cH - 8} textAnchor="start" fill="#ef4444" fontSize={9} fontWeight={700} opacity={0.7} letterSpacing={0.5}>CRITICAL FOCUS</text>

        {/* X-axis labels */}
        {[1, 2, 3, 4].map(v => (
          <text key={v} x={xPos(v)} y={PAD.top + cH + 14} textAnchor="middle"
            fill="rgba(255,255,255,0.25)" fontSize={9}>{v}</text>
        ))}
        <text x={PAD.left + cW / 2} y={H - 6} textAnchor="middle"
          fill="rgba(255,255,255,0.35)" fontSize={10} fontWeight={600} letterSpacing={1}>IMPACT FACTORS</text>

        {/* Y-axis labels */}
        {[1, 2, 3, 4].map(v => (
          <text key={v} x={PAD.left - 8} y={yPos(v) + 4} textAnchor="end"
            fill="rgba(255,255,255,0.25)" fontSize={9}>{v}</text>
        ))}
        <text
          x={14} y={PAD.top + cH / 2}
          textAnchor="middle" fill="rgba(255,255,255,0.35)" fontSize={10} fontWeight={600} letterSpacing={1}
          transform={`rotate(-90, 14, ${PAD.top + cH / 2})`}
        >CONDUCT</text>

        {/* Person dots — render hovered last so it's on top */}
        {[...people].sort((a, b) => a.name === hovered ? 1 : b.name === hovered ? -1 : 0).map(p => {
          const cx = xPos(p.ifScore);
          const cy = yPos(p.bhScore);
          const isHov = hovered === p.name;
          const r = isHov ? 22 : 18;

          return (
            <g key={p.name} style={{ cursor: "pointer" }}
              onMouseEnter={() => setHovered(p.name)}
              onMouseLeave={() => setHovered(null)}>
              {isHov && <circle cx={cx} cy={cy} r={r + 6} fill={p.color} opacity={0.15} />}
              <circle cx={cx} cy={cy} r={r} fill={p.color} opacity={isHov ? 1 : 0.85}
                stroke={isHov ? "#fff" : "rgba(0,0,0,0.4)"} strokeWidth={isHov ? 2 : 1.5} />
              <text x={cx} y={cy + 1} textAnchor="middle" dominantBaseline="middle"
                fill="#000" fontSize={isHov ? 11 : 10} fontWeight={800}>
                {initials(p.name)}
              </text>
              {isHov && (
                <g>
                  <rect
                    x={cx - 60} y={cy - r - 52}
                    width={120} height={46} rx={6}
                    fill="#1e293b" stroke="rgba(255,255,255,0.15)" strokeWidth={1}
                  />
                  <text x={cx} y={cy - r - 38} textAnchor="middle" fill="#f1f5f9" fontSize={11} fontWeight={700}>{p.name.split(" ")[0]}</text>
                  <text x={cx} y={cy - r - 23} textAnchor="middle" fill="#60a5fa" fontSize={10}>IF {p.ifScore.toFixed(1)}</text>
                  <text x={cx + 28} y={cy - r - 23} textAnchor="middle" fill="#34d399" fontSize={10}> · BH {p.bhScore.toFixed(1)}</text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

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

  const [exportOpen, setExportOpen] = useState(false);
  const [sheetsCopied, setSheetsCopied] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const buildRows = (): (string | number)[][] => {
    const year = new Date().getFullYear();
    const header = ["Name", "Role", "Period", "IF Score", "Conduct Score", "Overall Score"];
    const rows: (string | number)[][] = [header];
    team.forEach((s: any) => {
      const ps = getScoresForPerson(s.id) || {};
      const cr = IF_MAP[s.role] || [];
      const bh = BH_MAP[s.role] || [];
      MOS.forEach((month, mi) => {
        const cs: Record<string, number> = {};
        const bs: Record<string, number> = {};
        cr.forEach((c: any) => { const v = ps[c.id]?.[mi]?.v; if (v != null) cs[c.id] = v; });
        bh.forEach((b: any) => { const v = ps[b.id]?.[mi]?.v; if (v != null) bs[b.id] = v; });
        const iv = wavg(cr, cs);
        const bv = wavg(bh, bs);
        if (iv == null && bv == null) return;
        const ov = mix(iv, bv);
        rows.push([
          s.name, s.role, `${month} ${year}`,
          iv != null ? parseFloat(iv.toFixed(2)) : "",
          bv != null ? parseFloat(bv.toFixed(2)) : "",
          ov != null ? parseFloat((ov as number).toFixed(2)) : "",
        ]);
      });
      const ifY = ytdAvg(cr, ps);
      const bhY = ytdAvg(bh, ps);
      if (ifY != null || bhY != null) {
        const ovY = mix(ifY, bhY);
        rows.push([
          s.name, s.role, `YTD ${year}`,
          ifY != null ? parseFloat(ifY.toFixed(2)) : "",
          bhY != null ? parseFloat(bhY.toFixed(2)) : "",
          ovY != null ? parseFloat((ovY as number).toFixed(2)) : "",
        ]);
      }
    });
    return rows;
  };

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    document.body.removeChild(a); URL.revokeObjectURL(url);
  };

  const exportCSV = () => {
    const rows = buildRows();
    const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8;" }), `kyra-scores-${new Date().toISOString().slice(0,10)}.csv`);
    setExportOpen(false);
  };

  const exportExcel = () => {
    const rows = buildRows();
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = [{ wch: 22 }, { wch: 28 }, { wch: 12 }, { wch: 12 }, { wch: 16 }, { wch: 14 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Scores");
    XLSX.writeFile(wb, `kyra-scores-${new Date().toISOString().slice(0,10)}.xlsx`);
    setExportOpen(false);
  };

  const exportGoogleSheets = async () => {
    const rows = buildRows();
    const tsv = rows.map(r => r.join("\t")).join("\n");
    try { await navigator.clipboard.writeText(tsv); } catch {}
    window.open("https://sheets.new", "_blank");
    setExportOpen(false);
    setSheetsCopied(true);
    setTimeout(() => setSheetsCopied(false), 5000);
  };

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

  const quadrantPeople = team
    .map((s: any, idx: number) => {
      const ps = getScoresForPerson(s.id) || {};
      const cr = IF_MAP[s.role] || [];
      const bh = BH_MAP[s.role] || [];
      const ifScore = ytdAvg(cr, ps);
      const bhScore = ytdAvg(bh, ps);
      if (ifScore == null || bhScore == null) return null;
      return { name: s.name, color: MEMBER_COLORS[idx % MEMBER_COLORS.length], ifScore, bhScore };
    })
    .filter(Boolean) as { name: string; color: string; ifScore: number; bhScore: number }[];

  return (
    <div className="flex-1 overflow-y-auto p-4 lg:p-6 animate-in fade-in duration-300">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-k1 tracking-tight">Team Performance</h2>
        {team.length > 0 && (
          <div className="relative" ref={exportMenuRef}>
            <Button size="sm" variant="outline" onClick={() => setExportOpen(o => !o)}
              className="h-7 text-[11px] gap-1.5 border-app-border text-k2 hover:text-k1">
              <Download className="w-3 h-3"/> Export <ChevronDown className={`w-3 h-3 transition-transform ${exportOpen ? 'rotate-180' : ''}`}/>
            </Button>
            {exportOpen && (
              <div className="absolute right-0 top-full mt-1.5 w-52 bg-app-raised border border-app-border rounded-xl shadow-2xl shadow-black/40 overflow-hidden z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                <button onClick={exportCSV}
                  className="flex items-center gap-3 w-full px-4 py-2.5 text-xs text-k2 hover:bg-white/[0.06] hover:text-k1 transition-colors text-left">
                  <TableProperties className="w-3.5 h-3.5 text-app-blue shrink-0"/>
                  <div>
                    <div className="font-semibold">CSV</div>
                    <div className="text-[10px] text-k3">Download .csv file</div>
                  </div>
                </button>
                <div className="h-px bg-app-border mx-3"/>
                <button onClick={exportExcel}
                  className="flex items-center gap-3 w-full px-4 py-2.5 text-xs text-k2 hover:bg-white/[0.06] hover:text-k1 transition-colors text-left">
                  <FileSpreadsheet className="w-3.5 h-3.5 text-app-green shrink-0"/>
                  <div>
                    <div className="font-semibold">Excel</div>
                    <div className="text-[10px] text-k3">Download .xlsx file</div>
                  </div>
                </button>
                <div className="h-px bg-app-border mx-3"/>
                <button onClick={exportGoogleSheets}
                  className="flex items-center gap-3 w-full px-4 py-2.5 text-xs text-k2 hover:bg-white/[0.06] hover:text-k1 transition-colors text-left">
                  <ExternalLink className="w-3.5 h-3.5 text-app-amber shrink-0"/>
                  <div>
                    <div className="font-semibold">Google Sheets</div>
                    <div className="text-[10px] text-k3">Copy data & open new sheet</div>
                  </div>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      {sheetsCopied && (
        <div className="mb-3 flex items-center gap-2 px-4 py-2.5 rounded-lg bg-app-amber/10 border border-app-amber/30 text-xs text-app-amber animate-in fade-in duration-200">
          <ExternalLink className="w-3.5 h-3.5 shrink-0"/>
          <span>Data copied to clipboard — paste into the new Google Sheet with <kbd className="px-1.5 py-0.5 rounded bg-black/30 font-mono text-[10px]">Ctrl+V</kbd></span>
        </div>
      )}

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

      {quadrantPeople.length > 0 && (
        <div className="mt-4 bg-app-card border border-app-border rounded-xl p-4 shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-xs font-semibold text-k2 tracking-wide uppercase">Impact vs Conduct Matrix</h3>
              <p className="text-[10px] text-k3 mt-0.5">YTD averages — hover for detail</p>
            </div>
            <div className="flex items-center gap-3">
              {quadrantPeople.map(p => (
                <div key={p.name} className="flex items-center gap-1.5">
                  <span className="inline-block w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                  <span className="text-[9px] text-k3 font-medium">{p.name.split(" ")[0]}</span>
                </div>
              ))}
            </div>
          </div>
          <QuadrantMatrix people={quadrantPeople} />
          <div className="grid grid-cols-4 gap-2 mt-3">
            {[
              { label: "Top Performer",  desc: "High IF · High Conduct", color: "#34d399" },
              { label: "Needs Impact",   desc: "Low IF · High Conduct",  color: "#60a5fa" },
              { label: "Culture Risk",   desc: "High IF · Low Conduct",  color: "#fb923c" },
              { label: "Critical Focus", desc: "Low IF · Low Conduct",   color: "#ef4444" },
            ].map(q => (
              <div key={q.label} className="flex items-start gap-2 px-2 py-1.5 rounded-md bg-white/[0.02] border border-app-border">
                <span className="inline-block w-1.5 h-1.5 rounded-full mt-1 shrink-0" style={{ backgroundColor: q.color }} />
                <div>
                  <div className="text-[9px] font-bold leading-tight" style={{ color: q.color }}>{q.label}</div>
                  <div className="text-[8px] text-k3 mt-0.5">{q.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
