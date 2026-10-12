"use client";

import { motion, useInView } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "./cn";

/* ---------- Reveal on scroll ---------- */
export function Reveal({ children, delay = 0, y = 28, className, once = true }: { children: ReactNode; delay?: number; y?: number; className?: string; once?: boolean }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once, margin: "-60px" }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

/* ---------- Animated counter ---------- */
export function Counter({ to, suffix = "", prefix = "", decimals = 0, duration = 1.6, className }: { to: number; suffix?: string; prefix?: string; decimals?: number; duration?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!inView) return;
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / (duration * 1000));
      const eased = 1 - Math.pow(1 - p, 4);
      setVal(to * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, to, duration]);
  return (
    <span ref={ref} className={className}>
      {prefix}
      {val.toLocaleString("pt-BR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
      {suffix}
    </span>
  );
}

/* ---------- Logo ---------- */
export function Logo({ dark = false, compact = false }: { dark?: boolean; compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="relative grid h-9 w-9 shrink-0 place-items-center rounded-[12px] bg-[#ccff00] shadow-[0_0_24px_rgba(204,255,0,0.35)]">
        <div className="relative grid h-[22px] w-[22px] place-items-center rounded-full bg-[#151722]">
          <div className="h-[12px] w-[14px] rounded-t-full border-t-[3.5px] border-x-[3.5px] border-[#ccff00]" />
        </div>
      </div>
      {!compact && (
        <div className="leading-none">
          <div className={cn("font-display text-[19px] font-extrabold tracking-tight", dark ? "text-[#0e1218]" : "text-white")}>Mecora</div>
          <div className={cn("text-[10px] font-semibold tracking-wider uppercase", dark ? "text-slate-500" : "text-white/60")}>Gestão Inteligente</div>
        </div>
      )}
    </div>
  );
}

/* ---------- Buttons ---------- */
export function LimeButton({ children, onClick, className, small = false }: { children: ReactNode; onClick?: () => void; className?: string; small?: boolean }) {
  return (
    <motion.button
      whileHover={{ scale: 1.03, y: -1 }}
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      className={cn(
        "group relative inline-flex cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-full bg-[#c8f135] font-display font-bold text-[#060709] shadow-[0_12px_40px_-8px_rgba(200,241,53,0.55)] transition-shadow hover:shadow-[0_16px_50px_-6px_rgba(200,241,53,0.7)]",
        small ? "px-5 py-2.5 text-[13.5px]" : "px-7 py-3.5 text-[15px]",
        className
      )}
    >
      <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/50 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
      <span className="relative flex items-center gap-2">{children}</span>
    </motion.button>
  );
}

export function GhostButton({ children, onClick, className, light = false }: { children: ReactNode; onClick?: () => void; className?: string; light?: boolean }) {
  return (
    <motion.button
      whileHover={{ scale: 1.03, y: -1 }}
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border font-display font-semibold transition-colors",
        light
          ? "border-slate-900/15 bg-white/60 px-7 py-3.5 text-[15px] text-slate-900 hover:border-slate-900/30"
          : "border-white/15 bg-white/[0.06] px-7 py-3.5 text-[15px] text-white backdrop-blur hover:border-white/30 hover:bg-white/[0.1]",
        className
      )}
    >
      {children}
    </motion.button>
  );
}

/* ---------- Section heading ---------- */
export function SectionTag({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return (
    <div className={cn("inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-[12px] font-semibold tracking-[0.14em] uppercase", light ? "border-slate-900/10 bg-white text-slate-600" : "border-[#c8f135]/25 bg-[#c8f135]/[0.07] text-[#c8f135]")}>
      <span className={cn("h-1.5 w-1.5 rounded-full", light ? "bg-slate-900" : "bg-[#c8f135] animate-pulse-dot")} />
      {children}
    </div>
  );
}

/* ---------- Mercosul plate ---------- */
export function Plate({ code, dark = false, className }: { code: string; dark?: boolean; className?: string }) {
  return (
    <div className={cn("relative inline-flex flex-col items-center overflow-hidden rounded-[6px] px-2.5 pt-[11px] pb-[3px]", dark ? "plate-dark" : "plate", className)}>
      <span className="absolute top-[1px] text-[6px] font-bold tracking-[0.22em] text-white/95">BRASIL</span>
      <span className={cn("text-[11.5px] leading-none font-bold", dark ? "text-white" : "text-[#0e1218]")}>{code}</span>
    </div>
  );
}

/* ---------- Avatar ---------- */
const avatarColors = ["bg-amber-100 text-amber-800", "bg-violet-100 text-violet-800", "bg-sky-100 text-sky-800", "bg-emerald-100 text-emerald-800", "bg-rose-100 text-rose-800", "bg-lime-100 text-lime-800"];
export function Avatar({ initials, index = 0, size = "md" }: { initials: string; index?: number; size?: "sm" | "md" }) {
  return (
    <div className={cn("grid shrink-0 place-items-center rounded-full font-bold", avatarColors[index % avatarColors.length], size === "sm" ? "h-7 w-7 text-[10px]" : "h-9 w-9 text-[12px]")}>
      {initials}
    </div>
  );
}

/* ---------- Toast ---------- */
export function Toast({ message, show }: { message: string; show: boolean }) {
  return (
    <motion.div
      initial={false}
      animate={show ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 16, scale: 0.95 }}
      className="pointer-events-none fixed bottom-6 left-1/2 z-[200] -translate-x-1/2"
    >
      <div className="flex items-center gap-2.5 rounded-full border border-[#c8f135]/30 bg-[#0b0e13]/95 py-3 pr-6 pl-4 shadow-2xl backdrop-blur-xl">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-[#c8f135] text-sm text-black">✓</span>
        <span className="text-sm font-semibold whitespace-nowrap text-white">{message}</span>
      </div>
    </motion.div>
  );
}

/* ---------- Scroll progress ---------- */
export function ScrollProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setP(h > 0 ? (window.scrollY / h) * 100 : 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <div className="fixed top-0 left-0 z-[150] h-[3px] w-full bg-transparent">
      <div className="h-full bg-gradient-to-r from-[#9dc41a] via-[#c8f135] to-[#dcff5c] shadow-[0_0_12px_rgba(200,241,53,0.8)] transition-[width]" style={{ width: `${p}%` }} />
    </div>
  );
}
