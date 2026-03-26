import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { STAFF, MOS } from "./constants";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const uid = () => Math.random().toString(36).slice(2, 8);

export const getKids = (id: string): any[] => STAFF.filter(s => s.mgr === id).flatMap(s => [s, ...getKids(s.id)]);

export const wavg = (its: any[], vals: Record<string, number>): number | null => {
  const h = its.filter(i => vals[i.id] != null);
  return h.length ? h.reduce((a, i) => a + vals[i.id] * i.w, 0) / h.reduce((a, i) => a + i.w, 0) : null;
};

export const ytdAvg = (its: any[], sc: any): number | null => {
  if (!sc) return null;
  const m = MOS.map((_, mi) => {
    const v: Record<string, number> = {};
    its.forEach(i => { if (sc[i.id]?.[mi]?.v != null) v[i.id] = sc[i.id][mi].v; });
    return wavg(its, v);
  }).filter(x => x != null) as number[];
  return m.length ? m.reduce((a, b) => a + b) / m.length : null;
};

export const mix = (a: number | null, b: number | null): number | null => 
  a == null ? b : b == null ? a : (a + b) / 2;

export const rcol = (v: number | null) => 
  v == null ? "var(--color-k3)" : v >= 3.5 ? "var(--color-app-green)" : v >= 2.5 ? "var(--color-app-blue)" : v >= 1.5 ? "var(--color-app-orange)" : "var(--color-app-red)";

export const rdim = (v: number | null) => 
  v == null ? "transparent" : v >= 3.5 ? "var(--color-app-green-dim)" : v >= 2.5 ? "var(--color-app-blue-dim)" : v >= 1.5 ? "var(--color-app-orange-dim)" : "var(--color-app-red-dim)";

export const rlbl = (v: number | null) => 
  v == null ? "—" : v >= 3.5 ? "Exceeds" : v >= 2.5 ? "Meets" : v >= 1.5 ? "Developing" : "Below";

export const ini = (n: string) => 
  n.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();

export const fmtShort = (iso: string | null | undefined) => { 
  if (!iso) return ""; 
  const d = new Date(iso); 
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }); 
};

export const timeAgo = (iso: string | null | undefined) => { 
  if (!iso) return ""; 
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000); 
  return s < 60 ? "just now" : s < 3600 ? `${Math.floor(s / 60)}m ago` : s < 86400 ? `${Math.floor(s / 3600)}h ago` : fmtShort(iso); 
};
