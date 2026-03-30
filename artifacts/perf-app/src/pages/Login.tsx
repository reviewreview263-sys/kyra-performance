import React, { useEffect } from "react";
import { useLocation } from "wouter";
import { Avatar, Button } from "@/components/ui/core";
import { ChevronRight } from "lucide-react";
import { useAppData } from "@/lib/app-context";

export function Login() {
  const [, setLocation] = useLocation();
  const { staff: STAFF } = useAppData();

  useEffect(() => {
    if (localStorage.getItem("perf_user")) {
      setLocation("/");
    }
  }, [setLocation]);

  const handleLogin = (id: string) => {
    localStorage.setItem("perf_user", id);
    setLocation("/");
  };

  return (
    <div className="h-screen w-full flex bg-app-bg text-k1 font-sans">
      <div className="flex-1 flex flex-col p-8 lg:p-16 max-w-xl mx-auto z-10 relative">
        <div className="mb-12">
          <h1 className="text-3xl font-display font-bold tracking-tight mb-2">Welcome back.</h1>
          <p className="text-k3 text-sm">Select a demo user to enter the workspace.</p>
        </div>

        <div className="space-y-6">
          {[...new Set(STAFF.map(s => s.dept))].map(dept => {
            const users = STAFF.filter(s => s.dept === dept);
            if (!users.length) return null;
            return (
              <div key={dept}>
                <h3 className="text-[10px] font-bold text-k3 uppercase tracking-widest mb-3 pl-1">{dept}</h3>
                <div className="grid gap-2">
                  {users.map(u => (
                    <button 
                      key={u.id}
                      onClick={() => handleLogin(u.id)}
                      className="flex items-center gap-4 p-3 rounded-xl border border-app-border bg-app-card hover:bg-white/[0.04] hover:border-white/10 hover:shadow-lg transition-all text-left group"
                    >
                      <Avatar p={u} size={40} />
                      <div className="flex-1">
                        <div className="text-sm font-bold text-k1">{u.name}</div>
                        <div className="text-xs text-k3">{u.role}</div>
                      </div>
                      <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center group-hover:bg-white/10 transition-colors">
                        <ChevronRight className="w-4 h-4 text-k2" />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="hidden lg:flex flex-1 bg-app-surface border-l border-app-border p-16 flex-col justify-center relative overflow-hidden">
        {/* Decorative elements */}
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
