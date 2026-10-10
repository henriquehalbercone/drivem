"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { Search, Check, Fuel, TriangleAlert, MessageCircle, Send, Lock, ChevronRight, ChevronLeft, Star, PenLine, Tv, X, Plus, Minus, Bell, Clock, Wrench, ShieldCheck, Sparkles, Printer, Eraser, TrendingUp, Package, BadgeCheck } from "lucide-react";
import { cn } from "./cn";
import { Reveal, SectionTag, Plate, Avatar } from "./ui";
import { vehicles, initialOS, statusMeta, fmtBRL, stockItems, quoteCatalog, type OS, type OSStatus } from "./data";

/* ============================================================
   PRODUCT DEMO — light section, real interactive product tour
============================================================ */
type DemoTab = "recepcao" | "patio" | "orcamento" | "cliente" | "financeiro";

const tabs: { id: DemoTab; label: string; desc: string; icon: any }[] = [
  { id: "recepcao", label: "Recepção ágil", desc: "Busca por placa", icon: Search },
  { id: "patio", label: "Pátio Kanban", desc: "Tempo real + TV", icon: Wrench },
  { id: "orcamento", label: "Orçamento", desc: "Aprovação WhatsApp", icon: Send },
  { id: "cliente", label: "Portal cliente", desc: "Sem login", icon: BadgeCheck },
  { id: "financeiro", label: "Financeiro", desc: "Estoque seguro", icon: TrendingUp },
];

export function ProductDemo({ toast }: { toast: (msg: string) => void }) {
  const [tab, setTab] = useState<DemoTab>("recepcao");
  return (
    <section id="demo" className="relative scroll-mt-16 overflow-hidden bg-[#f2f3f6] py-20 text-slate-900 sm:py-28">
      <div className="grid-bg-light absolute inset-0 [mask-image:radial-gradient(ellipse_80%_55%_at_50%_0%,black,transparent)]" />
      <div className="relative mx-auto max-w-[1200px] px-4 sm:px-6">
        <Reveal className="mx-auto max-w-[760px] text-center">
          <SectionTag light>Demonstração interativa</SectionTag>
          <h2 className="font-display mt-4 sm:mt-5 text-[24px] xs:text-[28px] sm:text-[48px] leading-[1.12] sm:leading-[1.08] font-extrabold tracking-tight text-slate-900">
            Não é slide. É o produto <span className="relative inline-block">funcionando<svg viewBox="0 0 220 12" className="absolute -bottom-1 left-0 w-full"><path d="M3 9 C 70 3, 150 3, 217 7" stroke="#9dc41a" strokeWidth="5" strokeLinecap="round" fill="none" /></svg></span> aqui.
          </h2>
          <p className="mt-3 sm:mt-4 text-[14px] text-slate-500 sm:text-[16.5px]">Clique, digite, arraste. Cada aba abaixo é uma simulação fiel do Mecora — do jeito que sua equipe vai usar todos os dias.</p>
        </Reveal>

        {/* tab bar */}
        <Reveal delay={0.1} className="mt-7 sm:mt-9">
          <div className="no-scrollbar flex gap-1.5 sm:gap-2 overflow-x-auto rounded-[20px] border border-slate-200 bg-white/80 p-1.5 sm:p-2 backdrop-blur-xl sm:justify-center">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  "flex shrink-0 cursor-pointer items-center gap-2 sm:gap-2.5 rounded-xl sm:rounded-2xl px-3 py-2 sm:px-4 sm:py-3 text-left transition-all sm:min-w-0 sm:flex-1",
                  tab === t.id ? "bg-[#0e1218] text-white shadow-md" : "text-slate-500 hover:bg-slate-100"
                )}
              >
                <span className={cn("grid h-7 w-7 sm:h-9 sm:w-9 shrink-0 place-items-center rounded-lg sm:rounded-xl", tab === t.id ? "bg-[#c8f135] text-black" : "bg-slate-100 text-slate-500")}>
                  <t.icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </span>
                <span className="leading-tight">
                  <span className="block text-[12.5px] sm:text-[13.5px] font-bold whitespace-nowrap">{t.label}</span>
                  <span className={cn("hidden xs:block text-[10.5px] sm:text-[11px]", tab === t.id ? "text-white/55" : "text-slate-400")}>{t.desc}</span>
                </span>
              </button>
            ))}
          </div>
        </Reveal>

        <div className="mt-6 w-full min-w-0 max-w-full overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-[0_30px_80px_-30px_rgba(14,18,24,0.25)]">
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }} transition={{ duration: 0.35, ease: "easeOut" }} className="w-full min-w-0 max-w-full">
              {tab === "recepcao" && <RecepcaoDemo toast={toast} />}
              {tab === "patio" && <PatioDemo toast={toast} />}
              {tab === "orcamento" && <OrcamentoDemo toast={toast} />}
              {tab === "cliente" && <ClienteDemo toast={toast} />}
              {tab === "financeiro" && <FinanceiroDemo toast={toast} />}
            </motion.div>
          </AnimatePresence>
        </div>

        <Reveal className="mt-6 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-[13px] font-medium text-slate-500">
          <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-emerald-500" /> Cálculos em centavos inteiros — zero erro de arredondamento</span>
          <span className="flex items-center gap-1.5"><Lock className="h-4 w-4 text-slate-400" /> Proposta congelada após envio — sem alteração acidental</span>
          <span className="flex items-center gap-1.5"><Sparkles className="h-4 w-4 text-[#9dc41a]" /> Padrão Mercosul + placa cinza antiga</span>
        </Reveal>
      </div>
    </section>
  );
}

