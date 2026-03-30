import React, { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { StaffMember } from "@/lib/app-context";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface AuthUser { userId: string; name: string; role: string; email?: string; }

export function Setup() {
  const [, setLocation] = useLocation();
  const qc = useQueryClient();

  const { data: authUser } = useQuery<AuthUser | null>({
    queryKey: ["auth_user"],
    queryFn: async () => {
      const r = await fetch(`${BASE}/api/auth/user`, { credentials: "include" });
      if (!r.ok) return null;
      const d = await r.json();
      return d.userId ? d : null;
    },
  });

  const { data: staff = [], isLoading } = useQuery<StaffMember[]>({
    queryKey: ["setup_staff"],
    queryFn: async () => {
      const r = await fetch(`${BASE}/api/admin/staff`);
      if (!r.ok) return [];
      return r.json();
    },
  });

  const [emails, setEmails] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  // Is this an unlinked Google user who was redirected here?
  const isUnlinked = authUser && !authUser.role;
  const googleEmail = isUnlinked ? authUser.email : undefined;

  const getEmail = (s: StaffMember) =>
    emails[s.id] !== undefined ? emails[s.id] : s.email ?? "";

  const handleSave = async () => {
    setSaving(true);
    const updated = staff.map((s) => ({ ...s, email: getEmail(s) || s.email }));
    await fetch(`${BASE}/api/admin/staff`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ list: updated }),
    });
    setSaving(false);
    setDone(true);
    qc.invalidateQueries({ queryKey: ["admin_staff"] });
    qc.invalidateQueries({ queryKey: ["auth_user"] });
  };

  return (
    <div className="min-h-screen bg-app-bg text-k1 font-sans flex items-center justify-center p-8">
      <div className="w-full max-w-lg">
        <div className="inline-flex items-center gap-2.5 px-3 py-1.5 bg-white/5 border border-white/10 rounded-xl mb-8">
          <div className="w-5 h-5 rounded-md bg-gradient-to-br from-app-teal to-app-purple shadow-inner" />
          <span className="text-sm font-bold tracking-tight">Kyra — Account Setup</span>
        </div>

        {isUnlinked ? (
          <>
            <h1 className="text-2xl font-bold tracking-tight mb-2">Link your Google account</h1>
            <p className="text-sm text-k3 mb-4">
              You signed in as <span className="text-k1 font-semibold">{googleEmail}</span>, but that email isn't linked to any employee profile yet.
            </p>
            <div className="bg-app-blue/10 border border-app-blue/30 rounded-xl px-4 py-3 text-sm text-app-blue mb-6">
              Find your name below and type <span className="font-semibold">{googleEmail}</span> into the email field next to it, then click Save.
            </div>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-bold tracking-tight mb-2">Connect Google Accounts</h1>
            <p className="text-sm text-k3 mb-8">
              Enter each employee's Google work email. It must exactly match the email they use to sign into Google.
            </p>
          </>
        )}

        {done ? (
          <div className="bg-app-green/10 border border-app-green/30 rounded-xl p-5 text-sm text-app-green mb-6">
            Saved. {isUnlinked ? "Sign in again with Google to enter the app." : "Everyone can now sign in with Google."}
          </div>
        ) : null}

        {isLoading ? (
          <div className="text-k3 text-sm">Loading staff…</div>
        ) : (
          <div className="bg-app-card border border-app-border rounded-xl overflow-hidden mb-6">
            {staff.map((s, i) => (
              <div key={s.id} className={`flex items-center gap-4 px-4 py-3 ${i > 0 ? "border-t border-app-border/60" : ""}`}>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-k1">{s.name}</div>
                  <div className="text-[11px] text-k3">{s.role.split("–").pop()?.trim()}</div>
                </div>
                <input
                  type="email"
                  placeholder="name@company.com"
                  className="w-56 bg-app-bg border border-app-border rounded-lg px-3 py-2 text-sm text-k1 placeholder:text-k4 focus:outline-none focus:border-app-blue/50 focus:ring-1 focus:ring-app-blue/20 transition-all"
                  value={getEmail(s)}
                  onChange={(e) =>
                    setEmails((prev) => ({ ...prev, [s.id]: e.target.value }))
                  }
                />
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-3">
          <button
            onClick={handleSave}
            disabled={saving || isLoading}
            className="flex-1 py-3 px-6 bg-white text-[#1a1a1a] rounded-xl font-semibold text-sm hover:bg-white/90 disabled:opacity-50 transition-all"
          >
            {saving ? "Saving…" : "Save Email Addresses"}
          </button>
          {done && (
            <button
              onClick={() => {
                if (isUnlinked) {
                  window.location.href = `${BASE}/api/auth/google`;
                } else {
                  setLocation("/login");
                }
              }}
              className="py-3 px-6 bg-app-teal/10 text-app-teal border border-app-teal/30 rounded-xl font-semibold text-sm hover:bg-app-teal/20 transition-all"
            >
              {isUnlinked ? "Sign in now →" : "Go to Login →"}
            </button>
          )}
        </div>

        <p className="mt-6 text-[11px] text-k4">
          This page is only for initial setup. Once everyone has been configured, you can access it again any time at <code className="text-k3">/setup</code>.
        </p>
      </div>
    </div>
  );
}
