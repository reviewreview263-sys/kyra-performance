import React, { useState, useEffect, useRef } from "react";
import { useAppData, type CriteriaItem, type CriteriaMap } from "@/lib/app-context";
import { useSaveAdminCriteria } from "@/hooks/use-admin-data";
import { Button } from "@/components/ui/core";
import { Plus, Trash2, Save, RotateCcw, Check } from "lucide-react";
import { cn, uid } from "@/lib/utils";

const ROLES = ["Client Solutions – CSM", "Campaign Manager – CM"];

const SCORES = [
  { label: "Critical",  n: 1, color: "var(--color-app-red)",    dim: "rgba(239,68,68,0.08)"    },
  { label: "Miss",      n: 2, color: "var(--color-app-orange)",  dim: "rgba(249,115,22,0.08)"   },
  { label: "Meet",      n: 3, color: "var(--color-app-blue)",    dim: "rgba(79,158,255,0.08)"   },
  { label: "Exceed",    n: 4, color: "var(--color-app-green)",   dim: "rgba(62,207,142,0.08)"   },
];

function AutoTextarea({
  value, onChange, placeholder, className,
}: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (ref.current) {
      ref.current.style.height = "auto";
      ref.current.style.height = `${ref.current.scrollHeight}px`;
    }
  }, [value]);
  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      className={cn(
        "w-full bg-transparent resize-none overflow-hidden leading-snug text-[11.5px] text-k2 placeholder:text-k4",
        "focus:outline-none focus:text-k1 transition-colors",
        className,
      )}
    />
  );
}

