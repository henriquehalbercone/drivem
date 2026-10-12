"use client";

import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Play, Search, Bell, Plus, Check, MessageCircle, Star, Zap, ChevronRight, Menu, X, Wrench, FileText, Users, Package, Wallet, LayoutDashboard, Tv, ScanLine, Fuel, ShieldCheck } from "lucide-react";
import { cn } from "./cn";
import { Logo, LimeButton, GhostButton, Counter, Plate, Reveal } from "./ui";
import { fmtBRL, initialOS, statusMeta } from "./data";

/* ================= NAVBAR ================= */
export function Navbar({ onLogin, onCta }: { onLogin: () => void; onCta: () => void }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);
  const links = [
    { label: "Demonstração", href: "#demo" },
    { label: "Como funciona", href: "#fluxo" },
    { label: "Recursos", href: "#recursos" },
    { label: "Preço", href: "#planos" },
    { label: "Depoimentos", href: "#depoimentos" },
  ];
  return (
    <>
      <motion.header
        initial={{ y: -70, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="fixed top-0 right-0 left-0 z-[100] px-3 pt-2.5 sm:px-5 sm:pt-4"
      >
        <div className={cn("mx-auto flex max-w-[1200px] items-center justify-between rounded-2xl px-3.5 py-2.5 sm:px-5 sm:py-3 transition-all duration-300", scrolled ? "glass-dark bg-[#0b0e13]/90 shadow-[0_16px_50px_-12px_rgba(0,0,0,0.85)] border border-white/10 backdrop-blur-xl" : "border border-transparent bg-transparent")}>
          <a href="#topo" className="flex items-center gap-2.5">
            <Logo />
          </a>
          <nav className="hidden items-center gap-1 lg:flex">
            {links.map((l) => (
              <a key={l.label} href={l.href} className="rounded-full px-4 py-2 text-[13.5px] font-medium text-white/65 transition-colors hover:bg-white/[0.07] hover:text-white">
                {l.label}
              </a>
            ))}
          </nav>
          <div className="hidden items-center gap-2.5 lg:flex">
            <button onClick={onLogin} className="cursor-pointer rounded-full px-5 py-2.5 text-[13.5px] font-semibold text-white/80 transition hover:bg-white/[0.07] hover:text-white">
              Entrar
            </button>
            <button onClick={onCta} className="group cursor-pointer rounded-full bg-[#c8f135] px-5 py-2.5 text-[13.5px] font-bold text-[#060709] transition hover:shadow-[0_0_28px_rgba(200,241,53,0.5)]">
              Testar 30 dias grátis <ArrowRight className="ml-1 inline h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
          <button onClick={() => setOpen(!open)} aria-label="Abrir menu" className="grid h-10 w-10 cursor-pointer place-items-center rounded-xl border border-white/10 bg-white/[0.06] text-white lg:hidden">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </motion.header>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[99] bg-[#060709]/80 backdrop-blur-xl lg:hidden">
            <motion.div initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 24, opacity: 0 }} transition={{ delay: 0.05 }} className="mx-4 mt-24 rounded-3xl border border-white/10 bg-[#0b0e13] p-6">
              <div className="flex flex-col gap-1">
                {links.map((l, i) => (
                  <motion.a key={l.label} href={l.href} onClick={() => setOpen(false)} initial={{ x: -16, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.08 + i * 0.05 }} className="flex items-center justify-between rounded-2xl px-4 py-3.5 font-display text-lg font-semibold text-white hover:bg-white/[0.06]">
                    {l.label} <ChevronRight className="h-5 w-5 text-[#c8f135]" />
                  </motion.a>
                ))}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <button onClick={() => { setOpen(false); onLogin(); }} className="cursor-pointer rounded-2xl border border-white/15 py-3.5 font-semibold text-white">Entrar</button>
                <button onClick={() => { setOpen(false); onCta(); }} className="cursor-pointer rounded-2xl bg-[#c8f135] py-3.5 font-bold text-black">Testar 30 dias grátis</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/* ================= TYPEWRITER PLATE ================= */
function useTypewriter(words: string[], speed = 95, pause = 1700) {
  const [text, setText] = useState("");
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    const word = words[idx % words.length];
    let char = 0;
    let timeout: ReturnType<typeof setTimeout>;
    let deleting = false;
    const tick = () => {
      if (!deleting) {
        char++;
        setText(word.slice(0, char));
        if (char >= word.length) { deleting = true; timeout = setTimeout(tick, pause); return; }
        timeout = setTimeout(tick, speed);
      } else {
        char -= 2;
        if (char <= 0) { setText(""); setIdx((i) => (i + 1) % words.length); return; }
        setText(word.slice(0, char));
        timeout = setTimeout(tick, 40);
      }
    };
    timeout = setTimeout(tick, 400);
    return () => clearTimeout(timeout);
  }, [idx]);
  return text;
}

