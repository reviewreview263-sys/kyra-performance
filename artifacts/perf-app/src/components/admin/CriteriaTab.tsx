import React, { useState, useEffect } from "react";
import { useAppData, type CriteriaItem, type CriteriaMap } from "@/lib/app-context";
import { useSaveAdminCriteria } from "@/hooks/use-admin-data";
import { Button } from "@/components/ui/core";
import { Plus, Trash2, Save, RotateCcw, GripVertical, AlertCircle } from "lucide-react";
import { cn, uid } from "@/lib/utils";

const ROLES = ["Client Solutions – CSM", "Campaign Manager – CM"];
const SCORE_LABELS = ["Score 1 — Critical", "Score 2 — Miss", "Score 3 — Meet", "Score 4 — Exceed"];
const SCORE_COLORS = ["var(--color-app-red)", "var(--color-app-orange)", "var(--color-app-blue)", "var(--color-app-green)"];

function CriterionRow({
  item, onUpdate, onDelete, canDelete,
}: {
  item: CriteriaItem;
  onUpdate: (updated: CriteriaItem) => void;
  onDelete: () => void;
  canDelete: boolean;
}) {
  return (
    <div className="group bg-app-card border border-app-border rounded-xl p-4 space-y-3">
      <div className="flex items-center gap-3">
        <GripVertical className="w-4 h-4 text-k4 shrink-0 cursor-grab"/>
        <input
          className="flex-1 bg-transparent border-b border-app-border/60 pb-1 text-sm font-semibold text-k1 focus:outline-none focus:border-app-blue/60 transition-colors placeholder:text-k4"
          placeholder="Criterion name"
          value={item.t}
          onChange={e => onUpdate({ ...item, t: e.target.value })}
        />
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[10px] text-k3 font-semibold uppercase tracking-wider">Weight</span>
          <input
            type="number" min={1} max={10}
            className="w-12 bg-app-bg border border-app-border rounded-lg px-2 py-1 text-xs text-k1 text-center focus:outline-none focus:border-app-blue/50 transition-colors"
            value={item.w}
            onChange={e => onUpdate({ ...item, w: Math.max(1, Math.min(10, Number(e.target.value) || 1)) })}
          />
        </div>
        {canDelete && (
          <button onClick={onDelete} className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-app-red/10 text-k3 hover:text-app-red transition-all">
            <Trash2 className="w-3.5 h-3.5"/>
          </button>
        )}
      </div>
      <div className="grid grid-cols-4 gap-2">
        {item.rubric.map((r, ri) => (
          <div key={ri} className="space-y-1">
            <div className="text-[9px] font-bold uppercase tracking-widest truncate" style={{ color: SCORE_COLORS[ri] }}>
              {ri + 1} — {["Critical","Miss","Meet","Exceed"][ri]}
            </div>
            <textarea
              rows={2}
              className="w-full bg-app-bg border border-app-border rounded-lg px-2 py-1.5 text-[11px] text-k2 resize-none focus:outline-none focus:border-app-blue/40 transition-colors placeholder:text-k4 leading-relaxed"
              placeholder={`Score ${ri + 1} descriptor`}
              value={r}
              onChange={e => {
                const newRubric = [...item.rubric] as [string,string,string,string];
                newRubric[ri] = e.target.value;
                onUpdate({ ...item, rubric: newRubric });
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export function CriteriaTab() {
  const { criteria } = useAppData();
  const saveMut = useSaveAdminCriteria();

  const [local, setLocal] = useState<CriteriaMap>(() => JSON.parse(JSON.stringify(criteria)));
  const [activeRole, setActiveRole] = useState(ROLES[0]);
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setLocal(JSON.parse(JSON.stringify(criteria)));
    setDirty(false);
  }, [criteria]);

  const update = (next: CriteriaMap) => { setLocal(next); setDirty(true); setSaved(false); };

  const updateItem = (type: "IF_MAP" | "BH_MAP", role: string, id: string, updated: CriteriaItem) => {
    update({
      ...local,
      [type]: {
        ...local[type],
        [role]: local[type][role].map(i => i.id === id ? updated : i),
      },
    });
  };

  const deleteItem = (type: "IF_MAP" | "BH_MAP", role: string, id: string) => {
    update({
      ...local,
      [type]: {
        ...local[type],
        [role]: local[type][role].filter(i => i.id !== id),
      },
    });
  };

  const addItem = (type: "IF_MAP" | "BH_MAP", role: string) => {
    const prefix = type === "IF_MAP" ? "i" : "b";
    const newItem: CriteriaItem = {
      id: `${prefix}${uid()}`,
      t: "",
      w: 3,
      rubric: ["", "", "", ""],
    };
    update({
      ...local,
      [type]: {
        ...local[type],
        [role]: [...(local[type][role] ?? []), newItem],
      },
    });
  };

  const handleSave = () => {
    saveMut.mutate(local, {
      onSuccess: () => { setDirty(false); setSaved(true); setTimeout(() => setSaved(false), 3000); },
    });
  };

  const handleReset = () => {
    setLocal(JSON.parse(JSON.stringify(criteria)));
    setDirty(false);
  };

  const ifItems = local.IF_MAP[activeRole] ?? [];
  const bhItems = local.BH_MAP[activeRole] ?? [];

  return (
    <div className="p-6 max-w-5xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-base font-bold text-k1 mb-0.5">Performance Framework</h3>
          <p className="text-xs text-k3">Changes take effect immediately across all Impact & Conduct tabs.</p>
        </div>
        <div className="flex items-center gap-2">
          {dirty && (
            <>
              <Button variant="ghost" size="sm" onClick={handleReset} className="gap-1.5 text-k3">
                <RotateCcw className="w-3 h-3"/> Reset
              </Button>
              <Button accent="white" size="sm" onClick={handleSave} disabled={saveMut.isPending} className="gap-1.5">
                <Save className="w-3.5 h-3.5"/>
                {saveMut.isPending ? "Saving…" : "Save Framework"}
              </Button>
            </>
          )}
          {saved && !dirty && (
            <span className="text-xs text-app-green font-semibold flex items-center gap-1.5 animate-in fade-in">
              <span className="w-1.5 h-1.5 rounded-full bg-app-green"/>Saved
            </span>
          )}
        </div>
      </div>

      {dirty && (
        <div className="mb-4 flex items-center gap-2 px-4 py-2.5 rounded-lg bg-app-amber/10 border border-app-amber/30 text-xs text-app-amber">
          <AlertCircle className="w-3.5 h-3.5 shrink-0"/>
          You have unsaved changes. Save to apply them across the app.
        </div>
      )}

      <div className="flex gap-1 mb-6 p-1 bg-white/[0.04] rounded-lg border border-white/5 w-fit">
        {ROLES.map(r => (
          <button key={r} onClick={() => setActiveRole(r)}
            className={cn("px-4 py-1.5 rounded text-xs font-semibold transition-all",
              activeRole === r ? "bg-white/10 text-white shadow-sm" : "text-k3 hover:text-k2"
            )}>
            {r.split("–").pop()?.trim()}
          </button>
        ))}
      </div>

      <div className="space-y-8">
        <div>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h4 className="text-sm font-bold text-app-blue">Impact Factors</h4>
              <p className="text-[10px] text-k3 mt-0.5">Measurable outcomes — what they achieve</p>
            </div>
            <Button size="sm" variant="outline" onClick={() => addItem("IF_MAP", activeRole)}
              className="gap-1.5 h-7 text-[11px] border-app-border text-k2 hover:text-k1">
              <Plus className="w-3 h-3"/> Add Factor
            </Button>
          </div>
          <div className="space-y-3">
            {ifItems.length === 0 && (
              <div className="py-8 text-center text-xs text-k3 border border-dashed border-app-border rounded-xl">
                No impact factors defined. Add one above.
              </div>
            )}
            {ifItems.map(item => (
              <CriterionRow key={item.id} item={item}
                onUpdate={u => updateItem("IF_MAP", activeRole, item.id, u)}
                onDelete={() => deleteItem("IF_MAP", activeRole, item.id)}
                canDelete={ifItems.length > 1}
              />
            ))}
          </div>
        </div>

        <div className="h-px bg-app-border"/>

        <div>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h4 className="text-sm font-bold text-app-green">Conduct</h4>
              <p className="text-[10px] text-k3 mt-0.5">Observable behaviours — how they show up</p>
            </div>
            <Button size="sm" variant="outline" onClick={() => addItem("BH_MAP", activeRole)}
              className="gap-1.5 h-7 text-[11px] border-app-border text-k2 hover:text-k1">
              <Plus className="w-3 h-3"/> Add Conduct
            </Button>
          </div>
          <div className="space-y-3">
            {bhItems.length === 0 && (
              <div className="py-8 text-center text-xs text-k3 border border-dashed border-app-border rounded-xl">
                No conduct criteria defined. Add one above.
              </div>
            )}
            {bhItems.map(item => (
              <CriterionRow key={item.id} item={item}
                onUpdate={u => updateItem("BH_MAP", activeRole, item.id, u)}
                onDelete={() => deleteItem("BH_MAP", activeRole, item.id)}
                canDelete={bhItems.length > 1}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
