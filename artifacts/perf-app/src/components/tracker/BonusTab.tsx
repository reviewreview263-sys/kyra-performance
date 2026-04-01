import React, { useState, useEffect } from "react";
import { useBonus, useSaveBonusMutation } from "@/hooks/use-perf-data";
import { Button, Badge } from "@/components/ui/core";
import { cn } from "@/lib/utils";
import { Plus, Trash2, TrendingUp, Award, DollarSign, ChevronDown, ChevronUp } from "lucide-react";

interface Contribution {
  id: string;
  title: string;
  description: string;
  impact: "high" | "medium" | "low";
  category: string;
}

interface QuarterData {
  score: number | null;
  contributions: Contribution[];
}

type BonusData = Record<string, QuarterData>;

const QUARTERS = ["Q1", "Q2", "Q3", "Q4"];
const CATEGORIES = ["Revenue", "Client Success", "Process Improvement", "Team Leadership", "Innovation", "Other"];
const IMPACT_COLORS: Record<string, string> = {
  high: "var(--color-app-green)",
  medium: "var(--color-app-blue)",
  low: "var(--color-app-orange)",
};

const currentQuarter = () => {
  const m = new Date().getMonth();
  if (m < 3) return "Q1";
  if (m < 6) return "Q2";
  if (m < 9) return "Q3";
  return "Q4";
};

function rcol(v: number | null) {
  if (v == null) return "var(--color-k3)";
  if (v >= 3.5) return "var(--color-app-green)";
  if (v >= 2.5) return "var(--color-app-blue)";
  if (v >= 1.5) return "var(--color-app-orange)";
  return "var(--color-app-red)";
}

interface BonusTabProps {
  pid: string | null;
  canSc: boolean;
}