function CriteriaTable({
  items,
  onUpdate,
  onDelete,
  onAdd,
  accentColor,
  addLabel,
}: {
  items: CriteriaItem[];
  onUpdate: (id: string, updated: CriteriaItem) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
  accentColor: string;
  addLabel: string;
}) {
  return (
    <div className="rounded-xl border border-app-border overflow-hidden">
      {/* Column headers */}
      <div className="grid bg-app-surface" style={{ gridTemplateColumns: "1fr 52px 1fr 1fr 1fr 1fr 32px" }}>
        <div className="px-4 py-2.5 text-[10px] font-bold text-k3 uppercase tracking-widest border-b border-app-border">
          Criterion
        </div>
        <div className="px-2 py-2.5 text-[10px] font-bold text-k3 uppercase tracking-widest border-b border-app-border text-center">
          Wt
        </div>
        {SCORES.map(s => (
          <div key={s.n} className="px-3 py-2.5 text-[10px] font-bold uppercase tracking-widest border-b border-app-border"
            style={{ color: s.color, borderBottomColor: s.color + "55" }}>
            {s.n} — {s.label}
          </div>
        ))}
        <div className="border-b border-app-border"/>
      </div>

      {/* Rows */}
      {items.map((item, idx) => (
        <div
          key={item.id}
          className={cn(
            "grid group hover:bg-white/[0.02] transition-colors",
            idx < items.length - 1 && "border-b border-app-border/50",
          )}
          style={{ gridTemplateColumns: "1fr 52px 1fr 1fr 1fr 1fr 32px" }}
        >
          {/* Criterion name */}
          <div className="px-4 py-3 flex items-start">
            <input
              className="w-full bg-transparent text-sm font-semibold text-k1 placeholder:text-k4 focus:outline-none"
              placeholder="Criterion name…"
              value={item.t}
              onChange={e => onUpdate(item.id, { ...item, t: e.target.value })}
            />
          </div>

          {/* Weight */}
          <div className="px-2 py-3 flex items-start justify-center">
            <input
              type="number" min={1} max={10}
              className="w-full bg-app-bg border border-app-border rounded-md px-1.5 py-1 text-xs font-bold text-k1 text-center focus:outline-none focus:border-app-blue/50 transition-colors"
              value={item.w}
              onChange={e => onUpdate(item.id, { ...item, w: Math.max(1, Math.min(10, Number(e.target.value) || 1)) })}
            />
          </div>

          {/* Rubric cells */}
          {SCORES.map((s, ri) => (
            <div key={ri} className="px-3 py-3 border-l border-app-border/30 flex items-start">
              <AutoTextarea
                value={item.rubric[ri]}
                onChange={v => {
                  const r = [...item.rubric] as [string, string, string, string];
                  r[ri] = v;
                  onUpdate(item.id, { ...item, rubric: r });
                }}
                placeholder={`Score ${s.n} descriptor`}
              />
            </div>
          ))}

          {/* Delete */}
          <div className="flex items-start justify-center pt-3">
            {items.length > 1 && (
              <button
                onClick={() => onDelete(item.id)}
                className="p-1 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-app-red/10 text-k4 hover:text-app-red transition-all"
              >
                <Trash2 className="w-3.5 h-3.5"/>
              </button>
            )}
          </div>
        </div>
      ))}

      {/* Add row */}
      <div className="border-t border-app-border/50 bg-app-surface/50">
        <button
          onClick={onAdd}
          className="flex items-center gap-2 w-full px-4 py-2.5 text-[11px] text-k3 hover:text-k1 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" style={{ color: accentColor }}/>
          <span>{addLabel}</span>
        </button>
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

  const updateItem = (type: "IF_MAP" | "BH_MAP", id: string, updated: CriteriaItem) =>
    update({ ...local, [type]: { ...local[type], [activeRole]: local[type][activeRole].map(i => i.id === id ? updated : i) } });

  const deleteItem = (type: "IF_MAP" | "BH_MAP", id: string) =>
    update({ ...local, [type]: { ...local[type], [activeRole]: local[type][activeRole].filter(i => i.id !== id) } });

  const addItem = (type: "IF_MAP" | "BH_MAP") => {
    const newItem: CriteriaItem = { id: `${type === "IF_MAP" ? "i" : "b"}${uid()}`, t: "", w: 3, rubric: ["", "", "", ""] };
    update({ ...local, [type]: { ...local[type], [activeRole]: [...(local[type][activeRole] ?? []), newItem] } });
  };

  const handleSave = () =>
    saveMut.mutate(local, { onSuccess: () => { setDirty(false); setSaved(true); setTimeout(() => setSaved(false), 3000); } });

  const ifItems = local.IF_MAP[activeRole] ?? [];
  const bhItems = local.BH_MAP[activeRole] ?? [];

  return (
    <div className="p-6 max-w-6xl space-y-8">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-k1 mb-0.5">Performance Framework</h3>
          <p className="text-xs text-k3">Changes apply immediately across all Impact & Conduct tabs.</p>
        </div>
        <div className="flex items-center gap-2">
          {saved && !dirty && (
            <span className="flex items-center gap-1.5 text-xs text-app-green font-semibold animate-in fade-in">
              <Check className="w-3.5 h-3.5"/> Saved
            </span>
          )}
          {dirty && (
            <>
              <Button variant="ghost" size="sm" onClick={() => { setLocal(JSON.parse(JSON.stringify(criteria))); setDirty(false); }}
                className="gap-1.5 text-k3 h-8">
                <RotateCcw className="w-3 h-3"/> Discard
              </Button>
              <Button accent="white" size="sm" onClick={handleSave} disabled={saveMut.isPending} className="gap-1.5 h-8">
                <Save className="w-3.5 h-3.5"/>
                {saveMut.isPending ? "Saving…" : "Save changes"}
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Role tabs */}
      <div className="flex gap-1 p-1 bg-white/[0.04] rounded-lg border border-white/5 w-fit">
        {ROLES.map(r => (
          <button key={r} onClick={() => setActiveRole(r)}
            className={cn("px-4 py-1.5 rounded text-xs font-semibold transition-all",
              activeRole === r ? "bg-white/10 text-white shadow-sm" : "text-k3 hover:text-k2")}>
            {r.split("–").pop()?.trim()}
          </button>
        ))}
      </div>

      {/* Unsaved banner */}
      {dirty && (
        <div className="flex items-center gap-2.5 px-4 py-2 rounded-lg bg-app-amber/8 border border-app-amber/25 text-[11px] text-app-amber -mt-4">
          <span className="w-1.5 h-1.5 rounded-full bg-app-amber shrink-0"/>
          Unsaved changes — save to apply across all employee tabs.
        </div>
      )}

      {/* Impact Factors */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <span className="w-2.5 h-2.5 rounded-sm" style={{ background: "var(--color-app-blue)" }}/>
          <h4 className="text-sm font-bold text-k1">Impact Factors</h4>
          <span className="text-[10px] text-k3 font-medium">— what they achieve (measurable outcomes)</span>
          <span className="ml-auto text-[10px] text-k3">{ifItems.length} factor{ifItems.length !== 1 ? "s" : ""}</span>
        </div>
        <CriteriaTable
          items={ifItems}
          onUpdate={(id, u) => updateItem("IF_MAP", id, u)}
          onDelete={id => deleteItem("IF_MAP", id)}
          onAdd={() => addItem("IF_MAP")}
          accentColor="var(--color-app-blue)"
          addLabel="Add impact factor"
        />
      </div>

      {/* Conduct */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <span className="w-2.5 h-2.5 rounded-sm" style={{ background: "var(--color-app-green)" }}/>
          <h4 className="text-sm font-bold text-k1">Conduct</h4>
          <span className="text-[10px] text-k3 font-medium">— how they show up (observable behaviours)</span>
          <span className="ml-auto text-[10px] text-k3">{bhItems.length} criterion{bhItems.length !== 1 ? "a" : ""}</span>
        </div>
        <CriteriaTable
          items={bhItems}
          onUpdate={(id, u) => updateItem("BH_MAP", id, u)}
          onDelete={id => deleteItem("BH_MAP", id)}
          onAdd={() => addItem("BH_MAP")}
          accentColor="var(--color-app-green)"
          addLabel="Add conduct criterion"
        />
      </div>
    </div>
  );
}
