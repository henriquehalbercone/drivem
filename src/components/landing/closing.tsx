"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import { ArrowRight, Check, Plus, Star, Quote, ChevronLeft, ChevronRight, Fingerprint, Calculator, Boxes, BellRing, Users, FileCheck, Smartphone, ShieldCheck, MessageCircle } from "lucide-react";
import { cn } from "./cn";
import { Reveal, LimeButton } from "./ui";
import { testimonials, pricing } from "./data";

/* ================= BENTO FEATURES ================= */
export function FeaturesBento() {
  const cards = [
    {
      icon: Fingerprint, title: "Multi-tenancy nativo", desc: "Cada oficina isolada com sessões seguras e senhas scrypt. Redes com multi-lojas sem misturar dados.",
      span: "", accent: false,
    },
    {
      icon: Calculator, title: "Rigor financeiro em centavos", desc: "Subtotal, descontos R$/ % e margens em inteiros. Adeus R$ 0,01 fantasma do ponto flutuante.",
      span: "", accent: false,
    },
    {
      icon: Boxes, title: "Estoque à prova de erro", desc: "Baixa atômica por OS. Impossível entregar peça sem saldo — o sistema trava antes do prejuízo.",
      span: "", accent: true,
    },
    {
      icon: FileCheck, title: "State machine de propostas", desc: "Enviou, congelou. Qualquer mudança vira revisão formal R2, R3… — trilha de auditoria completa.",
      span: "", accent: false,
    },
    {
      icon: BellRing, title: "Pós-venda no piloto automático", desc: "NPS, checagem de garantia 90 dias e lembrete de revisão disparados sozinhos na entrega.",
      span: "", accent: false,
    },
    {
      icon: Smartphone, title: "Mobile-first + impressão A4", desc: "Do celular do mecânico à prancheta: CSS print impecável para fichas, termos e propostas.",
      span: "", accent: false,
    },
  ];
  return (
    <section id="recursos" className="relative mx-auto max-w-[1200px] scroll-mt-16 px-4 py-20 sm:px-6 sm:py-28">
      <Reveal className="mx-auto max-w-[720px] text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#c8f135]/25 bg-[#c8f135]/[0.07] px-4 py-1.5 text-[12px] font-semibold tracking-[0.14em] text-[#c8f135] uppercase">Engenharia de verdade</div>
        <h2 className="font-display mt-5 text-[24px] sm:text-[46px] leading-tight font-extrabold tracking-tight text-white">Feito para aguentar o ritmo do box.</h2>
        <p className="mt-4 text-white/55">Next.js 15 + React 19, Drizzle sobre PGlite embarcado de alta performance e cobertura Vitest no domínio.</p>
      </Reveal>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 sm:mt-14 lg:grid-cols-3">
        {cards.map((c, i) => (
          <Reveal key={c.title} delay={(i % 3) * 0.08}>
            <div className={cn("group relative h-full overflow-hidden rounded-[24px] border p-7 transition-all hover:-translate-y-1.5", c.accent ? "border-[#c8f135]/35 bg-gradient-to-b from-[#c8f135]/[0.12] to-[#0b0e13]" : "border-white/[0.08] bg-[#0b0e13] hover:border-white/20")}>
              {c.accent && <div className="absolute -top-16 -right-16 h-48 w-48 rounded-full bg-[#c8f135]/20 blur-3xl" />}
              <div className={cn("grid h-12 w-12 place-items-center rounded-2xl transition-transform group-hover:scale-110 group-hover:-rotate-6", c.accent ? "bg-[#c8f135]" : "bg-white/[0.07]")}>
                <c.icon className={cn("h-5.5 w-5.5", c.accent ? "text-black" : "text-[#c8f135]")} />
              </div>
              <h3 className="font-display mt-5 text-[18px] font-bold text-white">{c.title}</h3>
              <p className="mt-2 text-[13.5px] leading-relaxed text-white/55">{c.desc}</p>
            </div>
          </Reveal>
        ))}
      </div>
      {/* tech strip */}
      <Reveal className="mt-6">
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {["Next.js 15 App Router", "React 19", "Drizzle ORM", "PGlite", "Tailwind CSS", "scrypt auth", "Vitest", "PWA mobile"].map((t) => (
            <span key={t} className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 font-mono text-[12px] text-white/60">{t}</span>
          ))}
        </div>
      </Reveal>
    </section>
  );
}