export function BonusTab({ pid, canSc }: BonusTabProps) {
  const personId = pid ?? "";
  const { data: rawBonus } = useBonus(personId);
  const saveMut = useSaveBonusMutation();

  const [bonusData, setBonusData] = useState<BonusData>({});
  const [activeQ, setActiveQ] = useState(currentQuarter());
  const [addingContrib, setAddingContrib] = useState(false);
  const [editScore, setEditScore] = useState(false);
  const [scoreInput, setScoreInput] = useState("");
  const [newContrib, setNewContrib] = useState<Omit<Contribution, "id">>({
    title: "",
    description: "",
    impact: "medium",
    category: CATEGORIES[0],
  });
  const [expandedContrib, setExpandedContrib] = useState<string | null>(null);

  useEffect(() => {
    if (rawBonus && typeof rawBonus === "object") {
      setBonusData(rawBonus as BonusData);
    }
  }, [rawBonus]);

  const qd = bonusData[activeQ] || { score: null, contributions: [] };

  const save = (next: BonusData) => {
    setBonusData(next);
    saveMut.mutate({ personId, data: next });
  };

  const saveScore = () => {
    const val = parseFloat(scoreInput);
    if (isNaN(val) || val < 1 || val > 4) return;
    const next = { ...bonusData, [activeQ]: { ...qd, score: Math.round(val * 10) / 10 } };
    save(next);
    setEditScore(false);
  };

  const addContribution = () => {
    if (!newContrib.title.trim()) return;
    const c: Contribution = { ...newContrib, id: `c${Date.now().toString(36)}` };
    const next = {
      ...bonusData,
      [activeQ]: { ...qd, contributions: [...qd.contributions, c] },
    };
    save(next);
    setNewContrib({ title: "", description: "", impact: "medium", category: CATEGORIES[0] });
    setAddingContrib(false);
  };

  const removeContribution = (cid: string) => {
    const next = {
      ...bonusData,
      [activeQ]: { ...qd, contributions: qd.contributions.filter((c) => c.id !== cid) },
    };
    save(next);
  };

  const ytdAvg = () => {
    const vals = QUARTERS.map((q) => bonusData[q]?.score).filter((v): v is number => v != null);
    if (vals.length === 0) return null;
    return vals.reduce((a, b) => a + b, 0) / vals.length;
  };

  const totalContribs = QUARTERS.reduce((sum, q) => sum + (bonusData[q]?.contributions?.length ?? 0), 0);

  return (
    <div className="flex-1 overflow-y-auto p-6 animate-in fade-in duration-300">
      <div className="max-w-3xl mx-auto">
        <div className="grid grid-cols-4 gap-3 mb-6">
          {QUARTERS.map((q) => {
            const d = bonusData[q];
            const sc = d?.score ?? null;
            const cc = d?.contributions?.length ?? 0;
            const active = q === activeQ;
            return (
              <button
                key={q}
                onClick={() => setActiveQ(q)}
                className={cn(
                  "p-4 rounded-xl border transition-all text-left",
                  active
                    ? "bg-app-card border-white/15 shadow-lg"
                    : "bg-white/[0.02] border-app-border hover:bg-white/[0.04]"
                )}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className={cn("text-xs font-bold uppercase tracking-widest", active ? "text-white" : "text-k3")}>{q}</span>
                  {sc != null && (
                    <div className="text-lg font-bold tracking-tighter" style={{ color: rcol(sc) }}>
                      {sc.toFixed(1)}
                    </div>
                  )}
                </div>
                {sc == null && <div className="text-[10px] text-k3">No score</div>}
                {cc > 0 && (
                  <div className="text-[10px] text-k3 mt-1">
                    {cc} contribution{cc !== 1 ? "s" : ""}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-app-card border border-app-border rounded-xl p-4 text-center">
            <div className="text-2xl font-bold tracking-tighter" style={{ color: rcol(ytdAvg()) }}>
              {ytdAvg() != null ? ytdAvg()!.toFixed(1) : "—"}
            </div>
            <div className="text-[10px] font-bold text-k3 uppercase tracking-widest mt-1">YTD Average</div>
          </div>
          <div className="bg-app-card border border-app-border rounded-xl p-4 text-center">
            <div className="text-2xl font-bold tracking-tighter text-app-teal">{totalContribs}</div>
            <div className="text-[10px] font-bold text-k3 uppercase tracking-widest mt-1">Total Contributions</div>
          </div>
          <div className="bg-app-card border border-app-border rounded-xl p-4 text-center">
            <div className="text-2xl font-bold tracking-tighter text-app-purple">
              {QUARTERS.filter((q) => bonusData[q]?.score != null).length}/{QUARTERS.length}
            </div>
            <div className="text-[10px] font-bold text-k3 uppercase tracking-widest mt-1">Quarters Scored</div>
          </div>
        </div>

        <div className="bg-app-card border border-app-border rounded-xl overflow-hidden mb-6">
          <div className="flex items-center justify-between px-5 py-4 border-b border-app-border">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-app-purple/10 border border-app-purple/20">
                <Award className="w-4 h-4 text-app-purple" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-k1">{activeQ} Bonus Score</h3>
                <p className="text-[10px] text-k3">Quarterly performance bonus rating</p>
              </div>
            </div>
            {!editScore ? (
              <div className="flex items-center gap-3">
                <div className="text-3xl font-bold tracking-tighter" style={{ color: rcol(qd.score) }}>
                  {qd.score != null ? qd.score.toFixed(1) : "—"}
                </div>
                {canSc && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setScoreInput(qd.score?.toString() ?? "");
                      setEditScore(true);
                    }}
                  >
                    {qd.score != null ? "Edit" : "Set Score"}
                  </Button>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={4}
                  step={0.1}
                  value={scoreInput}
                  onChange={(e) => setScoreInput(e.target.value)}
                  className="w-20 bg-app-bg border border-app-border rounded-lg px-3 py-1.5 text-sm text-k1 focus:outline-none focus:border-app-teal/50 text-center"
                  autoFocus
                  onKeyDown={(e) => e.key === "Enter" && saveScore()}
                />
                <span className="text-[10px] text-k3">/ 4.0</span>
                <Button size="sm" onClick={saveScore}>Save</Button>
                <Button variant="ghost" size="sm" onClick={() => setEditScore(false)}>Cancel</Button>
              </div>
            )}
          </div>

          <div className="px-5 py-2 bg-white/[0.01] flex gap-6">
            {[
              { l: "Exceed", r: "3.5 – 4.0", c: "var(--color-app-green)" },
              { l: "Meet", r: "2.5 – 3.4", c: "var(--color-app-blue)" },
              { l: "Below", r: "1.5 – 2.4", c: "var(--color-app-orange)" },
              { l: "Critical", r: "1.0 – 1.4", c: "var(--color-app-red)" },
            ].map((s) => (
              <div key={s.l} className="flex items-center gap-2 py-1">
                <div className="w-2 h-2 rounded-full" style={{ background: s.c }} />
                <span className="text-[10px] text-k3">{s.l} ({s.r})</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-app-card border border-app-border rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-app-border">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-app-teal/10 border border-app-teal/20">
                <TrendingUp className="w-4 h-4 text-app-teal" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-k1">{activeQ} Contributions</h3>
                <p className="text-[10px] text-k3">{qd.contributions.length} contribution{qd.contributions.length !== 1 ? "s" : ""} recorded</p>
              </div>
            </div>
            {canSc && (
              <Button variant="outline" size="sm" onClick={() => setAddingContrib(true)} className="gap-1.5">
                <Plus className="w-3.5 h-3.5" /> Add
              </Button>
            )}
          </div>

          {addingContrib && (
            <div className="p-5 border-b border-app-border bg-white/[0.02] space-y-3">
              <input
                value={newContrib.title}
                onChange={(e) => setNewContrib({ ...newContrib, title: e.target.value })}
                placeholder="Contribution title..."
                className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-sm text-k1 focus:outline-none focus:border-app-teal/50"
                autoFocus
              />
              <textarea
                value={newContrib.description}
                onChange={(e) => setNewContrib({ ...newContrib, description: e.target.value })}
                placeholder="Describe the impact and outcome..."
                rows={3}
                className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-sm text-k1 focus:outline-none focus:border-app-teal/50 resize-none"
              />
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="text-[10px] font-bold text-k3 uppercase tracking-widest block mb-1">Impact</label>
                  <select
                    value={newContrib.impact}
                    onChange={(e) => setNewContrib({ ...newContrib, impact: e.target.value as any })}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-sm text-k1 focus:outline-none focus:border-app-teal/50"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
                <div className="flex-1">
                  <label className="text-[10px] font-bold text-k3 uppercase tracking-widest block mb-1">Category</label>
                  <select
                    value={newContrib.category}
                    onChange={(e) => setNewContrib({ ...newContrib, category: e.target.value })}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-sm text-k1 focus:outline-none focus:border-app-teal/50"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="ghost" size="sm" onClick={() => setAddingContrib(false)}>Cancel</Button>
                <Button size="sm" onClick={addContribution} disabled={!newContrib.title.trim()}>Add Contribution</Button>
              </div>
            </div>
          )}

          {qd.contributions.length === 0 && !addingContrib && (
            <div className="px-5 py-10 text-center text-sm text-k3">
              No contributions recorded for {activeQ}.
              {canSc && <span className="text-app-teal cursor-pointer ml-1" onClick={() => setAddingContrib(true)}>Add one.</span>}
            </div>
          )}

          {qd.contributions.map((c, i) => {
            const expanded = expandedContrib === c.id;
            return (
              <div
                key={c.id}
                className={cn("border-b border-app-border/60 last:border-b-0 transition-colors", expanded && "bg-white/[0.02]")}
              >
                <div
                  className="flex items-center gap-3 px-5 py-3 cursor-pointer hover:bg-white/[0.02]"
                  onClick={() => setExpandedContrib(expanded ? null : c.id)}
                >
                  <div className="w-6 h-6 rounded-full bg-white/5 flex items-center justify-center text-[10px] font-bold text-k3">
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-k1 truncate">{c.title}</div>
                  </div>
                  <Badge color={IMPACT_COLORS[c.impact]}>{c.impact}</Badge>
                  <Badge>{c.category}</Badge>
                  {expanded ? <ChevronUp className="w-3.5 h-3.5 text-k3" /> : <ChevronDown className="w-3.5 h-3.5 text-k3" />}
                </div>
                {expanded && (
                  <div className="px-5 pb-4 pl-14 animate-in fade-in slide-in-from-top-2 duration-200">
                    {c.description ? (
                      <p className="text-sm text-k2 leading-relaxed mb-3">{c.description}</p>
                    ) : (
                      <p className="text-sm text-k3 italic mb-3">No description provided.</p>
                    )}
                    {canSc && (
                      <Button variant="ghost" size="sm" onClick={() => removeContribution(c.id)} className="text-app-red hover:text-app-red gap-1">
                        <Trash2 className="w-3 h-3" /> Remove
                      </Button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
