import * as React from "react"
import { cn, ini } from "@/lib/utils"
import { DEPT_COLORS } from "@/lib/constants"
import { Loader2 } from "lucide-react"

export const Avatar = ({ p, size = 32, className }: { p: any, size?: number, className?: string }) => {
  const color = DEPT_COLORS[p?.dept] || "#808080";
  return (
    <div 
      className={cn("flex items-center justify-center rounded-full shrink-0 font-bold", className)}
      style={{
        width: size, 
        height: size, 
        backgroundColor: `${color}15`, 
        border: `1px solid ${color}40`, 
        color: color, 
        fontSize: size * 0.35,
        letterSpacing: "-0.02em"
      }}
    >
      {p ? ini(p.name) : "?"}
    </div>
  )
}

export const Button = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "solid"|"ghost"|"outline", size?: "sm"|"md"|"lg", accent?: string }>(
  ({ className, variant = "solid", size = "md", accent, ...props }, ref) => {
    return (
      <button
        ref={ref}
        style={variant === "solid" && accent ? { backgroundColor: accent, color: "#000" } : {}}
        className={cn(
          "inline-flex items-center justify-center font-medium transition-all focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50",
          size === "sm" ? "h-7 px-3 text-[11px] rounded-md" : size === "lg" ? "h-10 px-5 text-sm rounded-lg" : "h-8 px-4 text-xs rounded-md",
          variant === "solid" && !accent ? "bg-white text-black hover:bg-white/90 shadow-md shadow-white/10" : "",
          variant === "ghost" ? "bg-transparent text-k2 hover:bg-white/5 hover:text-k1" : "",
          variant === "outline" ? "bg-transparent border border-app-border text-k2 hover:bg-white/5 hover:text-k1" : "",
          className
        )}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export const Badge = ({ children, color, className }: { children: React.ReactNode, color?: string, className?: string }) => (
  <span 
    className={cn("inline-flex items-center h-5 px-2 rounded font-medium text-[10px] whitespace-nowrap border", className)}
    style={{
      backgroundColor: color ? `${color}15` : "var(--color-app-border)",
      color: color || "var(--color-k2)",
      borderColor: color ? `${color}30` : "var(--color-app-border)"
    }}
  >
    {children}
  </span>
)

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "flex h-9 w-full rounded-md border border-app-border bg-app-input px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-k3 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-app-blue disabled:cursor-not-allowed disabled:opacity-50",
      className
    )}
    {...props}
  />
))
Input.displayName = "Input"

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "flex min-h-[60px] w-full rounded-md border border-app-border bg-app-input px-3 py-2 text-sm shadow-sm placeholder:text-k3 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-app-blue disabled:cursor-not-allowed disabled:opacity-50",
      className
    )}
    {...props}
  />
))
Textarea.displayName = "Textarea"

export const Spinner = ({ className }: { className?: string }) => (
  <Loader2 className={cn("h-4 w-4 animate-spin text-app-teal", className)} />
)