/* ================= COMPARISON STRIP ================= */
export function CompareStrip() {
  return (
    <section className="border-y border-white/[0.07] bg-[#08090d] py-14">
      <div className="mx-auto max-w-[1100px] px-4 sm:px-6">
        <div className="grid gap-8 text-center sm:grid-cols-3">
          {[
            { big: "15min → 40s", label: "tempo de recepção por veículo", sub: "busca por placa + checklist digital" },
            { big: "3 dias → 20min", label: "tempo médio de aprovação", sub: "proposta via WhatsApp 1-clique" },
            { big: "0 → 100%", label: "clientes com rastreio ativo", sub: "menos ligações, mais confiança" },
          ].map((r) => (
            <Reveal key={r.label}>
              <div className="font-display text-[30px] font-extrabold text-[#c8f135] sm:text-[36px]">{r.big}</div>
              <div className="mt-1 text-[14px] font-semibold text-white">{r.label}</div>
              <div className="text-[12.5px] text-white/45">{r.sub}</div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ================= PRICING ================= */
export function Pricing({ onCta }: { onCta: () => void }) {
  const [annual, setAnnual] = useState(true);
  return (
    <section id="planos" className="relative scroll-mt-16 overflow-hidden py-20 sm:py-28">
      <div className="absolute top-0 left-1/2 h-[400px] w-[800px] -translate-x-1/2 rounded-full bg-[#c8f135]/[0.07] blur-[120px]" />
      <div className="relative mx-auto max-w-[1100px] px-4 sm:px-6">
        <Reveal className="mx-auto max-w-[680px] text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-4 py-1.5 text-[12px] font-semibold tracking-[0.14em] text-white/60 uppercase">Planos simples</div>
          <h2 className="font-display mt-5 text-[22px] xs:text-[26px] sm:text-[46px] leading-tight font-extrabold tracking-tight text-white">
            Menos que <span className="text-[#c8f135] whitespace-nowrap">1 revisão por mês.</span>
          </h2>
          <p className="mt-4 text-white/55">Comece grátis por 14 dias. Cancele quando quiser. Migração do Excel feita pelo nosso time.</p>
          <div className="mt-6 inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.05] p-1.5 pr-5 pl-1.5">
            <button onClick={() => setAnnual(false)} className={cn("cursor-pointer rounded-full px-5 py-2 text-[13.5px] font-bold transition", !annual ? "bg-white text-black" : "text-white/60")}>Mensal</button>
            <button onClick={() => setAnnual(true)} className={cn("cursor-pointer rounded-full px-5 py-2 text-[13.5px] font-bold transition", annual ? "bg-[#c8f135] text-black" : "text-white/60")}>Anual −20%</button>
          </div>
        </Reveal>
        <div className="mt-10 grid gap-4 lg:grid-cols-3">
          {pricing.map((p, i) => (
            <Reveal key={p.name} delay={i * 0.1}>
              <div className={cn("relative flex h-full flex-col rounded-[26px] border p-8 transition-transform hover:-translate-y-1.5", p.highlight ? "border-[#c8f135]/50 bg-gradient-to-b from-[#c8f135]/[0.14] via-[#0d1005] to-[#0b0e13] shadow-[0_0_60px_-12px_rgba(200,241,53,0.35)]" : "border-white/[0.08] bg-[#0b0e13]")}>
                {p.highlight && <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-[#c8f135] px-4 py-1 text-[11.5px] font-extrabold whitespace-nowrap text-black uppercase tracking-wide">Mais escolhido</div>}
                <div className="font-display text-[19px] font-extrabold text-white">{p.name}</div>
                <p className="mt-1 min-h-[40px] text-[13px] text-white/50">{p.desc}</p>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="font-display text-[42px] font-extrabold tracking-tight text-white">
                    {p.price === "Custom" ? "Custom" : annual && p.price !== "Custom" ? `R$ ${Math.round(parseInt(p.price.replace(/\D/g, "")) * 0.8)}` : p.price}
                  </span>
                  <span className="text-[14px] text-white/45">{p.period}{annual && p.price !== "Custom" ? " · anual" : ""}</span>
                </div>
                <ul className="mt-6 flex-1 space-y-2.5">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-[13.5px] text-white/75">
                      <span className={cn("mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-bold", p.highlight ? "bg-[#c8f135] text-black" : "bg-white/10 text-[#c8f135]")}>✓</span>{f}
                    </li>
                  ))}
                </ul>
                <button onClick={onCta} className={cn("mt-7 w-full cursor-pointer rounded-2xl py-3.5 font-display text-[14.5px] font-bold transition", p.highlight ? "bg-[#c8f135] text-black hover:shadow-[0_0_30px_rgba(200,241,53,0.5)]" : "border border-white/15 text-white hover:bg-white/[0.07]")}>{p.cta}</button>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal className="mt-8">
          <div className="mx-auto flex max-w-[720px] flex-wrap items-center justify-center gap-x-7 gap-y-2 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-6 py-4 text-[12.5px] text-white/50">
            <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-[#c8f135]" /> 14 dias grátis, sem cartão</span>
            <span className="flex items-center gap-1.5"><Users className="h-4 w-4 text-[#c8f135]" /> Onboarding assistido</span>
            <span className="flex items-center gap-1.5"><MessageCircle className="h-4 w-4 text-[#c8f135]" /> Suporte WhatsApp dedicado</span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ================= TESTIMONIALS ================= */
export function Testimonials() {
  const [idx, setIdx] = useState(0);
  const [dir, setDir] = useState(1);
  useEffect(() => {
    const t = setInterval(() => { setDir(1); setIdx((i) => (i + 1) % testimonials.length); }, 6000);
    return () => clearInterval(t);
  }, []);
  const go = (d: number) => { setDir(d); setIdx((i) => (i + d + testimonials.length) % testimonials.length); };
  const t = testimonials[idx];
  return (
    <section id="depoimentos" className="scroll-mt-16 border-y border-white/[0.07] bg-[#08090d] py-20 sm:py-28">
      <div className="mx-auto max-w-[1000px] px-4 sm:px-6">
        <Reveal className="text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-4 py-1.5 text-[12px] font-semibold tracking-[0.14em] text-white/60 uppercase">
            <span className="flex gap-0.5">{[1, 2, 3, 4, 5].map((s) => <Star key={s} className="h-3 w-3 fill-[#c8f135] text-[#c8f135]" />)}</span> 4.9/5 em 480+ avaliações
          </div>
          <h2 className="font-display mt-5 text-[30px] font-extrabold tracking-tight text-white sm:text-[44px]">Quem trocou, não volta.</h2>
        </Reveal>
        <Reveal delay={0.1} className="mt-10">
          <div className="relative overflow-hidden rounded-[28px] border border-white/[0.08] bg-[#0b0e13] p-7 sm:p-12">
            <Quote className="absolute top-6 left-7 h-10 w-10 text-[#c8f135]/20" />
            <div className="grid gap-8 sm:grid-cols-[1fr_220px] sm:gap-10">
              <div className="min-h-[190px] sm:min-h-[170px]">
                <AnimatePresence mode="wait" custom={dir}>
                  <motion.div key={idx} custom={dir} initial={{ opacity: 0, x: 40 * dir }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 * dir }} transition={{ duration: 0.4 }}>
                    <p className="text-[16.5px] leading-relaxed text-white/85 sm:text-[19px]">“{t.text}”</p>
                    <div className="mt-6 flex items-center gap-3">
                      <div className={cn("grid h-11 w-11 place-items-center rounded-full text-[13px] font-extrabold text-black", t.color)}>{t.initials}</div>
                      <div><div className="text-[14.5px] font-bold text-white">{t.name}</div><div className="text-[12.5px] text-white/50">{t.role}</div></div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
              <div className="flex flex-row items-center justify-between gap-4 rounded-2xl bg-[#c8f135] p-6 sm:flex-col sm:justify-center sm:text-center">
                <div><div className="font-display text-[46px] leading-none font-extrabold text-black">{t.metric}</div><div className="mt-1.5 text-[13px] font-semibold text-black/60">{t.metricLabel}</div></div>
                <div className="flex gap-2 sm:mt-2">
                  <button onClick={() => go(-1)} className="grid h-10 w-10 cursor-pointer place-items-center rounded-full border-2 border-black/15 text-black transition hover:bg-black hover:text-[#c8f135]"><ChevronLeft className="h-5 w-5" /></button>
                  <button onClick={() => go(1)} className="grid h-10 w-10 cursor-pointer place-items-center rounded-full bg-black text-[#c8f135] transition hover:scale-105"><ChevronRight className="h-5 w-5" /></button>
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-center gap-1.5">
              {testimonials.map((_, i) => (
                <button key={i} onClick={() => { setDir(i > idx ? 1 : -1); setIdx(i); }} className={cn("h-1.5 cursor-pointer rounded-full transition-all", i === idx ? "w-8 bg-[#c8f135]" : "w-1.5 bg-white/20 hover:bg-white/40")} />
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ================= FAQ ================= */
export function FAQ() {
  const [open, setOpen] = useState(0);
  const faqs = [
    { q: "Preciso trocar de computador ou comprar equipamento novo?", a: "Não. O Mecora roda no navegador — computador, tablet ou celular. O Painel TV funciona em qualquer smart TV ou monitor com um mini-PC/Chromecast. Se sua oficina tem internet, já está pronta." },
    { q: "Como funciona a migração do Excel e dos meus clientes?", a: "Nosso time importa sua planilha gratuitamente no onboarding: clientes, veículos, placas e histórico. Em média, oficinas com 500+ clientes migram em menos de 48h, sem digitar nada." },
    { q: "Meu cliente precisa baixar aplicativo?", a: "Não — e esse é o diferencial. Proposta, rastreio e avaliação chegam por link no WhatsApp e abrem direto no navegador do celular. Aprovação com 1 clique, assinatura com o dedo. Zero fricção." },
    { q: "E se a internet cair no meio do expediente?", a: "O Mecora foi desenhado para operação real de galpão: fluxos críticos têm tolerância a quedas e sincronizam automaticamente ao reconectar. Além disso, fichas A4 impressas mantêm o box rodando offline." },
    { q: "Posso cancelar quando quiser? Existe fidelidade?", a: "Sem fidelidade e sem multa. Planos mensais canceláveis a qualquer momento e seus dados podem ser exportados em CSV/Excel. No anual com 20% off, devolvemos proporcionalmente em até 30 dias." },
    { q: "Como funcionam usuários e permissões para mecânicos?", a: "Usuários ilimitados no plano Pro. Recepcionistas, mecânicos e financeiro veem só o que precisam — e cada baixa de peça, avanço de OS e recebimento fica registrado com autor e horário." },
  ];
  return (
    <section className="mx-auto max-w-[800px] px-4 py-20 sm:px-6 sm:py-28">
      <Reveal className="text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-4 py-1.5 text-[12px] font-semibold tracking-[0.14em] text-white/60 uppercase">Perguntas frequentes</div>
        <h2 className="font-display mt-5 text-[30px] font-extrabold tracking-tight text-white sm:text-[44px]">Ainda com dúvida?</h2>
      </Reveal>
      <div className="mt-10 space-y-3">
        {faqs.map((f, i) => (
          <Reveal key={f.q} delay={i * 0.04}>
            <div className={cn("overflow-hidden rounded-[20px] border transition-colors", open === i ? "border-[#c8f135]/40 bg-[#0b0e13]" : "border-white/[0.08] bg-white/[0.02] hover:border-white/20")}>
              <button onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full cursor-pointer items-center gap-4 p-5 text-left sm:p-6">
                <span className="flex-1 font-display text-[15px] font-bold text-white sm:text-[16.5px]">{f.q}</span>
                <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full transition-all duration-300", open === i ? "rotate-45 bg-[#c8f135] text-black" : "bg-white/[0.07] text-white")}><Plus className="h-4.5 w-4.5" /></span>
              </button>
              <AnimatePresence initial={false}>
                {open === i && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}>
                    <p className="px-5 pb-6 text-[14px] leading-relaxed text-white/60 sm:px-6 sm:text-[15px]">{f.a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ================= FINAL CTA ================= */
export function FinalCTA({ onCta, onDemo }: { onCta: () => void; onDemo: () => void }) {
  return (
    <section className="px-3 pb-20 sm:px-6 sm:pb-28">
      <Reveal>
        <div className="noise relative mx-auto max-w-[1150px] overflow-hidden rounded-[30px] border border-[#c8f135]/30 bg-gradient-to-b from-[#141a05] via-[#0b0e13] to-[#0b0e13] px-6 py-16 text-center sm:px-12 sm:py-24">
          <div className="grid-bg absolute inset-0 opacity-70 [mask-image:radial-gradient(ellipse_70%_70%_at_50%_30%,black,transparent)]" />
          <div className="absolute top-[-160px] left-1/2 h-[340px] w-[640px] -translate-x-1/2 rounded-full bg-[#c8f135]/25 blur-[110px]" />
          <motion.div animate={{ rotate: 360 }} transition={{ duration: 40, repeat: Infinity, ease: "linear" }} className="absolute -top-24 -right-24 h-64 w-64 rounded-full border border-dashed border-[#c8f135]/25" />
          <motion.div animate={{ rotate: -360 }} transition={{ duration: 55, repeat: Infinity, ease: "linear" }} className="absolute -bottom-28 -left-28 h-72 w-72 rounded-full border border-dashed border-[#c8f135]/20" />
          <div className="relative">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#c8f135] px-4 py-1.5 text-[12px] font-extrabold tracking-wide text-black uppercase"><span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-black" /> Vagas de onboarding desta semana</div>
            <h2 className="font-display mx-auto mt-6 max-w-[720px] text-[26px] xs:text-[30px] leading-[1.08] font-extrabold tracking-tight text-white sm:text-[56px]">
              Pronto para aposentar <span className="text-[#c8f135]">a planilha?</span>
            </h2>
            <p className="mx-auto mt-4 max-w-[540px] text-[14.5px] text-white/60 sm:text-[17px]">Junte-se a centenas de oficinas que recebem mais, entregam mais rápido e fidelizam no automático.</p>
            <div className="mt-8 flex flex-col items-stretch sm:items-center justify-center gap-3 sm:flex-row w-full max-w-[420px] sm:max-w-none mx-auto">
              <LimeButton onClick={onCta} className="w-full sm:w-auto text-[14.5px] py-3.5">Começar 14 dias grátis <ArrowRight className="h-4.5 w-4.5" /></LimeButton>
              <button onClick={onDemo} className="w-full sm:w-auto cursor-pointer rounded-full border border-white/20 px-7 py-3.5 font-display text-[14.5px] font-semibold text-white transition hover:bg-white/[0.08]">Rever demonstração</button>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[12.5px] text-white/45">
              <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-[#c8f135]" /> Sem cartão</span>
              <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-[#c8f135]" /> Migração gratuita</span>
              <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-[#c8f135]" /> Cancele quando quiser</span>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

/* ================= FOOTER ================= */
export function Footer({ onLogin }: { onLogin: () => void }) {
  return (
    <footer className="border-t border-white/[0.07] bg-[#050608]">
      <div className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="grid h-10 w-10 place-items-center rounded-[13px] bg-[#c8f135]"><div className="h-[16px] w-[16px] rounded-full border-[3.5px] border-[#060709]" /><div className="absolute h-[4px] w-[4px] rounded-full bg-[#060709]" /></div>
              <div className="leading-none"><div className="font-display text-[20px] font-extrabold text-white">Mecora</div><div className="text-[11px] text-white/50">Oficina & Gestão</div></div>
            </div>
            <p className="mt-4 max-w-[300px] text-[13.5px] leading-relaxed text-white/45">O SaaS de gestão completa para oficinas mecânicas e centros automotivos. Do portão ao pós-venda, 10x mais rápido.</p>
            <div className="mt-5 flex items-center gap-2 text-[12px] text-white/40"><span className="h-2 w-2 animate-pulse-dot rounded-full bg-emerald-400" /> Todos os sistemas operacionais · 99,9% uptime</div>
          </div>
          {[
            { h: "Produto", links: ["Demonstração", "Painel TV de pátio", "Aprovação via WhatsApp", "Portal do cliente", "Planos e preços"] },
            { h: "Recursos", links: ["Ordens de serviço", "Orçamentos", "Clientes & frotas", "Estoque & peças", "Financeiro & NPS"] },
            { h: "Empresa", links: ["Sobre nós", "Blog da oficina", "Central de ajuda", "Termos & privacidade", "Falar com vendas"] },
          ].map((c) => (
            <div key={c.h}>
              <div className="text-[12px] font-bold tracking-[0.16em] text-white/35 uppercase">{c.h}</div>
              <ul className="mt-4 space-y-2.5">
                {c.links.map((l) => (<li key={l}><a href="#topo" className="text-[13.5px] text-white/60 transition hover:text-[#c8f135]">{l}</a></li>))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/[0.07] pt-7 sm:flex-row">
          <div className="text-[12.5px] text-white/35">© 2026 Mecora Tecnologia Ltda · CNPJ 00.000.000/0001-00 · Feito para quem vive de box cheio.</div>
          <div className="flex gap-2">
            <button onClick={onLogin} className="cursor-pointer rounded-full border border-white/12 px-5 py-2.5 text-[13px] font-semibold text-white/70 transition hover:border-[#c8f135]/50 hover:text-white">Área do cliente</button>
            <a href="#topo" className="rounded-full bg-white/[0.07] px-5 py-2.5 text-[13px] font-semibold text-white/70 transition hover:bg-white/[0.12] hover:text-white">Voltar ao topo ↑</a>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* floating whatsapp-style CTA */
export function FloatingCTA({ onCta }: { onCta: () => void }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const fn = () => setShow(window.scrollY > 900);
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);
  return (
    <AnimatePresence>
      {show && (
        <motion.button
          initial={{ opacity: 0, y: 24, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 24, scale: 0.9 }}
          onClick={onCta}
          className="fixed right-3 bottom-3 sm:right-6 sm:bottom-6 z-[90] flex cursor-pointer items-center gap-1.5 sm:gap-2.5 rounded-full bg-[#c8f135] py-2 px-3.5 sm:py-3 sm:pr-6 sm:pl-4 font-display text-[12px] sm:text-[14px] font-extrabold text-black shadow-[0_8px_30px_-6px_rgba(200,241,53,0.6)] transition hover:scale-[1.04] active:scale-95"
        >
          <span className="grid h-5 w-5 sm:h-8 sm:w-8 place-items-center rounded-full bg-black text-[#c8f135]"><ArrowRight className="h-3 w-3 sm:h-4 sm:w-4" /></span>
          Testar grátis
        </motion.button>
      )}
    </AnimatePresence>
  );
}
