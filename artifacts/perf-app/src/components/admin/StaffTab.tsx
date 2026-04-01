import React, { useState } from "react";
import { useAppData, type StaffMember } from "@/lib/app-context";
import { useSaveAdminStaff } from "@/hooks/use-admin-data";
import { Avatar, Button, Badge } from "@/components/ui/core";
import { Plus, Pencil, Trash2, X, Check, UserRound, Building2, Send } from "lucide-react";
import { cn, uid } from "@/lib/utils";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

const ROLES = ["Client Solutions – CSM", "Campaign Manager – CM"];
const DEPTS: Record<string, string> = {
  "Client Solutions – CSM": "Client Solutions",
  "Campaign Manager – CM": "Campaigns",
};

const EMPTY: Omit<StaffMember, "id"> = { name: "", role: ROLES[0], dept: DEPTS[ROLES[0]], mgr: null, email: "" };

interface FormState extends Omit<StaffMember, "id"> { id?: string }

export function StaffTab() {
  const { staff } = useAppData();
  const saveMut = useSaveAdminStaff();

  const [modal, setModal] = useState<FormState | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const handleSendReminders = async () => {
    setSending(true);
    setSendResult(null);
    try {
      const r = await fetch(`${BASE}/api/slack/dm-managers`, {
        method: "POST",
        credentials: "include",
      });
      const data = await r.json();
      if (data.sent) {
        const errPart = data.errors ? `\n${data.errors.join(", ")}` : "";
        setSendResult({ ok: true, msg: `Sent to ${data.sentCount}/${data.totalManagers} managers.${errPart}` });
      } else {
        setSendResult({ ok: false, msg: data.reason || data.error || "Could not send reminders." });
      }
    } catch (e: any) {
      setSendResult({ ok: false, msg: e.message });
    } finally {
      setSending(false);
      setTimeout(() => setSendResult(null), 6000);
    }
  };

  const managers = staff.filter(s => s.mgr === null);

  const openAdd = () => { setErr(""); setModal({ ...EMPTY }); };
  const openEdit = (s: StaffMember) => { setErr(""); setModal({ ...s }); };
  const closeModal = () => { setModal(null); setErr(""); };

  const handleSave = () => {
    if (!modal) return;
    if (!modal.name.trim()) { setErr("Name is required."); return; }
    if (!modal.role) { setErr("Role is required."); return; }
    setErr("");

    let next: StaffMember[];
    if (modal.id) {
      next = staff.map(s => s.id === modal.id ? { ...modal, id: modal.id, dept: DEPTS[modal.role] ?? modal.dept } : s);
    } else {
      const newMember: StaffMember = { ...modal, id: `u${Date.now().toString(36)}`, dept: DEPTS[modal.role] ?? modal.dept };
      next = [...staff, newMember];
    }
    saveMut.mutate(next, { onSuccess: closeModal });
  };

  const handleDelete = (id: string) => {
    const next = staff.filter(s => s.id !== id).map(s => s.mgr === id ? { ...s, mgr: null } : s);
    saveMut.mutate(next, { onSuccess: () => setDeleteId(null) });
  };

  const byDept = ROLES.reduce<Record<string, StaffMember[]>>((acc, role) => {
    const dept = DEPTS[role];
    acc[dept] = staff.filter(s => DEPTS[s.role] === dept);
    return acc;
  }, {});

  const deptColor: Record<string, string> = { "Client Solutions": "var(--color-app-green)", "Campaigns": "var(--color-app-blue)" };

  return (
    <div className="p-6 max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-base font-bold text-k1 mb-0.5">People</h3>
          <p className="text-xs text-k3">{staff.length} employees · {managers.length} managers</p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={handleSendReminders} disabled={sending} className="gap-1.5">
            <Send className="w-3.5 h-3.5"/> {sending ? "Sending..." : "Send Reminders to Managers"}
          </Button>
          <Button size="sm" accent="white" onClick={openAdd} className="gap-1.5">
            <Plus className="w-3.5 h-3.5"/> Add Employee
          </Button>
        </div>
      </div>

      {sendResult && (
        <div className={cn(
          "px-4 py-3 rounded-xl text-sm mb-4",
          sendResult.ok
            ? "bg-app-green/10 border border-app-green/30 text-app-green"
            : "bg-app-red/10 border border-app-red/30 text-app-red"
        )}>
          {sendResult.msg}
        </div>
      )}

      <div className="space-y-6">
        {Object.entries(byDept).map(([dept, members]) => (
          <div key={dept}>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 rounded-full" style={{ background: deptColor[dept] }}/>
              <span className="text-[10px] font-bold text-k3 uppercase tracking-widest">{dept}</span>
              <span className="text-[10px] text-k3">({members.length})</span>
            </div>
            <div className="bg-app-card border border-app-border rounded-xl overflow-hidden">
              {members.length === 0 && (
                <div className="px-4 py-6 text-center text-xs text-k3">No employees in this department</div>
              )}
              {members.map((s, i) => {
                const mgrObj = s.mgr ? staff.find(x => x.id === s.mgr) : null;
                const reports = staff.filter(x => x.mgr === s.id);
                return (
                  <div key={s.id} className={cn("flex items-center gap-3 px-4 py-3 hover:bg-white/[0.02] transition-colors group", i > 0 && "border-t border-app-border/60")}>
                    <Avatar p={s} size={32}/>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-k1">{s.name}</div>
                      <div className="text-[11px] text-k3">{s.email || <span className="text-app-orange/70">No email set</span>}</div>
                    </div>
                    <div className="flex items-center gap-4 text-[11px] text-k3 mr-4">
                      {mgrObj ? (
                        <span className="flex items-center gap-1.5">
                          <span className="text-k4">Reports to</span>
                          <Avatar p={mgrObj} size={16}/>
                          <span className="text-k2 font-medium">{mgrObj.name.split(" ")[0]}</span>
                        </span>
                      ) : (
                        <Badge variant="subtle" className="text-[10px]">Manager</Badge>
                      )}
                      {reports.length > 0 && (
                        <span className="flex items-center gap-1">
                          <UserRound className="w-3 h-3"/>
                          {reports.length} direct{reports.length > 1 ? "s" : ""}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => openEdit(s)} className="p-1.5 rounded-lg hover:bg-white/10 text-k3 hover:text-k1 transition-colors">
                        <Pencil className="w-3.5 h-3.5"/>
                      </button>
                      {deleteId === s.id ? (
                        <div className="flex items-center gap-1 ml-1">
                          <span className="text-[10px] text-app-red font-semibold mr-1">Delete?</span>
                          <button onClick={() => handleDelete(s.id)} className="p-1.5 rounded-lg bg-app-red/10 hover:bg-app-red/20 text-app-red transition-colors">
                            <Check className="w-3.5 h-3.5"/>
                          </button>
                          <button onClick={() => setDeleteId(null)} className="p-1.5 rounded-lg hover:bg-white/10 text-k3 transition-colors">
                            <X className="w-3.5 h-3.5"/>
                          </button>
                        </div>
                      ) : (
                        <button onClick={() => setDeleteId(s.id)} className="p-1.5 rounded-lg hover:bg-app-red/10 text-k3 hover:text-app-red transition-colors">
                          <Trash2 className="w-3.5 h-3.5"/>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-app-raised border border-app-border rounded-2xl shadow-2xl w-full max-w-md mx-4 animate-in slide-in-from-bottom-4 duration-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-app-border">
              <h4 className="text-sm font-bold text-k1">{modal.id ? "Edit Employee" : "Add Employee"}</h4>
              <button onClick={closeModal} className="p-1.5 rounded-lg hover:bg-white/10 text-k3 transition-colors"><X className="w-4 h-4"/></button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="text-[11px] font-bold text-k3 uppercase tracking-wider block mb-1.5">Full Name</label>
                <input
                  className="w-full bg-app-card border border-app-border rounded-lg px-3 py-2.5 text-sm text-k1 placeholder:text-k4 focus:outline-none focus:border-app-blue/50 focus:ring-1 focus:ring-app-blue/20 transition-all"
                  placeholder="e.g. Alex Rivera"
                  value={modal.name}
                  onChange={e => setModal(m => m ? { ...m, name: e.target.value } : m)}
                  autoFocus
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-k3 uppercase tracking-wider block mb-1.5">Role</label>
                <select
                  className="w-full bg-app-card border border-app-border rounded-lg px-3 py-2.5 text-sm text-k1 focus:outline-none focus:border-app-blue/50 focus:ring-1 focus:ring-app-blue/20 transition-all"
                  value={modal.role}
                  onChange={e => setModal(m => m ? { ...m, role: e.target.value, dept: DEPTS[e.target.value] ?? m.dept } : m)}
                >
                  {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold text-k3 uppercase tracking-wider block mb-1.5">Work Email</label>
                <input
                  className="w-full bg-app-card border border-app-border rounded-lg px-3 py-2.5 text-sm text-k1 placeholder:text-k4 focus:outline-none focus:border-app-blue/50 focus:ring-1 focus:ring-app-blue/20 transition-all"
                  placeholder="name@company.com"
                  type="email"
                  value={modal.email ?? ""}
                  onChange={e => setModal(m => m ? { ...m, email: e.target.value } : m)}
                />
                <p className="text-[10px] text-k4 mt-1.5">Must match the employee's Google account email for sign-in to work.</p>
              </div>
              <div>
                <label className="text-[11px] font-bold text-k3 uppercase tracking-wider block mb-1.5">Line Manager</label>
                <select
                  className="w-full bg-app-card border border-app-border rounded-lg px-3 py-2.5 text-sm text-k1 focus:outline-none focus:border-app-blue/50 focus:ring-1 focus:ring-app-blue/20 transition-all"
                  value={modal.mgr ?? ""}
                  onChange={e => setModal(m => m ? { ...m, mgr: e.target.value || null } : m)}
                >
                  <option value="">— No manager (top-level) —</option>
                  {staff.filter(s => s.id !== modal.id).map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
                <p className="text-[10px] text-k4 mt-1.5">Top-level employees appear as managers in the sidebar.</p>
              </div>
              {err && <p className="text-xs text-app-red font-semibold">{err}</p>}
            </div>
            <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-app-border">
              <Button variant="ghost" size="sm" onClick={closeModal}>Cancel</Button>
              <Button accent="white" size="sm" onClick={handleSave} disabled={saveMut.isPending}>
                {saveMut.isPending ? "Saving…" : modal.id ? "Save Changes" : "Add Employee"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
