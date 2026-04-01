import React, { useState, useEffect } from "react";
import { useBonus, useSaveBonusMutation } from "@/hooks/use-perf-data";
import { Button, Badge, Spinner } from "@/components/ui/core";
import { cn } from "@/lib/utils";
import { Plus, Trash2, TrendingUp, Award, ChevronDown, ChevronUp, Sparkles, Check, X, MessageSquare, Send } from "lucide-react";
import type { CriteriaItem } from "@/lib/app-context";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface Contribution {
  id: string;
  title: string;
  description: string;
  impact: "high" | "medium" | "low";
  category: string;
}

interface QuarterData {
  score: number | null;
  comment: string;
  contributions: Contribution[];
}

type BonusData = Record<string, QuarterData>;

interface AiSuggestion {
  suggestedScore: number;
  rationale: string;
  strengths: string[];
  concerns: string[];
  recommendation: string;
}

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

function rlabel(v: number | null) {
  if (v == null) return "";
  if (v >= 3.5) return "Exceeds";
  if (v >= 2.5) return "Meets";
  if (v >= 1.5) return "Below";
  return "Critical";
}

interface BonusTabProps {
  pid: string | null;
  canSc: boolean;
  selP: { id: string; name: string; role: string; dept: string; mgr: string | null };
  scores: any;
  goals: any[];
  meetings: any[];
  ifItems: CriteriaItem[];
  bhItems: CriteriaItem[];
}

