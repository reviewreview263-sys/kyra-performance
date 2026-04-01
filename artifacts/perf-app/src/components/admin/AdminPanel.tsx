import React, { useState } from "react";
import { Users, Layers, ShieldCheck, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import { StaffTab } from "./StaffTab";
import { CriteriaTab } from "./CriteriaTab";
import { SlackTab } from "./SlackTab";

const TABS = [
  { k: "people",   lbl: "People",    icon: <Users className="w-3.5 h-3.5"/>,    desc: "Manage employees & reporting lines" },
  { k: "criteria", lbl: "Framework", icon: <Layers className="w-3.5 h-3.5"/>,   desc: "Edit Impact Factors & Conduct criteria" },
  { k: "slack",    lbl: "Slack",     icon: <MessageSquare className="w-3.5 h-3.5"/>, desc: "Configure Slack reminders" },
];

export function AdminPanel() {
  const [tab, setTab] = useState("people");

  return (
    <div className="flex-1 overflow-y-auto bg-app-bg animate-in fade-in duration-300">
      <div className="px-6 pt-6 pb-0 border-b border-app-border">
        <div className="flex items-center gap-2 mb-5">
          <div className="p-2 rounded-lg bg-app-amber/10 border border-app-amber/20">
            <ShieldCheck className="w-4 h-4 text-app-amber"/>
          </div>
          <div>
            <h2 className="text-base font-bold text-k1 leading-tight">Admin</h2>
            <p className="text-[10px] text-k3">System configuration and management</p>
          </div>
        </div>
        <div className="flex gap-1">
          {TABS.map(t => (
            <button key={t.k} onClick={() => setTab(t.k)}
              className={cn(
                "flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all -mb-px",
                tab === t.k
                  ? "border-app-amber text-white"
                  : "border-transparent text-k3 hover:text-k2"
              )}>
              {t.icon}
              {t.lbl}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-y-auto">
        {tab === "people"   && <StaffTab/>}
        {tab === "criteria" && <CriteriaTab/>}
        {tab === "slack"    && <SlackTab/>}
      </div>
    </div>
  );
}