/* ================= 1. RECEPÇÃO ================= */
function RecepcaoDemo({ toast }: { toast: (m: string) => void }) {
  const [plate, setPlate] = useState("BRA2E19");
  const [found, setFound] = useState(true);
  const [searching, setSearching] = useState(false);
  const [fuel, setFuel] = useState(62);
  const [checks, setChecks] = useState({ estepe: true, macaco: true, triangulo: false, documento: true });
  const [avarias, setAvarias] = useState<string[]>(["Risco porta direita"]);
  const vehicle = vehicles[plate.toUpperCase()] ?? null;

  const doSearch = () => {
    setSearching(true);
    setFound(false);
    setTimeout(() => {
      setSearching(false);
      setFound(true);
      if (vehicles[plate.toUpperCase()]) toast("Veículo localizado — dados preenchidos");
    }, 750);
  };

  const toggleAvaria = (a: string) => setAvarias((p) => (p.includes(a) ? p.filter((x) => x !== a) : [...p, a]));

  return (
    <div className="grid w-full min-w-0 max-w-full lg:grid-cols-[380px_1fr]">
      {/* left copy */}
      <div className="w-full min-w-0 border-b border-slate-100 bg-slate-50/60 p-4 sm:p-6 lg:p-8 lg:border-r lg:border-b-0">
        <div className="text-[12px] font-bold tracking-[0.16em] text-[#7a9a12] uppercase">01 · Recepção</div>
        <h3 className="font-display mt-2 text-[20px] leading-tight font-extrabold sm:text-[28px]">Digite a placa. O resto é automático.</h3>
        <p className="mt-3 text-[14px] leading-relaxed text-slate-500">Busca instantânea Mercosul ou cinza antiga. Cliente, veículo, histórico e checklist de pátio em uma tela — e a ficha A4 sai pronta para a prancheta.</p>
        <ul className="mt-5 space-y-2.5">
          {["Preenchimento automático de cliente + veículo", "Checklist de entrada: combustível, estepe, avarias", "Ficha de prancheta / termo de garantia em A4"].map((t) => (
            <li key={t} className="flex items-start gap-2 text-[13.5px] font-medium text-slate-700"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#0e1218] text-[10px] text-[#c8f135]">✓</span>{t}</li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap gap-2">
          {Object.keys(vehicles).slice(0, 4).map((p) => (
            <button key={p} onClick={() => { setPlate(p); setFound(false); setTimeout(() => setFound(true), 350); }} className={cn("cursor-pointer rounded-full border px-3 py-1.5 font-mono text-[12px] font-bold transition", plate === p ? "border-[#0e1218] bg-[#0e1218] text-[#c8f135]" : "border-slate-200 bg-white text-slate-600 hover:border-slate-400")}>{p}</button>
          ))}
        </div>
      </div>
      {/* right interactive */}
      <div className="w-full min-w-0 p-4 sm:p-8">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={plate}
              onChange={(e) => setPlate(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 7))}
              onKeyDown={(e) => e.key === "Enter" && doSearch()}
              placeholder="Digite a placa… ex: BRA2E19"
              className="w-full rounded-2xl border-2 border-slate-200 bg-white py-3.5 pr-4 pl-11 font-mono text-[16px] font-bold tracking-[0.14em] text-slate-900 uppercase outline-none placeholder:font-sans placeholder:text-[13px] placeholder:font-normal placeholder:tracking-normal placeholder:normal-case focus:border-[#0e1218]"
            />
          </div>
          <button onClick={doSearch} className="w-full sm:w-auto cursor-pointer rounded-2xl bg-[#0e1218] px-7 py-3.5 font-display text-[14px] font-bold text-[#c8f135] transition hover:shadow-lg">
            {searching ? "Buscando…" : "Buscar veículo"}
          </button>
        </div>

        <div className="relative mt-4 min-h-[380px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
          {searching && (
            <div className="absolute inset-0 z-10 grid place-items-center bg-white/70 backdrop-blur-sm">
              <div className="text-center">
                <div className="mx-auto h-10 w-10 animate-spin rounded-full border-[3px] border-slate-200 border-t-[#0e1218]" />
                <div className="mt-3 text-[13px] font-semibold text-slate-500">Consultando base de veículos…</div>
              </div>
            </div>
          )}
          {/* scan line */}
          {found && vehicle && <div className="pointer-events-none absolute right-4 left-4 z-10 h-[2px] animate-scan rounded-full bg-[#9dc41a] shadow-[0_0_18px_rgba(157,196,26,0.8)]" />}
          <AnimatePresence mode="wait">
            {found && vehicle ? (
              <motion.div key={vehicle.plate} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="grid gap-4 p-4 sm:p-5 lg:grid-cols-2">
                {/* vehicle card */}
                <div className="pop-in rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-bold tracking-widest text-slate-400 uppercase">Veículo localizado</div>
                      <div className="font-display mt-1 text-[17px] font-extrabold text-slate-900">{vehicle.model}</div>
                      <div className="text-[12.5px] text-slate-500">{vehicle.year} · {vehicle.color} · {vehicle.km}</div>
                    </div>
                    <Plate code={vehicle.plate} />
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2 text-[12px]">
                    <div className="rounded-xl bg-slate-50 p-2.5"><div className="font-bold text-slate-400 uppercase text-[10px]">Cliente</div><div className="font-bold text-slate-800">{vehicle.owner}</div></div>
                    <div className="rounded-xl bg-slate-50 p-2.5"><div className="font-bold text-slate-400 uppercase text-[10px]">Telefone</div><div className="font-bold text-slate-800">{vehicle.phone}</div></div>
                  </div>
                  <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-[12.5px] font-semibold text-emerald-700"><Check className="h-4 w-4" /> 6 atendimentos anteriores · LTV R$ 4.240</div>
                </div>
                {/* checklist */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div className="text-[13px] font-extrabold text-slate-900">Checklist de entrada</div>
                    <div className="flex items-center gap-1.5 text-[12px] font-bold text-slate-600"><Fuel className="h-4 w-4" />{fuel}%</div>
                  </div>
                  <input type="range" min={0} max={100} value={fuel} onChange={(e) => setFuel(+e.target.value)} className="lime-range mt-2 w-full" style={{ ["--fill" as any]: `${fuel}%` }} />
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {([["estepe", "Estepe"], ["macaco", "Macaco"], ["triangulo", "Triângulo"], ["documento", "Documento"]] as const).map(([k, label]) => (
                      <button key={k} onClick={() => setChecks((c) => ({ ...c, [k]: !c[k] }))} className={cn("flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2.5 text-[12.5px] font-bold transition", checks[k] ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-white text-slate-400")}>
                        {label}
                        <span className={cn("grid h-5 w-5 place-items-center rounded-full text-[10px]", checks[k] ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-400")}>✓</span>
                      </button>
                    ))}
                  </div>
                  <div className="mt-3">
                    <div className="mb-1.5 text-[11px] font-bold tracking-wider text-slate-400 uppercase">Avarias pré-existentes</div>
                    <div className="flex flex-wrap gap-1.5">
                      {["Risco porta direita", "Amassado para-choque", "Retrovisor trincado", "Farol queimado"].map((a) => (
                        <button key={a} onClick={() => toggleAvaria(a)} className={cn("cursor-pointer rounded-full border px-2.5 py-1.5 text-[11.5px] font-semibold transition", avarias.includes(a) ? "border-amber-300 bg-amber-50 text-amber-700" : "border-slate-200 text-slate-400 hover:border-slate-300")}>{avarias.includes(a) ? "● " : "○ "}{a}</button>
                      ))}
                    </div>
                  </div>
                  <button onClick={() => toast("Ficha A4 gerada — pronta para impressão")} className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#c8f135] py-3 text-[13.5px] font-extrabold text-black transition hover:brightness-95"><Printer className="h-4 w-4" /> Gerar ficha de prancheta (A4)</button>
                </div>
              </motion.div>
            ) : found && !vehicle ? (
              <motion.div key="nf" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid min-h-[380px] place-items-center p-8 text-center">
                <div>
                  <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-amber-100"><TriangleAlert className="h-6 w-6 text-amber-600" /></div>
                  <div className="font-display mt-4 text-lg font-extrabold">Placa não encontrada</div>
                  <p className="mt-1 text-[13.5px] text-slate-500">Nenhum veículo com <b className="font-mono">{plate || "—"}</b>. Cadastre em 20 segundos.</p>
                  <button onClick={() => toast("Novo cadastro iniciado")} className="mt-4 cursor-pointer rounded-xl bg-[#0e1218] px-6 py-2.5 text-[13px] font-bold text-[#c8f135]">Cadastrar veículo + cliente</button>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

/* ================= 2. PÁTIO KANBAN ================= */
const flow: OSStatus[] = ["aguardando", "diagnostico", "peca", "execucao", "pronto"];
function PatioDemo({ toast }: { toast: (m: string) => void }) {
  const [orders, setOrders] = useState<OS[]>(initialOS);
  const [q, setQ] = useState("");
  const [tv, setTv] = useState(false);
  const [mobileStatus, setMobileStatus] = useState<OSStatus>("aguardando");
  const move = (id: string, dir: 1 | -1) => {
    setOrders((prev) => prev.map((o) => {
      if (o.id !== id) return o;
      const i = flow.indexOf(o.status);
      const ni = Math.min(flow.length - 1, Math.max(0, i + dir));
      if (ni !== i) setTimeout(() => toast(`${o.id} → ${statusMeta[flow[ni]].label}`), 50);
      return { ...o, status: flow[ni] };
    }));
  };
  const filtered = useMemo(() => orders.filter((o) => (o.plate + o.client + o.vehicle + o.id).toLowerCase().includes(q.toLowerCase())), [orders, q]);
  const total = orders.reduce((a, o) => a + o.value, 0);
  return (
    <div className="grid w-full min-w-0 max-w-full lg:grid-cols-[340px_1fr]">
      <div className="w-full min-w-0 border-b border-slate-100 bg-slate-50/60 p-4 sm:p-6 lg:p-8 lg:border-r lg:border-b-0">
        <div className="text-[12px] font-bold tracking-[0.16em] text-[#7a9a12] uppercase">02 · Pátio visual</div>
        <h3 className="font-display mt-2 text-[20px] xs:text-[24px] sm:text-[28px] leading-tight font-extrabold text-slate-900">Todo o galpão num olhar.</h3>
        <p className="mt-3 text-[14px] leading-relaxed text-slate-500">Kanban em tempo real: aguardando, diagnóstico, peças, execução e pronto. Avance os cartões e veja o <b>Modo TV</b> do galpão.</p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-[#0e1218] p-3 sm:p-4 text-center">
            <div className="font-display text-[22px] sm:text-[24px] font-extrabold text-[#c8f135]">{orders.length}</div>
            <div className="text-[11px] font-semibold text-white/60">ordens ativas</div>
          </div>
          <div className="rounded-2xl bg-white p-3 sm:p-4 text-center ring-1 ring-slate-200 min-w-0">
            <div className="font-display text-[15px] sm:text-[18px] font-extrabold truncate">{fmtBRL(total)}</div>
            <div className="text-[11px] font-semibold text-slate-400">em produção</div>
          </div>
        </div>
        <button onClick={() => setTv(true)} className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#0e1218] py-3.5 font-display text-[14px] font-bold text-white transition hover:shadow-xl"><Tv className="h-4 w-4 text-[#c8f135]" /> Abrir Painel TV do galpão</button>
        <div className="mt-2 text-center text-[11.5px] text-slate-400">/tv · kiosk fullscreen · sync a cada 30s</div>
      </div>
      <div className="w-full min-w-0 p-4 sm:p-6">
        <div className="relative w-full min-w-0">
          <Search className="absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filtrar por placa, cliente, modelo…" className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pr-4 pl-11 text-[13.5px] outline-none focus:border-slate-400" />
        </div>

        {/* Mobile Kanban: status pill selector + full-width column view */}
        <div className="sm:hidden mt-4 w-full min-w-0 max-w-full">
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-2 w-full max-w-full">
            {flow.map((st) => {
              const count = filtered.filter((o) => o.status === st).length;
              const active = mobileStatus === st;
              return (
                <button
                  key={st}
                  onClick={() => setMobileStatus(st)}
                  className={cn(
                    "flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-[12px] font-bold transition",
                    active
                      ? "bg-[#0e1218] text-white shadow-sm"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                >
                  <span className={cn("h-2 w-2 rounded-full", statusMeta[st].dot)} />
                  <span>{statusMeta[st].label}</span>
                  <span className={cn(
                    "rounded-full px-1.5 py-0.2 text-[10.5px] font-extrabold",
                    active ? "bg-white/20 text-[#c8f135]" : "bg-white text-slate-500"
                  )}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {(() => {
            const cards = filtered.filter((o) => o.status === mobileStatus);
            const colTotal = cards.reduce((a, o) => a + o.value, 0);
            return (
              <div className="mt-2 rounded-2xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between px-1 pb-2 border-b border-slate-200/60 mb-3">
                  <div className="flex items-center gap-2">
                    <span className={cn("h-2.5 w-2.5 rounded-full", statusMeta[mobileStatus].dot)} />
                    <span className="text-[13px] font-extrabold text-slate-900">{statusMeta[mobileStatus].label}</span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-slate-500 ring-1 ring-slate-200">
                      {cards.length} {cards.length === 1 ? "ordem" : "ordens"}
                    </span>
                  </div>
                  <div className="text-[12px] font-extrabold text-slate-700">{fmtBRL(colTotal)}</div>
                </div>
                <div className="space-y-2.5">
                  <AnimatePresence mode="popLayout">
                    {cards.map((o) => (
                      <motion.div
                        key={o.id}
                        layout
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className="rounded-xl border border-slate-100 bg-white p-3.5 shadow-sm"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-extrabold text-slate-500">{o.id}</span>
                          <Plate code={o.plate} className="scale-[0.78]" />
                        </div>
                        <div className="mt-1.5 text-[14px] font-extrabold text-slate-900">{o.vehicle}</div>
                        <div className="truncate text-[12px] text-slate-500">{o.client}</div>
                        <div className="mt-1 text-[12px] leading-snug text-slate-500">{o.service}</div>
                        <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2.5">
                          <Avatar initials={o.initials} size="sm" index={o.id.charCodeAt(4)} />
                          <span className="text-[13px] font-extrabold text-slate-900">{fmtBRL(o.value)}</span>
                        </div>
                        <div className="mt-2.5 flex gap-2">
                          <button
                            onClick={() => move(o.id, -1)}
                            disabled={mobileStatus === "aguardando"}
                            className="flex h-9 items-center justify-center gap-1 rounded-xl border border-slate-200 px-3 text-[12px] font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-30"
                          >
                            <ChevronLeft className="h-4 w-4" /> Voltar
                          </button>
                          <button
                            onClick={() => move(o.id, 1)}
                            disabled={mobileStatus === "pronto"}
                            className="flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#0e1218] text-[12px] font-bold text-white transition hover:bg-black disabled:opacity-30"
                          >
                            {mobileStatus === "execucao" ? "Marcar pronto" : "Avançar etapa"}
                            <ChevronRight className="h-3.5 w-3.5 text-[#c8f135]" />
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  {cards.length === 0 && (
                    <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-[12px] text-slate-400">
                      Nenhuma ordem nesta etapa
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </div>

        {/* Desktop Kanban: multi-column horizontal board */}
        <div className="no-scrollbar mt-4 hidden sm:flex gap-3 overflow-x-auto pb-2">
          {flow.map((st) => {
            const cards = filtered.filter((o) => o.status === st);
            const colTotal = cards.reduce((a, o) => a + o.value, 0);
            return (
              <div key={st} className="w-[228px] shrink-0 rounded-2xl border border-slate-200 bg-slate-50 p-2.5">
                <div className="flex items-center gap-2 px-1.5 py-1">
                  <span className={cn("h-2 w-2 rounded-full", statusMeta[st].dot)} />
                  <span className="text-[12.5px] font-extrabold">{statusMeta[st].label}</span>
                  <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-slate-500 ring-1 ring-slate-200">{cards.length}</span>
                </div>
                <div className="px-1.5 pb-1 text-[11px] font-bold text-slate-400">{fmtBRL(colTotal)}</div>
                <div className="space-y-2">
                  <AnimatePresence>
                    {cards.map((o) => (
                      <motion.div key={o.id} layout initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="rounded-xl border border-slate-100 bg-white p-3 shadow-sm">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10.5px] font-extrabold text-slate-400">{o.id}</span>
                          <Plate code={o.plate} className="scale-[0.72]" />
                        </div>
                        <div className="mt-1 text-[13px] font-extrabold text-slate-900">{o.vehicle}</div>
                        <div className="truncate text-[11.5px] text-slate-500">{o.client}</div>
                        <div className="mt-1 line-clamp-2 text-[11.5px] leading-snug text-slate-500">{o.service}</div>
                        <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2">
                          <Avatar initials={o.initials} size="sm" index={o.id.charCodeAt(4)} />
                          <span className="text-[12px] font-extrabold">{fmtBRL(o.value)}</span>
                        </div>
                        <div className="mt-2 flex gap-1.5">
                          <button onClick={() => move(o.id, -1)} disabled={st === "aguardando"} className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button>
                          <button onClick={() => move(o.id, 1)} disabled={st === "pronto"} className="flex h-8 flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#0e1218] text-[11.5px] font-bold text-white transition hover:bg-black disabled:opacity-30">
                            {st === "execucao" ? "Marcar pronto" : "Avançar"} <ChevronRight className="h-3.5 w-3.5 text-[#c8f135]" />
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  {cards.length === 0 && <div className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-[11.5px] text-slate-400">Nenhuma OS aqui</div>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <TVOverlay open={tv} onClose={() => setTv(false)} orders={orders} />
    </div>
  );
}

/* ---- TV kiosk overlay ---- */
export function TVOverlay({ open, onClose, orders }: { open: boolean; onClose: () => void; orders: OS[] }) {
  const [now, setNow] = useState(new Date());
  const [sync, setSync] = useState(30);
  useEffect(() => {
    if (!open) return;
    const t = setInterval(() => setNow(new Date()), 1000);
    const s = setInterval(() => setSync((v) => (v <= 1 ? 30 : v - 1)), 1000);
    document.body.style.overflow = "hidden";
    return () => { clearInterval(t); clearInterval(s); document.body.style.overflow = ""; };
  }, [open ]);
  if (!open) return null;
  const cols: { st: OSStatus; title: string }[] = [
    { st: "diagnostico", title: "EM DIAGNÓSTICO" },
    { st: "peca", title: "AGUARDANDO PEÇAS" },
    { st: "execucao", title: "EM EXECUÇÃO" },
    { st: "pronto", title: "PRONTO P/ RETIRADA" },
  ];
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 z-[180] flex flex-col bg-[#060709] p-4 sm:p-8">
      <div className="grid-bg absolute inset-0 opacity-50" />
      <div className="relative flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[#c8f135]"><div className="h-4 w-4 rounded-full border-[3.5px] border-black" /></div>
          <div><div className="font-display text-xl font-extrabold text-white">PÁTIO · OFICINA CENTRAL</div><div className="flex items-center gap-2 text-[12px] text-white/50"><span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-emerald-400" /> sincronizado · próxima sync em {sync}s</div></div>
        </div>
        <div className="ml-auto flex items-center gap-4">
          <div className="text-right"><div className="font-mono text-3xl font-bold text-white tabular-nums sm:text-4xl">{now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</div><div className="text-[12px] text-white/50 capitalize">{now.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</div></div>
          <button onClick={onClose} className="grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-white/20 text-white hover:bg-white/10"><X className="h-5 w-5" /></button>
        </div>
      </div>
      <div className="relative mt-6 grid flex-1 gap-3 overflow-auto sm:grid-cols-2 lg:grid-cols-4">
        {cols.map((c) => (
          <div key={c.st} className="rounded-3xl border border-white/10 bg-white/[0.04] p-4">
            <div className="flex items-center gap-2"><span className={cn("h-2.5 w-2.5 rounded-full", statusMeta[c.st].dot)} /><span className="font-display text-[13px] font-extrabold tracking-wider text-white">{c.title}</span><span className="ml-auto rounded-full bg-white/10 px-2 py-0.5 text-[12px] font-bold text-white">{orders.filter((o) => o.status === c.st).length}</span></div>
            <div className="mt-3 space-y-2.5">
              {orders.filter((o) => o.status === c.st).map((o) => (
                <div key={o.id} className="rounded-2xl bg-white/[0.06] p-3.5 ring-1 ring-white/10">
                  <div className="flex items-center justify-between"><span className="font-mono text-[12px] font-bold text-white/60">{o.id}</span><span className="rounded-md bg-[#c8f135] px-2 py-0.5 font-mono text-[11px] font-extrabold text-black">{o.plate}</span></div>
                  <div className="font-display mt-1.5 text-[16px] font-bold text-white">{o.vehicle}</div>
                  <div className="text-[12.5px] text-white/50">{o.client}</div>
                  <div className="mt-2 flex items-center justify-between text-[12px]"><span className="font-bold text-[#c8f135]">{o.box}</span><span className="flex items-center gap-1 text-white/50"><Clock className="h-3 w-3" /> prev. {o.date}</span></div>
                </div>
              ))}
              {orders.filter((o) => o.status === c.st).length === 0 && <div className="rounded-2xl border border-dashed border-white/15 py-8 text-center text-[13px] text-white/30">— vazio —</div>}
            </div>
          </div>
        ))}
      </div>
      <div className="relative mt-4 flex items-center justify-center gap-2 text-[12px] text-white/40"><Tv className="h-4 w-4" /> mecora.tv · modo kiosk · pressione ✕ para sair da demonstração</div>
    </motion.div>
  );
}

/* ================= 3. ORÇAMENTO ================= */
function OrcamentoDemo({ toast }: { toast: (m: string) => void }) {
  const [items, setItems] = useState(quoteCatalog);
  const [discount, setDiscount] = useState(0);
  const [dtype, setDtype] = useState<"R$" | "%">("%");
  const [sent, setSent] = useState(false);
  const [approved, setApproved] = useState(false);
  const [frozen, setFrozen] = useState(false);

  const subtotal = items.reduce((a, it) => a + Math.round(it.price * it.qty), 0);
  const discValue = dtype === "%" ? Math.round((subtotal * discount) / 100) : Math.round(discount * 100);
  const total = Math.max(0, subtotal - discValue);

  const setQty = (id: string, d: number) => {
    if (frozen) { toast("Proposta congelada — crie uma revisão"); return; }
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, qty: Math.max(0.5, +(it.qty + d).toFixed(1)) } : it)));
  };
  const send = () => { setSent(true); setFrozen(true); toast("Link enviado no WhatsApp do cliente"); };
  const approve = () => { setApproved(true); toast("Cliente aprovou com 1 clique"); };
  const newRevision = () => { setFrozen(false); setSent(false); setApproved(false); toast("Revisão R2 criada — edição liberada"); };

  return (
    <div className="grid w-full min-w-0 max-w-full lg:grid-cols-[1fr_360px]">
      <div className="w-full min-w-0 border-b border-slate-100 p-4 sm:p-8 lg:border-r lg:border-b-0">
        <div className="flex flex-wrap items-center gap-2">
          <div className="text-[12px] font-bold tracking-[0.16em] text-[#7a9a12] uppercase">03 · Orçamento comercial</div>
          {frozen && <span className="flex items-center gap-1 rounded-full bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-[#c8f135]"><Lock className="h-3 w-3" /> CONGELADA · R1 ENVIADA</span>}
          {approved && <span className="flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-1 text-[11px] font-bold text-white"><Check className="h-3 w-3" /> APROVADA</span>}
        </div>
        <h3 className="font-display mt-2 text-[22px] font-extrabold sm:text-[26px]">Monte, envie, receba o “pode fazer”.</h3>
        <div className="mt-4 space-y-2">
          {items.map((it) => (
            <div key={it.id} className={cn("flex items-center gap-3 rounded-2xl border p-3 transition", frozen ? "border-slate-100 bg-slate-50 opacity-80" : "border-slate-200 bg-white")}>
              <span className={cn("hidden rounded-lg px-2 py-1 text-[10px] font-extrabold uppercase sm:block", it.type === "Peça" ? "bg-amber-100 text-amber-700" : "bg-sky-100 text-sky-700")}>{it.type}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13.5px] font-bold text-slate-800">{it.name}</div>
                <div className="text-[12px] text-slate-400">{fmtBRL(it.price)} / {it.unit}</div>
              </div>
              <div className="flex items-center gap-1.5">
                <button onClick={() => setQty(it.id, it.unit === "h" || it.unit === "L" ? -0.5 : -1)} className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg border border-slate-200 hover:bg-slate-50"><Minus className="h-3.5 w-3.5" /></button>
                <span className="w-12 text-center font-mono text-[13px] font-bold">{it.qty} {it.unit}</span>
                <button onClick={() => setQty(it.id, it.unit === "h" || it.unit === "L" ? 0.5 : 1)} className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg border border-slate-200 hover:bg-slate-50"><Plus className="h-3.5 w-3.5" /></button>
              </div>
              <div className="hidden w-[92px] text-right text-[13.5px] font-extrabold sm:block">{fmtBRL(Math.round(it.price * it.qty))}</div>
            </div>
          ))}
        </div>
        <div className="mt-4 grid gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-[1fr_auto]">
          <div className="flex items-center gap-2">
            <span className="text-[12.5px] font-bold text-slate-500">Desconto</span>
            <div className="flex rounded-xl border border-slate-200 bg-white p-1">
              {(["R$", "%"] as const).map((t) => (
                <button key={t} onClick={() => !frozen && setDtype(t)} className={cn("cursor-pointer rounded-lg px-3 py-1 text-[12px] font-bold", dtype === t ? "bg-[#0e1218] text-[#c8f135]" : "text-slate-400")}>{t}</button>
              ))}
            </div>
            <input type="number" value={discount} onChange={(e) => !frozen && setDiscount(Math.max(0, +e.target.value))} className="w-20 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13px] font-bold outline-none" />
          </div>
          <div className="text-left sm:text-right">
            <div className="text-[12px] text-slate-400">Subtotal {fmtBRL(subtotal)} · Desc. −{fmtBRL(discValue)}</div>
            <div className="font-display text-[26px] font-extrabold">{fmtBRL(total)}</div>
            <div className="font-mono text-[10.5px] text-slate-400">cálculo em centavos inteiros · {total}¢</div>
          </div>
        </div>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          {!sent ? (
            <button onClick={send} className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#25d366] py-3.5 font-display text-[14px] font-extrabold text-white shadow-lg transition hover:brightness-95"><MessageCircle className="h-4 w-4" /> Enviar por WhatsApp</button>
          ) : (
            <button onClick={newRevision} className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-slate-900 py-3.5 font-display text-[14px] font-extrabold transition hover:bg-slate-900 hover:text-white">Criar revisão R2</button>
          )}
          <button onClick={() => toast("Documento A4 timbrado gerado")} className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-slate-200 px-6 py-3.5 text-[13.5px] font-bold text-slate-600 hover:bg-slate-50"><Printer className="h-4 w-4" /> A4</button>
        </div>
      </div>
      {/* phone */}
      <div className="w-full min-w-0 bg-slate-900 p-6 sm:p-8">
        <div className="text-center text-[11px] font-bold tracking-[0.18em] text-white/40 uppercase">Celular do cliente · sem app</div>
        <div className="relative mx-auto mt-4 w-full max-w-[270px] overflow-hidden rounded-[30px] border-[6px] border-black bg-[#ece5dd] shadow-2xl">
          <div className="phone-notch" />
          <div className="bg-[#075e54] px-4 pt-11 pb-3">
            <div className="flex items-center gap-2.5">
              <Avatar initials="OC" size="sm" index={1} />
              <div><div className="text-[13px] font-bold text-white">Oficina Central</div><div className="flex items-center gap-1 text-[10.5px] text-white/70"><span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> online</div></div>
            </div>
          </div>
          <div className="min-h-[300px] space-y-2 p-3">
            {!sent ? (
              <div className="rounded-2xl rounded-tl-md bg-white p-3 text-[12px] text-slate-600 shadow">Olá, Marcos! 👋 Seu Corolla já foi avaliado. Assim que o orçamento ficar pronto, você recebe aqui…</div>
            ) : (
              <>
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl rounded-tl-md bg-white p-3 shadow">
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-2"><div className="grid h-7 w-7 place-items-center rounded-lg bg-[#c8f135] text-[11px] font-black">M</div><div className="text-[11px] font-extrabold">PROPOSTA Nº 0052 · R1</div></div>
                  <div className="mt-2 space-y-1 text-[11.5px] text-slate-600">
                    {items.slice(0, 3).map((it) => (<div key={it.id} className="flex justify-between"><span className="truncate">{it.name}</span><b>{fmtBRL(Math.round(it.price * it.qty))}</b></div>))}
                    <div className="flex justify-between border-t border-dashed border-slate-200 pt-1.5 text-[12.5px] font-extrabold text-slate-900"><span>Total</span><span>{fmtBRL(total)}</span></div>
                  </div>
                  {!approved ? (
                    <button onClick={approve} className="mt-2.5 w-full cursor-pointer rounded-xl bg-[#25d366] py-2.5 text-[12.5px] font-extrabold text-white">Aprovar com 1 clique ✓</button>
                  ) : (
                    <div className="pop-in mt-2.5 rounded-xl bg-emerald-50 py-2.5 text-center text-[12px] font-extrabold text-emerald-600 ring-1 ring-emerald-200">✓ APROVADA · {new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</div>
                  )}
                </motion.div>
                {approved && <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="ml-auto w-fit rounded-2xl rounded-tr-md bg-[#dcf8c6] p-2.5 text-[12px] shadow">Pode executar! 👍✓✓</motion.div>}
              </>
            )}
          </div>
          <div className="flex items-center gap-2 bg-[#f0f0f0] p-2.5"><div className="flex-1 rounded-full bg-white px-3.5 py-2 text-[11.5px] text-slate-400">Mensagem…</div><div className="grid h-8 w-8 place-items-center rounded-full bg-[#25d366]"><Send className="h-3.5 w-3.5 text-white" /></div></div>
        </div>
        <div className="mt-4 text-center text-[11.5px] text-white/40">Link único · válido 7 dias · proposta congelada</div>
      </div>
    </div>
  );
}

/* ================= 4. PORTAL CLIENTE ================= */
function ClienteDemo({ toast }: { toast: (m: string) => void }) {
  const [sub, setSub] = useState<"rastreio" | "avaliar">("rastreio");
  const [nps, setNps] = useState<number | null>(null);
  const [signed, setSigned] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);

  const steps = [
    { label: "Recebido no pátio", done: true, time: "08:12" },
    { label: "Em diagnóstico", done: true, time: "09:40" },
    { label: "Orçamento aprovado", done: true, time: "11:05" },
    { label: "Em execução", done: true, time: "agora" },
    { label: "Pronto p/ retirada", done: false, time: "prev. 17h" },
  ];

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const scale = 2;
    c.width = c.offsetWidth * scale;
    c.height = c.offsetHeight * scale;
    ctx.scale(scale, scale);
    ctx.lineWidth = 2.4; ctx.lineCap = "round"; ctx.strokeStyle = "#0e1218";
    const pos = (e: PointerEvent) => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const down = (e: PointerEvent) => { drawing.current = true; const p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); c.setPointerCapture(e.pointerId); };
    const moveFn = (e: PointerEvent) => { if (!drawing.current) return; const p = pos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); };
    const up = () => { drawing.current = false; };
    c.addEventListener("pointerdown", down); c.addEventListener("pointermove", moveFn); c.addEventListener("pointerup", up);
    return () => { c.removeEventListener("pointerdown", down); c.removeEventListener("pointermove", moveFn); c.removeEventListener("pointerup", up); };
  }, [sub]);

  const clearSig = () => { const c = canvasRef.current; const ctx = c?.getContext("2d"); if (c && ctx) ctx.clearRect(0, 0, c.width, c.height); setSigned(false); };

  return (
    <div className="grid w-full min-w-0 max-w-full lg:grid-cols-[380px_1fr]">
      <div className="w-full min-w-0 border-b border-slate-100 bg-slate-50/60 p-4 sm:p-6 lg:p-8 lg:border-r lg:border-b-0">
        <div className="text-[12px] font-bold tracking-[0.16em] text-[#7a9a12] uppercase">04 · Experiência do cliente</div>
        <h3 className="font-display mt-2 text-[20px] xs:text-[24px] sm:text-[28px] leading-tight font-extrabold text-slate-900">Sem app. Sem login. Sem ligação.</h3>
        <p className="mt-3 text-[14px] leading-relaxed text-slate-500">Links mágicos: <b>/rastreio</b> para acompanhar a OS, assinatura digital na retirada e <b>/avaliar</b> com NPS 0–10.</p>
        <div className="mt-5 space-y-2">
          {[
            ["Rastreio da OS", "/rastreio/OS-0055", "Timeline + previsão de entrega"],
            ["Assinatura digital", "na retirada", "Na tela do celular, sem papel"],
            ["NPS automotivo", "/avaliar/OS-0055", "Nota 0–10 + feedback direto"],
          ].map(([a, b, c]) => (
            <div key={a} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#0e1218] text-[#c8f135]"><Check className="h-4 w-4" /></span>
              <div><div className="text-[13px] font-extrabold">{a} <span className="font-mono text-[11px] font-bold text-slate-400">{b}</span></div><div className="text-[12px] text-slate-500">{c}</div></div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex gap-2">
          {(["rastreio", "avaliar"] as const).map((s) => (
            <button key={s} onClick={() => setSub(s)} className={cn("flex-1 cursor-pointer rounded-xl py-2.5 text-[13px] font-extrabold capitalize transition", sub === s ? "bg-[#0e1218] text-[#c8f135]" : "bg-white text-slate-500 ring-1 ring-slate-200")}>{s === "rastreio" ? "Rastreio + entrega" : "Avaliação NPS"}</button>
          ))}
        </div>
      </div>
      <div className="w-full min-w-0 flex justify-center bg-gradient-to-b from-slate-100 to-white p-4 sm:p-6 lg:p-8">
        <div className="relative w-full max-w-[320px] overflow-hidden rounded-[32px] border-[7px] border-black bg-white shadow-2xl">
          <div className="phone-notch" />
          <div className="bg-[#0e1218] px-5 pt-12 pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2"><div className="grid h-7 w-7 place-items-center rounded-lg bg-[#c8f135] text-[11px] font-black text-black">M</div><span className="text-[13px] font-bold text-white">Oficina Central</span></div>
              <Plate code="BRA2E19" dark className="scale-[0.8]" />
            </div>
            <div className="font-display mt-2 text-[19px] font-extrabold text-white">Toyota Corolla</div>
            <div className="text-[12px] text-white/50">OS-0055 · Revisão 40.000 km</div>
          </div>
          {sub === "rastreio" ? (
            <div className="space-y-0 p-5">
              {steps.map((s, i) => (
                <div key={s.label} className="relative flex gap-3 pb-5 last:pb-0">
                  {i < steps.length - 1 && <div className={cn("absolute top-6 left-[9px] h-[calc(100%-14px)] w-[2px]", s.done ? "bg-[#9dc41a]" : "bg-slate-200")} />}
                  <span className={cn("z-10 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px]", s.done ? "bg-[#0e1218] text-[#c8f135]" : "border-2 border-slate-200 bg-white")} >{s.done ? "✓" : ""}</span>
                  <div className="flex flex-1 items-center justify-between">
                    <span className={cn("text-[13px] font-bold", s.done ? "text-slate-800" : "text-slate-400")}>{s.label}</span>
                    <span className={cn("rounded-full px-2 py-0.5 text-[10.5px] font-bold", i === 3 ? "animate-pulse bg-[#c8f135] text-black" : "bg-slate-100 text-slate-400")}>{s.time}</span>
                  </div>
                </div>
              ))}
              <div className="mt-2 rounded-2xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between text-[12px] font-extrabold"><span className="flex items-center gap-1.5"><PenLine className="h-3.5 w-3.5" /> Assinatura de retirada</span><button onClick={clearSig} className="flex cursor-pointer items-center gap-1 text-[11px] text-slate-400 hover:text-slate-600"><Eraser className="h-3 w-3" /> limpar</button></div>
                <canvas ref={canvasRef} className="sig-pad mt-2 h-[86px] w-full cursor-crosshair rounded-xl border border-dashed border-slate-300 bg-white" />
                <button onClick={() => { setSigned(true); toast("Veículo entregue + assinado"); }} className={cn("mt-2 w-full cursor-pointer rounded-xl py-2.5 text-[12.5px] font-extrabold transition", signed ? "bg-emerald-500 text-white" : "bg-[#0e1218] text-[#c8f135]")}>{signed ? "✓ Entregue e assinado" : "Confirmar retirada"}</button>
              </div>
            </div>
          ) : (
            <div className="p-5 text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-amber-100"><Star className="h-6 w-6 fill-amber-400 text-amber-400" /></div>
              <div className="font-display mt-3 text-[17px] font-extrabold">Como foi o serviço?</div>
              <p className="text-[12.5px] text-slate-500">De 0 a 10, quanto você indica a Oficina Central?</p>
              <div className="mt-4 grid grid-cols-6 gap-1.5">
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                  <button key={n} onClick={() => { setNps(n); if (n >= 9) toast("Promotor! Pedido de avaliação Google enviado"); }} className={cn("cursor-pointer rounded-xl py-2 font-mono text-[13px] font-bold transition", nps === n ? (n >= 9 ? "scale-110 bg-emerald-500 text-white shadow-lg" : n >= 7 ? "scale-110 bg-amber-400 text-black shadow-lg" : "scale-110 bg-rose-500 text-white shadow-lg") : "bg-slate-100 text-slate-500 hover:bg-slate-200")}>{n}</button>
                ))}
                <div className="col-span-6 mt-1 text-[11px] font-bold text-slate-400">{nps === null ? "toque numa nota" : nps >= 9 ? "🎉 PROMOTOR — obrigado!" : nps >= 7 ? "🙂 NEUTRO — vamos melhorar" : "🔴 DETRATOR — vamos te ligar hoje"}</div>
              </div>
              {nps !== null && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-3 rounded-2xl bg-slate-50 p-3 text-left">
                  <div className="text-[11.5px] font-bold text-slate-500">Deixe um comentário (opcional)</div>
                  <div className="mt-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[12px] text-slate-400">“Atendimento rápido e preço justo…”</div>
                  <button onClick={() => toast("NPS registrado — obrigado!")} className="mt-2 w-full cursor-pointer rounded-xl bg-[#c8f135] py-2 text-[12.5px] font-extrabold text-black">Enviar avaliação</button>
                </motion.div>
              )}
            </div>
          )}
          <div className="border-t border-slate-100 bg-slate-50 px-5 py-2.5 text-center font-mono text-[10px] text-slate-400">mecora.app/rastreio/OS-0055 · sem login</div>
        </div>
      </div>
    </div>
  );
}

/* ================= 5. FINANCEIRO ================= */
function FinanceiroDemo({ toast }: { toast: (m: string) => void }) {
  const [received, setReceived] = useState<Record<string, number>>({ "OS-0059": 30000, "OS-0060": 18200 });
  const rows = [
    { id: "OS-0060", client: "Eduardo Martins", plate: "HLX1R95", status: "Entregue" as OSStatus | "x", total: 36300 },
    { id: "OS-0059", client: "Lucas Pereira", plate: "TYU2G56", status: "pronto" as OSStatus, total: 94000 },
    { id: "OS-0054", client: "Eduardo Martins", plate: "MNB6D38", status: "peca" as OSStatus, total: 120900 },
    { id: "OS-0056", client: "Roberto Almeida", plate: "QWE5J47", status: "execucao" as OSStatus, total: 88300 },
    { id: "OS-0058", client: "Paulo H. Santos", plate: "PLM8C05", status: "pronto" as OSStatus, total: 36900 },
  ];
  const [stock, setStock] = useState(stockItems);
  const bump = (code: string, d: number) => setStock((p) => p.map((s) => (s.code === code ? { ...s, stock: Math.max(0, s.stock + d) } : s)));
  const monthReceived = 288900 + Object.values(received).reduce((a, b) => a + b, 0) - 48200;
  const toReceive = rows.reduce((a, r) => a + r.total - (received[r.id] ?? 0), 0);

  return (
    <div className="w-full min-w-0 max-w-full p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-[12px] font-bold tracking-[0.16em] text-[#7a9a12] uppercase">05 · Financeiro + estoque</div>
          <h3 className="font-display mt-1 text-[20px] sm:text-[26px] font-extrabold leading-tight">Cada centavo e cada peça sob controle.</h3>
        </div>
        <div className="flex gap-2 text-[11.5px] font-bold"><span className="rounded-full bg-emerald-100 px-3 py-1.5 text-emerald-700">Pix 50%</span><span className="rounded-full bg-slate-100 px-3 py-1.5 text-slate-600">Débito 31%</span><span className="rounded-full bg-slate-100 px-3 py-1.5 text-slate-600">Boleto 12%</span></div>
      </div>
      <div className="mt-4 grid w-full min-w-0 gap-3 sm:grid-cols-4">
        {[
          { label: "Recebido no mês", value: monthReceived, sub: "atualiza ao dar baixa", green: false },
          { label: "A receber", value: toReceive, sub: "saldo em aberto", green: false },
          { label: "Ticket médio", value: 46167, sub: "6 OS entregues", green: false },
          { label: "Margem estimada", value: 150600, sub: "54,4% do faturamento", green: true },
        ].map((k) => (
          <div key={k.label} className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="text-[10.5px] font-bold tracking-wider text-slate-400 uppercase">{k.label}</div>
            <div className={cn("font-display text-[21px] font-extrabold", k.green ? "text-emerald-600" : "text-slate-900")}>{fmtBRL(k.value)}</div>
            <div className="text-[11.5px] text-slate-400">{k.sub}</div>
          </div>
        ))}
      </div>
      <div className="mt-4 grid w-full min-w-0 max-w-full gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="overflow-hidden rounded-2xl border border-slate-200">
          <div className="border-b border-slate-100 bg-slate-50 px-4 py-3 text-[13px] font-extrabold">Contas a receber <span className="font-normal text-slate-400">— clique em Receber e veja o caixa subir</span></div>
          <div className="divide-y divide-slate-100">
            {rows.map((r) => {
              const rec = received[r.id] ?? 0;
              const saldo = r.total - rec;
              return (
                <div key={r.id} className="flex items-center gap-3 bg-white px-4 py-2.5">
                  <div className="min-w-[64px]"><div className="text-[12px] font-extrabold">{r.id}</div><div className="max-w-[110px] truncate text-[11px] text-slate-400">{r.client}</div></div>
                  <Plate code={r.plate} className="hidden scale-[0.7] sm:flex" />
                  <div className="ml-auto text-right"><div className="text-[12.5px] font-extrabold">{fmtBRL(r.total)}</div><div className={cn("text-[11px] font-bold", saldo === 0 ? "text-emerald-500" : "text-rose-500")}>{saldo === 0 ? "✓ quitado" : `saldo ${fmtBRL(saldo)}`}</div></div>
                  <button
                    onClick={() => { if (saldo === 0) return; setReceived((p) => ({ ...p, [r.id]: r.total })); toast(`${r.id} recebida — ${fmtBRL(saldo)}`); }}
                    className={cn("cursor-pointer rounded-xl px-3.5 py-2 text-[12px] font-extrabold transition", saldo === 0 ? "bg-emerald-100 text-emerald-600" : "bg-[#c8f135] text-black hover:brightness-95")}
                  >
                    {saldo === 0 ? "Recebido" : "Receber"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
        <div className="overflow-hidden rounded-2xl border border-slate-200">
          <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3 text-[13px] font-extrabold"><Package className="h-4 w-4" /> Estoque <span className="font-normal text-slate-400">— baixa atômica, sem saldo negativo</span></div>
          <div className="divide-y divide-slate-100 bg-white">
            {stock.map((s) => {
              const low = s.stock <= s.min;
              const out = s.stock === 0;
              return (
                <div key={s.code} className="flex items-center gap-2.5 px-4 py-2.5">
                  <div className="min-w-0 flex-1"><div className="truncate text-[12.5px] font-bold">{s.name}</div><div className="font-mono text-[10.5px] text-slate-400">{s.code} · mín {s.min}</div></div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => bump(s.code, -1)} className="grid h-7 w-7 cursor-pointer place-items-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50"><Minus className="h-3 w-3" /></button>
                    <span className={cn("w-8 text-center font-mono text-[13px] font-extrabold", out ? "text-rose-500" : low ? "text-amber-600" : "text-slate-900")}>{s.stock}</span>
                    <button onClick={() => bump(s.code, 1)} className="grid h-7 w-7 cursor-pointer place-items-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50"><Plus className="h-3 w-3" /></button>
                  </div>
                  <span className={cn("hidden w-[92px] rounded-full px-2 py-1 text-center text-[10.5px] font-extrabold sm:block", out ? "bg-rose-100 text-rose-600" : low ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700")}>{out ? "Sem estoque" : low ? "Estoque baixo" : "Em estoque"}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-2 rounded-2xl bg-[#0e1218] p-4 text-[12.5px] font-medium text-white/70">
        <Bell className="h-4 w-4 shrink-0 text-[#c8f135]" />
        <span><b className="text-white">Comissões automáticas:</b> Carlos Mendes 10% · R$ 129,30 &nbsp;·&nbsp; Rafael Souza 10% · R$ 36,30 &nbsp;·&nbsp; calculadas sobre OS entregues do mês.</span>
      </div>
    </div>
  );
}

/* re-export counter strip */
export function DemoMetrics() {
  return (
    <div className="border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-[1200px] grid-cols-2 gap-6 px-6 py-8 lg:grid-cols-4">
        {[
          ["40s", "recepção média por carro"],
          ["R$ 5,3 mil", "a receber mapeado hoje"],
          ["NPS 57", "zona de excelência"],
          ["0", "vendas com estoque negativo"],
        ].map(([v, l]) => (
          <div key={l} className="text-center"><div className="font-display text-[26px] font-extrabold text-slate-900">{v}</div><div className="text-[12.5px] text-slate-500">{l}</div></div>
        ))}
      </div>
    </div>
  );
}