export function BonusTab({ pid, canSc, selP, scores, goals, meetings, ifItems, bhItems }: BonusTabProps) {
  const personId = pid ?? "";
  const { data: rawBonus } = useBonus(personId);
  const saveMut = useSaveBonusMutation();

  const [bonusData, setBonusData] = useState<BonusData>({});
  const [activeQ, setActiveQ] = useState(currentQuarter());
  const [addingContrib, setAddingContrib] = useState(false);
  const [editScore, setEditScore] = useState(false);
  const [scoreInput, setScoreInput] = useState("");
  const [editComment, setEditComment] = useState(false);
  const [commentInput, setCommentInput] = useState("");
  const [newContrib, setNewContrib] = useState<Omit<Contribution, "id">>({
    title: "",
    description: "",
    impact: "medium",
    category: CATEGORIES[0],
  });
  const [expandedContrib, setExpandedContrib] = useState<string | null>(null);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<AiSuggestion | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    if (rawBonus && typeof rawBonus === "object") {
      setBonusData(rawBonus as BonusData);
    }
  }, [rawBonus]);

  useEffect(() => {
    setAiSuggestion(null);
    setAiError(null);
  }, [activeQ, pid]);

  const emptyQ: QuarterData = { score: null, comment: "", contributions: [] };
  const qd: QuarterData = { ...emptyQ, ...bonusData[activeQ] };
  if (!qd.contributions) qd.contributions = [];

  const save = (next: BonusData) => {
    setBonusData(next);
    saveMut.mutate({ personId, data: next });
  };

  const saveScore = () => {
    const val = parseFloat(scoreInput);
    if (isNaN(val) || val < 1 || val > 4) return;
    const rounded = Math.round(val * 10) / 10;
    save({ ...bonusData, [activeQ]: { ...qd, score: rounded } });
    setEditScore(false);
  };

  const saveComment = () => {
    save({ ...bonusData, [activeQ]: { ...qd, comment: commentInput.trim() } });
    setEditComment(false);
  };

  const addContribution = () => {
    if (!newContrib.title.trim()) return;
    const c: Contribution = { ...newContrib, id: `c${Date.now().toString(36)}` };
    save({ ...bonusData, [activeQ]: { ...qd, contributions: [...qd.contributions, c] } });
    setNewContrib({ title: "", description: "", impact: "medium", category: CATEGORIES[0] });
    setAddingContrib(false);
  };

  const removeContribution = (cid: string) => {
    save({ ...bonusData, [activeQ]: { ...qd, contributions: qd.contributions.filter((c) => c.id !== cid) } });
  };

  const requestAiSuggestion = async () => {
    setAiLoading(true);
    setAiError(null);
    setAiSuggestion(null);
    try {
      const r = await fetch(`${BASE}/api/bonus/${personId}/suggest`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          personName: selP.name,
          personRole: selP.role,
          quarter: activeQ,
          scores,
          goals,
          meetings,
          criteria: { ifItems, bhItems },
        }),
      });
      if (!r.ok) {
        const err = await r.json();
        throw new Error(err.error || "AI suggestion failed");
      }
      const data = await r.json();
      setAiSuggestion(data);
    } catch (err: any) {
      setAiError(err.message);
    } finally {
      setAiLoading(false);
    }
  };

  const approveAiScore = () => {
    if (!aiSuggestion) return;
    const rounded = Math.round(aiSuggestion.suggestedScore * 10) / 10;
    const newComment = qd.comment
      ? `${qd.comment}\n\n[AI Rationale] ${aiSuggestion.rationale}`
      : `[AI Rationale] ${aiSuggestion.rationale}`;
    save({ ...bonusData, [activeQ]: { ...qd, score: rounded, comment: newComment } });
    setAiSuggestion(null);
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
            const hasComment = !!(d as any)?.comment;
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
                <div className="flex gap-2 mt-1">
                  {cc > 0 && <span className="text-[10px] text-k3">{cc} contrib{cc !== 1 ? "s" : ""}</span>}
                  {hasComment && <MessageSquare className="w-3 h-3 text-k3" />}
                </div>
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
            <div className="flex items-center gap-2">
              {canSc && !editScore && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={requestAiSuggestion}
                  disabled={aiLoading}
                  className="gap-1.5"
                >
                  {aiLoading ? <Spinner /> : <Sparkles className="w-3.5 h-3.5" />}
                  {aiLoading ? "Analysing..." : "AI Suggest"}
                </Button>
              )}
              {!editScore ? (
                <div className="flex items-center gap-3">
                  <div className="text-center">
                    <div className="text-3xl font-bold tracking-tighter" style={{ color: rcol(qd.score) }}>
                      {qd.score != null ? qd.score.toFixed(1) : "—"}
                    </div>
                    {qd.score != null && (
                      <div className="text-[10px] font-bold" style={{ color: rcol(qd.score) }}>{rlabel(qd.score)}</div>
                    )}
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
          </div>

          {aiSuggestion && (
            <div className="px-5 py-4 border-b border-app-border bg-app-purple/5 animate-in fade-in slide-in-from-top-2 duration-300">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-app-purple" />
                  <span className="text-sm font-bold text-k1">AI Suggested Score</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-2xl font-bold tracking-tighter" style={{ color: rcol(aiSuggestion.suggestedScore) }}>
                    {aiSuggestion.suggestedScore.toFixed(1)}
                  </div>
                  <span className="text-[10px] font-bold" style={{ color: rcol(aiSuggestion.suggestedScore) }}>
                    {rlabel(aiSuggestion.suggestedScore)}
                  </span>
                </div>
              </div>

              <p className="text-sm text-k2 leading-relaxed mb-3">{aiSuggestion.rationale}</p>

              <div className="grid grid-cols-2 gap-3 mb-3">
                <div>
                  <div className="text-[10px] font-bold text-app-green uppercase tracking-widest mb-1">Strengths</div>
                  {aiSuggestion.strengths.map((s, i) => (
                    <div key={i} className="text-xs text-k2 flex items-start gap-1.5 mb-1">
                      <div className="w-1 h-1 rounded-full bg-app-green mt-1.5 shrink-0" />
                      {s}
                    </div>
                  ))}
                </div>
                <div>
                  <div className="text-[10px] font-bold text-app-orange uppercase tracking-widest mb-1">Concerns</div>
                  {aiSuggestion.concerns.map((c, i) => (
                    <div key={i} className="text-xs text-k2 flex items-start gap-1.5 mb-1">
                      <div className="w-1 h-1 rounded-full bg-app-orange mt-1.5 shrink-0" />
                      {c}
                    </div>
                  ))}
                </div>
              </div>

              <p className="text-xs text-k3 italic mb-3">{aiSuggestion.recommendation}</p>

              <div className="flex gap-2">
                <Button size="sm" onClick={approveAiScore} className="gap-1.5 bg-app-green text-black hover:bg-app-green/90">
                  <Check className="w-3.5 h-3.5" /> Approve & Apply
                </Button>
                <Button variant="outline" size="sm" onClick={() => {
                  setScoreInput(aiSuggestion.suggestedScore.toString());
                  setEditScore(true);
                  setAiSuggestion(null);
                }} className="gap-1.5">
                  Edit Score
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setAiSuggestion(null)} className="gap-1.5">
                  <X className="w-3.5 h-3.5" /> Dismiss
                </Button>
              </div>
            </div>
          )}

          {aiError && (
            <div className="px-5 py-3 border-b border-app-border bg-app-red/5 text-sm text-app-red">
              AI suggestion failed: {aiError}
            </div>
          )}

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

        <div className="bg-app-card border border-app-border rounded-xl overflow-hidden mb-6">
          <div className="flex items-center justify-between px-5 py-4 border-b border-app-border">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-app-blue/10 border border-app-blue/20">
                <MessageSquare className="w-4 h-4 text-app-blue" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-k1">{activeQ} Manager Comment</h3>
                <p className="text-[10px] text-k3">Notes and context for this quarter's bonus</p>
              </div>
            </div>
            {canSc && !editComment && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setCommentInput(qd.comment || "");
                  setEditComment(true);
                }}
              >
                {qd.comment ? "Edit" : "Add Comment"}
              </Button>
            )}
          </div>

          {editComment ? (
            <div className="p-5 space-y-3">
              <textarea
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder="Add context, rationale, or feedback for this quarter's bonus score..."
                rows={4}
                className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-sm text-k1 focus:outline-none focus:border-app-teal/50 resize-none"
                autoFocus
              />
              <div className="flex gap-2 justify-end">
                <Button variant="ghost" size="sm" onClick={() => setEditComment(false)}>Cancel</Button>
                <Button size="sm" onClick={saveComment}>Save Comment</Button>
              </div>
            </div>
          ) : qd.comment ? (
            <div className="px-5 py-4">
              <p className="text-sm text-k2 leading-relaxed whitespace-pre-wrap">{qd.comment}</p>
            </div>
          ) : (
            <div className="px-5 py-6 text-center text-sm text-k3">
              No comment for {activeQ}.
              {canSc && <span className="text-app-blue cursor-pointer ml-1" onClick={() => { setCommentInput(""); setEditComment(true); }}>Add one.</span>}
            </div>
          )}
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
