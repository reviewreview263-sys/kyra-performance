import React, { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useAppData } from "@/lib/app-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
const isDev = import.meta.env.DEV;

interface DevStaff {
  id: string;
  name: string;
  role: string;
  dept: string;
}

export function Login() {
  const [, setLocation] = useLocation();
  const { auth } = useAppData();
  const qc = useQueryClient();
  const [loggingIn, setLoggingIn] = useState<string | null>(null);

  useEffect(() => {
    if (!auth.isLoading && auth.user) {
      setLocation("/");
    }
  }, [auth.isLoading, auth.user, setLocation]);

  const { data: devStaff = [] } = useQuery<DevStaff[]>({
    queryKey: ["dev_staff"],
    queryFn: async () => {
      const r = await fetch(`${BASE}/api/auth/dev-staff`);
      if (!r.ok) return [];
      return r.json();
    },
    enabled: isDev,
  });

  const handleDevLogin = async (userId: string) => {
    setLoggingIn(userId);
    try {
      const r = await fetch(`${BASE}/api/auth/dev-login/${userId}`, {
        method: "POST",
        credentials: "include",
      });
      if (r.ok) {
        qc.invalidateQueries({ queryKey: ["auth_user"] });
        setLocation("/");
      }
    } finally {
      setLoggingIn(null);
    }
  };

  const params = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
  const error = params.get("error");

  return (
    <div className="h-screen w-full flex bg-app-bg text-k1 font-sans">
      <div className="flex-1 flex flex-col p-8 lg:p-16 max-w-xl mx-auto z-10 relative justify-center">
        <div className="mb-10">
          <div className="inline-flex items-center gap-2.5 px-3 py-1.5 bg-white/5 border border-white/10 rounded-xl mb-8">
            <div className="w-5 h-5 rounded-md bg-gradient-to-br from-app-teal to-app-purple shadow-inner" />
            <span className="text-sm font-bold tracking-tight">Kyra</span>
          </div>
          <h1 className="text-3xl font-display font-bold tracking-tight mb-2">Welcome back.</h1>
          <p className="text-k3 text-sm">Sign in with your company Google account to continue.</p>
        </div>

        {error === "not_registered" && (
          <div className="mb-6 px-4 py-3 bg-app-red/10 border border-app-red/30 rounded-xl text-sm text-app-red">
            Your Google account isn't linked to a Kyra profile. Please ask your admin to add your work email to your staff record.
          </div>
        )}

        <button
          onClick={() => auth.login()}
          className="flex items-center justify-center gap-3 w-full py-3.5 px-6 bg-white text-[#1a1a1a] rounded-xl font-semibold text-sm hover:bg-white/90 active:scale-[0.98] transition-all shadow-lg shadow-black/20"
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 01-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
            <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 009 18z" fill="#34A853"/>
            <path d="M3.964 10.71A5.41 5.41 0 013.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 000 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05"/>
            <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 00.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
          </svg>
          Sign in with Google
        </button>

        {isDev && devStaff.length > 0 && (
          <div className="mt-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-px flex-1 bg-app-border" />
              <span className="text-[11px] text-k4 uppercase tracking-wider">Dev Quick Login</span>
              <div className="h-px flex-1 bg-app-border" />
            </div>
            <div className="grid gap-2">
              {devStaff.map((s) => (
                <button
                  key={s.id}
                  onClick={() => handleDevLogin(s.id)}
                  disabled={loggingIn !== null}
                  className="flex items-center gap-3 w-full px-4 py-2.5 bg-app-card border border-app-border rounded-xl text-left hover:border-app-teal/40 hover:bg-app-teal/5 disabled:opacity-50 transition-all"
                >
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-app-teal/20 to-app-purple/20 flex items-center justify-center text-xs font-bold text-k2">
                    {s.name.split(" ").map(n => n[0]).join("")}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-k1">
                      {loggingIn === s.id ? "Signing in…" : s.name}
                    </div>
                    <div className="text-[11px] text-k3 truncate">{s.role.split("–").pop()?.trim()}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        <p className="mt-6 text-[11px] text-k4 text-center">
          Access is restricted to registered employees only.
        </p>
      </div>

      <div className="hidden lg:flex flex-1 bg-app-surface border-l border-app-border p-16 flex-col justify-center relative overflow-hidden">
        <div className="absolute -top-40 -right-40 w-[600px] h-[600px] bg-app-teal/10 blur-[100px] rounded-full pointer-events-none" />
        <div className="absolute -bottom-40 -left-20 w-[500px] h-[500px] bg-app-purple/10 blur-[100px] rounded-full pointer-events-none" />
        
        <div className="relative z-10 max-w-md mx-auto">
          <div className="inline-flex items-center gap-3 px-4 py-2 bg-white/5 border border-white/10 rounded-2xl mb-8 backdrop-blur-md">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-app-teal to-app-purple shadow-inner" />
            <span className="text-base font-bold tracking-tight">Kyra</span>
          </div>
          <h2 className="text-5xl font-display font-bold leading-[1.1] tracking-tight mb-8">
            Performance <br />
            <span className="text-k3 font-light">& Insights</span>
          </h2>
          <div className="space-y-6">
            {[
              "Continuous impact & behaviour tracking",
              "Integrated goals & 1:1 transcripts",
              "AI-native employee synthesis"
            ].map((f, i) => (
              <div key={i} className="flex items-center gap-4 text-sm font-medium text-k2">
                <div className={`w-2 h-2 rounded-full ${i === 2 ? 'bg-app-teal shadow-[0_0_10px_var(--color-app-teal)]' : 'bg-k3'}`} />
                <span className={i === 2 ? 'text-app-teal' : ''}>{f}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