/* ================= HERO DASHBOARD MOCK ================= */
function HeroDashboard() {
  const ref = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const onMove = (e: React.MouseEvent) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    setTilt({ x: py * -7, y: px * 9 });
  };
  const bars = [45, 22, 65, 45, 60, 29];
  return (
    <div ref={ref} onMouseMove={onMove} onMouseLeave={() => setTilt({ x: 0, y: 0 })} className="relative mx-auto w-full max-w-[1080px] [perspective:1600px]">
      {/* glow */}
      <div className="absolute -inset-x-8 top-8 -bottom-10 rounded-[40px] bg-[#c8f135]/[0.07] blur-3xl" />
      <motion.div
        initial={{ opacity: 0, y: 80, rotateX: 14 }}
        animate={{ opacity: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 1.1, delay: 0.55, ease: [0.22, 1, 0.36, 1] }}
        style={{ transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`, transition: "transform 0.25s ease-out" }}
        className="card-3d relative overflow-hidden rounded-[20px] border border-white/12 bg-[#f2f3f6] shadow-[0_40px_120px_-20px_rgba(0,0,0,0.8)] sm:rounded-[28px]"
      >
        {/* browser bar */}
        <div className="flex items-center gap-2 border-b border-slate-200 bg-white px-4 py-2.5">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" /><span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" /><span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          </div>
          <div className="mx-auto flex w-full max-w-[320px] items-center justify-center gap-1.5 rounded-full bg-slate-100 px-4 py-1 text-[11px] font-medium text-slate-500">
            <ShieldCheck className="h-3 w-3 text-emerald-500" /> app.drivem.com.br/painel
          </div>
          <div className="w-12" />
        </div>
        <div className="flex">
          {/* sidebar */}
          <div className="hidden w-[172px] shrink-0 flex-col gap-1 bg-[#0b0e13] p-3 sm:flex">
            <div className="mb-2 flex items-center gap-2 px-2 py-1.5">
              <div className="grid h-7 w-7 place-items-center rounded-[9px] bg-[#c8f135]"><div className="h-2.5 w-2.5 rounded-full border-2 border-black" /></div>
              <div className="text-[13px] font-bold text-white">Drivem</div>
            </div>
            {[
              { icon: LayoutDashboard, label: "Dashboard", active: true },
              { icon: Wrench, label: "Ordens de Serviço", badge: "9" },
              { icon: FileText, label: "Orçamentos", badge: "5" },
              { icon: Users, label: "Clientes & Frotas" },
              { icon: Package, label: "Estoque & Peças" },
              { icon: Wallet, label: "Financeiro" },
            ].map((it) => (
              <div key={it.label} className={cn("flex items-center gap-2 rounded-xl px-2.5 py-2 text-[11px] font-medium", it.active ? "bg-[#c8f135] text-black" : "text-white/55")}>
                <it.icon className="h-3.5 w-3.5" /> <span className="truncate">{it.label}</span>
                {it.badge && <span className="ml-auto rounded-full bg-white/15 px-1.5 text-[9px]">{it.badge}</span>}
              </div>
            ))}
            <div className="mt-auto rounded-2xl border border-white/10 bg-white/[0.04] p-3">
              <div className="flex items-center gap-1.5 text-[9px] font-bold text-[#c8f135]"><Tv className="h-3 w-3" /> PAINEL TV</div>
              <div className="mt-1 flex items-end gap-1">
                {[40, 70, 55, 90].map((h, i) => (
                  <motion.div key={i} initial={{ height: 0 }} animate={{ height: h * 0.32 }} transition={{ delay: 1 + i * 0.12, duration: 0.6 }} className="w-full rounded-sm bg-[#c8f135]/70" />
                ))}
              </div>
            </div>
          </div>
          {/* main */}
          <div className="min-w-0 flex-1 p-3 text-left sm:p-5">
            <div className="flex items-center gap-2">
              <div className="hidden items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 shadow-sm sm:flex">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Oficina Central
              </div>
              <div className="flex flex-1 items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[11px] text-slate-400 shadow-sm">
                <Search className="h-3.5 w-3.5" /> Buscar ordem, placa, cliente…
              </div>
              <div className="hidden rounded-full bg-white p-1.5 shadow-sm sm:block"><Bell className="h-3.5 w-3.5 text-slate-600" /></div>
              <div className="flex items-center gap-1 rounded-full bg-[#0e1218] px-3 py-1.5 text-[11px] font-bold text-[#c8f135]"><Plus className="h-3 w-3" /> Nova OS</div>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 sm:gap-3">
              {[
                { label: "Orçamentos abertos", value: "R$ 3.415", sub: "4 aguardando resposta" },
                { label: "Veículos no box", value: "9 ativos", sub: "1 OS no alerta", alert: true },
                { label: "Prontos p/ retirada", value: "R$ 5,3 mil", sub: "2 veículos finalizados" },
              ].map((c) => (
                <div key={c.label} className="rounded-2xl bg-white p-2.5 shadow-sm sm:p-3.5">
                  <div className="truncate text-[9px] font-semibold tracking-wide text-slate-400 uppercase sm:text-[10px]">{c.label}</div>
                  <div className="font-display text-[13px] font-extrabold text-slate-900 sm:text-lg">{c.value}</div>
                  <div className={cn("text-[9px] font-medium sm:text-[10.5px]", c.alert ? "text-rose-500" : "text-slate-400")}>{c.sub}</div>
                </div>
              ))}
            </div>
            <div className="mt-2 grid gap-2 sm:mt-3 sm:grid-cols-[1fr_200px] sm:gap-3">
              <div className="rounded-2xl bg-white p-3 shadow-sm sm:p-4">
                <div className="flex items-center justify-between">
                  <div className="text-[11px] font-bold text-slate-900 sm:text-[13px]">Produção & Faturamento</div>
                  <div className="rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-bold text-emerald-600">Mês atual</div>
                </div>
                <div className="mt-2 flex h-[86px] items-end justify-around gap-1.5 sm:h-[110px]">
                  {bars.map((h, i) => (
                    <div key={i} className="flex h-full flex-col items-center justify-end gap-1">
                      <motion.div initial={{ height: 0 }} animate={{ height: `${h}%` }} transition={{ delay: 0.9 + i * 0.1, duration: 0.7, ease: [0.22, 1, 0.36, 1] }} className={cn("w-4 rounded-full sm:w-6", i === bars.length - 1 ? "bg-[#b8e02c] shadow-[0_0_16px_rgba(200,241,53,0.6)]" : "bg-[#0e1218]")} />
                      <span className="text-[7px] font-bold text-slate-400 sm:text-[8px]">{["MAI", "JUN", "JUL", "AGO", "SET", "OUT"][i]}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="hidden flex-col gap-2 sm:flex">
                {initialOS.slice(4, 7).map((os, i) => (
                  <motion.div key={os.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.2 + i * 0.15 }} className="rounded-2xl border border-slate-100 bg-white p-2.5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] font-bold text-slate-400">{os.id}</span>
                      <Plate code={os.plate} className="scale-[0.8]" />
                    </div>
                    <div className="mt-0.5 text-[11px] font-bold text-slate-900">{os.vehicle}</div>
                    <div className="flex items-center justify-between">
                      <span className={cn("inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[8.5px] font-bold", statusMeta[os.status].pill)}>
                        <span className={cn("h-1 w-1 rounded-full", statusMeta[os.status].dot)} />{statusMeta[os.status].label}
                      </span>
                      <span className="text-[10px] font-extrabold text-slate-900">{fmtBRL(os.value)}</span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
            {/* mobile OS strip */}
            <div className="mt-2 flex gap-2 overflow-x-auto no-scrollbar sm:hidden">
              {initialOS.slice(4, 7).map((os) => (
                <div key={os.id} className="w-[190px] shrink-0 rounded-2xl bg-white p-2.5 shadow-sm">
                  <div className="flex items-center justify-between"><span className="text-[9px] font-bold text-slate-400">{os.id}</span><Plate code={os.plate} className="scale-[0.75]" /></div>
                  <div className="text-[11px] font-bold text-slate-900">{os.vehicle}</div>
                  <div className="text-[10px] font-extrabold">{fmtBRL(os.value)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      {/* floating: plate search */}
      <motion.div initial={{ opacity: 0, y: 30, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 1.5, duration: 0.7 }} className="absolute -top-6 -left-2 hidden animate-float md:block lg:-left-14">
        <div className="w-[240px] rounded-2xl border border-white/12 bg-[#0b0e13]/95 p-4 shadow-2xl backdrop-blur-xl">
          <div className="flex items-center gap-2 text-[10px] font-bold tracking-widest text-[#c8f135] uppercase"><ScanLine className="h-3.5 w-3.5" /> Recepção ágil</div>
          <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-[#c8f135]/30 bg-white/[0.05] px-3 py-2.5">
            <Search className="h-4 w-4 text-[#c8f135]" />
            <FloatingPlateText />
            <span className="h-4 w-[2px] animate-pulse bg-[#c8f135]" />
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-emerald-300"><Check className="h-3.5 w-3.5" /> Veículo + cliente preenchidos</div>
        </div>
      </motion.div>

      {/* floating: whatsapp */}
      <motion.div initial={{ opacity: 0, y: 30, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 1.7, duration: 0.7 }} className="absolute top-1/3 -right-2 hidden animate-float-slow md:block lg:-right-12">
        <div className="w-[248px] rounded-2xl border border-white/12 bg-[#0b0e13]/95 p-4 shadow-2xl backdrop-blur-xl">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-[#25d366]"><MessageCircle className="h-4 w-4 text-white" /></div>
            <div><div className="text-[12px] font-bold text-white">Orçamento aprovado</div><div className="text-[10.5px] text-white/50">via WhatsApp · agora</div></div>
            <Check className="ml-auto h-4 w-4 text-[#25d366]" />
          </div>
          <div className="mt-3 rounded-xl bg-white/[0.06] p-2.5 text-[11px] text-white/70">“Pode executar o serviço! 👍”</div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><motion.div initial={{ width: "0%" }} animate={{ width: "100%" }} transition={{ delay: 2, duration: 1.2 }} className="h-full rounded-full bg-[#25d366]" /></div>
        </div>
      </motion.div>

      {/* floating: NPS */}
      <motion.div initial={{ opacity: 0, y: 30, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 1.9, duration: 0.7 }} className="absolute -bottom-8 left-6 hidden animate-float md:block lg:left-10">
        <div className="flex items-center gap-3 rounded-2xl border border-white/12 bg-[#0b0e13]/95 px-4 py-3 shadow-2xl backdrop-blur-xl">
          <div className="flex gap-0.5">{[1, 2, 3, 4, 5].map((s) => (<Star key={s} className="h-4 w-4 fill-[#c8f135] text-[#c8f135]" />))}</div>
          <div className="text-[11.5px]"><span className="font-bold text-white">NPS 78</span> <span className="text-white/50">· zona de excelência</span></div>
        </div>
      </motion.div>
    </div>
  );
}

function FloatingPlateText() {
  const text = useTypewriter(["BRA2E19", "PLM8C05", "FZK7H83", "TYU2G56"]);
  return <span className="font-mono text-[13px] font-bold tracking-[0.12em] text-white">{text || " "}</span>;
}

/* ================= HERO ================= */
export function Hero({ onCta, onDemo }: { onCta: () => void; onDemo: () => void }) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end start"] });
  const bgY = useTransform(scrollYProgress, [0, 1], ["0%", "22%"]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  return (
    <div ref={sectionRef} id="topo" className="noise relative overflow-hidden pt-[110px] pb-16 sm:pt-[140px] sm:pb-24">
      {/* bg layers */}
      <motion.div style={{ y: bgY }} className="absolute inset-0 -z-10">
        <div className="grid-bg absolute inset-0 [mask-image:radial-gradient(ellipse_75%_60%_at_50%_0%,black_40%,transparent_100%)]" />
        <div className="absolute top-[-220px] left-1/2 h-[560px] w-[900px] -translate-x-1/2 rounded-full bg-[#c8f135]/[0.13] blur-[130px]" />
        <div className="absolute top-[30%] -left-40 h-[420px] w-[420px] rounded-full bg-violet-600/[0.14] blur-[120px]" />
        <div className="absolute top-[20%] -right-40 h-[420px] w-[420px] rounded-full bg-emerald-500/[0.1] blur-[120px]" />
      </motion.div>

      <motion.div style={{ opacity: fade }} className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="mx-auto max-w-[920px] text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <a href="#demo" className="group inline-flex items-center gap-1.5 sm:gap-2 rounded-full border border-[#c8f135]/25 bg-[#c8f135]/[0.07] py-1.5 pr-3.5 pl-1.5 text-[11.5px] sm:text-[12.5px] font-medium text-white/80 backdrop-blur transition hover:border-[#c8f135]/50">
              <span className="rounded-full bg-[#c8f135] px-2 sm:px-2.5 py-0.5 text-[10.5px] sm:text-[11px] font-extrabold text-black">NOVO</span>
              <span className="truncate">Painel TV de pátio + Cronômetro de box</span>
              <ChevronRight className="h-3.5 w-3.5 text-[#c8f135] transition-transform group-hover:translate-x-0.5 shrink-0" />
            </a>
          </motion.div>

          <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.1 }} className="font-display mt-6 text-[31px] xs:text-[35px] sm:text-[60px] lg:text-[76px] leading-[1.08] sm:leading-[1.02] font-extrabold tracking-[-0.03em] text-white">
            Sua oficina <span className="relative inline-block text-[#c8f135]">10x mais rápida<motion.svg viewBox="0 0 320 14" className="absolute -bottom-1 left-0 w-full sm:-bottom-2" initial={{ pathLength: 0 }}><motion.path d="M4 10 C 80 3, 240 3, 316 8" stroke="#c8f135" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.45" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.9, duration: 0.9 }} /></motion.svg></span>
            <span className="block mt-1 sm:mt-0">do balcão ao <span className="whitespace-nowrap">pós-venda.</span></span>
          </motion.h1>

          <motion.p initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.25 }} className="mx-auto mt-5 max-w-[640px] text-[14.5px] sm:text-[17px] leading-relaxed text-white/60">
            Substitua planilhas e sistemas travados por uma operação visual e ágil: busca por placa em segundos, Kanban de pátio com cronômetro de box, orçamento aprovado no WhatsApp e cliente acompanhando tudo — <span className="font-semibold text-white">sem app, sem login.</span>
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.38 }} className="mt-8 flex flex-col items-stretch sm:items-center justify-center gap-3 sm:flex-row w-full max-w-[440px] sm:max-w-none mx-auto">
            <LimeButton onClick={onCta} className="w-full sm:w-auto text-[14.5px] py-3.5">Começar 30 dias grátis <ArrowRight className="h-4.5 w-4.5" /></LimeButton>
            <GhostButton onClick={onDemo} className="w-full sm:w-auto text-[14px] py-3.5"><span className="grid h-6 w-6 place-items-center rounded-full bg-[#c8f135] shrink-0"><Play className="h-3 w-3 fill-black text-black" /></span> Ver demonstração real</GhostButton>
          </motion.div>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12px] sm:text-[12.5px] text-white/45">
            <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-[#c8f135]" /> 30 dias grátis sem cartão</span>
            <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-[#c8f135]" /> R$ 79,90/mês tudo incluso</span>
            <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-[#c8f135]" /> Cancele quando quiser sem burocracia</span>
          </motion.div>
        </div>

        <div className="mt-12 sm:mt-16">
          <HeroDashboard />
        </div>

        {/* KPI strip */}
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.7 }} className="mx-auto mt-14 grid max-w-[980px] grid-cols-2 gap-3 sm:mt-20 lg:grid-cols-4">
          {[
            { v: 10, s: "x", label: "mais agilidade na recepção", d: 0 },
            { v: 32, s: "%", label: "de aumento no ticket médio", d: 0 },
            { v: 98, s: "%", label: "de orçamentos aprovados no WhatsApp", d: 0 },
            { v: 4.9, s: "/5", label: "satisfação média das oficinas", d: 1 },
          ].map((k) => (
            <div key={k.label} className="glass-dark rounded-2xl p-4 text-center sm:p-5">
              <div className="font-display text-[28px] font-extrabold text-white sm:text-[34px]"><Counter to={k.v} suffix={k.s} decimals={k.d} /><span className="text-[#c8f135]">.</span></div>
              <div className="mt-1 text-[12px] leading-snug text-white/50 sm:text-[13px]">{k.label}</div>
            </div>
          ))}
        </motion.div>
      </motion.div>
    </div>
  );
}

/* ================= LOGO MARQUEE ================= */
export function LogoMarquee() {
  const items = ["OFICINA NOGUEIRA", "TELES AUTO SERVICE", "DUARTE CENTRO AUTOMOTIVO", "BOX 7 PERFORMANCE", "AUTO PRIMO", "GARAGEM 44", "V8 MOTORS", "PIT STOP ZN"];
  const row = [...items, ...items];
  return (
    <div className="relative border-y border-white/[0.07] bg-[#08090d] py-6">
      <div className="mb-4 text-center text-[11px] font-semibold tracking-[0.22em] text-white/35 uppercase">Oficinas que aceleraram com o Drivem</div>
      <div className="relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
        <div className="flex w-max animate-marquee gap-12 pr-12">
          {row.map((n, i) => (
            <div key={i} className="flex items-center gap-3 whitespace-nowrap">
              <Wrench className="h-4 w-4 text-[#c8f135]/50" />
              <span className="font-display text-[15px] font-bold tracking-wide text-white/40">{n}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ================= PAIN VS SOLUTION ================= */
export function PainSolution() {
  return (
    <section className="relative mx-auto max-w-[1200px] px-4 py-20 sm:px-6 sm:py-28">
      <Reveal className="mx-auto max-w-[720px] text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-4 py-1.5 text-[12px] font-semibold tracking-[0.14em] text-white/60 uppercase"><Zap className="h-3.5 w-3.5 text-[#c8f135]" /> Por que trocar</div>
        <h2 className="font-display mt-5 text-[30px] leading-tight font-extrabold tracking-tight text-white sm:text-[46px]">
          Excel trava. Papel some. <br className="hidden sm:block" /> <span className="text-white/40">O Drivem acelera.</span>
        </h2>
      </Reveal>
      <div className="mt-10 grid gap-4 sm:mt-14 lg:grid-cols-2">
        <Reveal>
          <div className="relative h-full overflow-hidden rounded-[26px] border border-white/[0.08] bg-[#0b0e13] p-7 sm:p-9">
            <div className="absolute top-0 right-0 h-40 w-40 rounded-full bg-rose-500/10 blur-3xl" />
            <div className="inline-flex rounded-full border border-rose-400/25 bg-rose-500/10 px-3.5 py-1.5 text-[12px] font-bold text-rose-300">❌ OPERAÇÃO NO ESCURO</div>
            <h3 className="font-display mt-4 text-[22px] font-bold text-white/85 sm:text-2xl">O dia a dia sem o Drivem</h3>
            <ul className="mt-6 space-y-4">
              {[
                "Recepção de 15 min por carro redigitando dados no Excel",
                "Orçamento em PDF frio que o cliente ignora por dias",
                "“Cadê meu carro?” — ligações o dia inteiro interrompendo o box",
                "Peça dada baixa errada, estoque negativo e prejuízo oculto",
                "Zero pós-venda: cliente some e nunca indica ninguém",
              ].map((t) => (
                <li key={t} className="flex gap-3 text-[14.5px] leading-relaxed text-white/50">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-rose-500/15 text-[11px] text-rose-300">✕</span>{t}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
        <Reveal delay={0.12}>
          <div className="relative h-full overflow-hidden rounded-[26px] border border-[#c8f135]/30 bg-gradient-to-b from-[#c8f135]/[0.1] to-[#0b0e13] p-7 sm:p-9">
            <div className="absolute -top-20 -right-20 h-64 w-64 rounded-full bg-[#c8f135]/20 blur-3xl" />
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#c8f135] px-3.5 py-1.5 text-[12px] font-extrabold text-black">✓ OPERAÇÃO DRIVEM</div>
            <h3 className="font-display mt-4 text-[22px] font-bold text-white sm:text-2xl">O mesmo dia, 10x mais rápido</h3>
            <ul className="mt-6 space-y-4">
              {[
                "Placa digitada → cliente + veículo preenchidos em 3 segundos",
                "Proposta timbrada aprovada no WhatsApp com 1 clique",
                "Cliente rastreia o carro sozinho — box trabalha em paz",
                "Cronômetro no box com apontamento real de horas e eficiência",
                "NPS + garantia + lembrete de revisão preventiva gerando recompra",
              ].map((t) => (
                <li key={t} className="flex gap-3 text-[14.5px] leading-relaxed font-medium text-white/90">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#c8f135] text-[11px] font-bold text-black">✓</span>{t}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ================= WORKFLOW ================= */
export function Workflow() {
  const steps = [
    { icon: ScanLine, title: "Recepção & Vistoria", desc: "Placa → dados automáticos + checklist com fotos e avarias.", time: "0:40" },
    { icon: FileText, title: "Orçamento comercial", desc: "Peças + serviços com rigor em centavos inteiros.", time: "2:00" },
    { icon: MessageCircle, title: "Aprovação WhatsApp", desc: "Link timbrado, cliente aprova com 1 clique.", time: "1 clique" },
    { icon: Wrench, title: "Execução & Box", desc: "Cronômetro no box + Painel TV sincronizado.", time: "tempo real" },
    { icon: Fuel, title: "Recibo & Pós-Venda", desc: "Recibo A4 ou térmico, assinatura touch e NPS.", time: "0:30" },
  ];
  return (
    <section id="fluxo" className="relative scroll-mt-16 overflow-hidden border-y border-white/[0.07] bg-[#08090d] py-20 sm:py-28">
      <div className="grid-bg absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_50%,black,transparent)]" />
      <div className="relative mx-auto max-w-[1200px] px-4 sm:px-6">
        <Reveal className="mx-auto max-w-[700px] text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#c8f135]/25 bg-[#c8f135]/[0.07] px-4 py-1.5 text-[12px] font-semibold tracking-[0.14em] text-[#c8f135] uppercase">Do portão ao pós-venda</div>
          <h2 className="font-display mt-5 text-[24px] sm:text-[46px] leading-tight font-extrabold tracking-tight text-white">Um fluxo contínuo. Zero atrito.</h2>
          <p className="mt-4 text-white/55">Da entrada do carro à avaliação final, cada etapa alimenta a próxima automaticamente.</p>
        </Reveal>
        <div className="relative mt-12 sm:mt-16">
          <div className="absolute top-[34px] right-[8%] left-[8%] hidden h-[2px] lg:block">
            <div className="h-full w-full rounded-full bg-white/10" />
            <motion.div initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 1.8, ease: "easeOut" }} className="absolute inset-0 origin-left rounded-full bg-gradient-to-r from-[#9dc41a] via-[#c8f135] to-[#dcff5c]" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {steps.map((s, i) => (
              <Reveal key={s.title} delay={i * 0.1}>
                <div className="group relative h-full rounded-[22px] border border-white/[0.08] bg-[#0b0e13] p-6 transition-colors hover:border-[#c8f135]/40">
                  <div className="relative z-10 grid h-[44px] w-[44px] place-items-center rounded-2xl bg-[#c8f135] shadow-[0_0_24px_rgba(200,241,53,0.35)] transition-transform group-hover:scale-110 group-hover:-rotate-6">
                    <s.icon className="h-5 w-5 text-black" />
                  </div>
                  <div className="mt-4 font-display text-[16px] font-bold text-white">{s.title}</div>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-white/50">{s.desc}</p>
                  <div className="mt-3 inline-flex rounded-full border border-[#c8f135]/25 bg-[#c8f135]/[0.08] px-2.5 py-1 font-mono text-[11px] font-bold text-[#c8f135]">{s.time}</div>
                  <div className="absolute top-5 right-5 font-display text-[13px] font-bold text-white/20">0{i + 1}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
