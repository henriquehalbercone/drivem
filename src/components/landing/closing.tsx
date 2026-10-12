"use client";

import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import { ArrowRight, Check, Plus, Star, Quote, ChevronLeft, ChevronRight, Fingerprint, Calculator, Boxes, BellRing, Users, FileCheck, Smartphone, ShieldCheck, MessageCircle, Clock, Camera, Printer, Sparkles, Layers, Tv } from "lucide-react";
import { cn } from "./cn";
import { Reveal, LimeButton } from "./ui";
import { testimonials, singlePlan } from "./data";

/* ================= BENTO FEATURES ================= */
export function FeaturesBento() {
  const cards = [
    {
      icon: ShieldCheck, title: "Dados 100% Seguros na Nuvem", desc: "Backup automático de clientes, veículos e histórico financeiro. Se o computador da oficina estragar, nenhum dado é perdido.",
      span: "", accent: false,
    },
    {
      icon: Calculator, title: "Controle Financeiro Preciso", desc: "Cálculo exato de peças, mão de obra, margens de lucro e comissões. Fluxo de caixa limpo e sem divergências no fechamento.",
      span: "", accent: false,
    },
    {
      icon: Clock, title: "Cronômetro de Box & Produtividade", desc: "Acompanhe o tempo de cada serviço no box em tempo real. Meça a produtividade dos mecânicos e pague comissões com justiça.",
      span: "", accent: true,
    },
    {
      icon: Camera, title: "Vistoria com Fotos & Proteção", desc: "Tire fotos pelo celular e aponte riscos e avarias no diagrama na entrada do veículo. Proteja sua oficina contra reclamações indevidas.",
      span: "", accent: false,
    },
    {
      icon: Printer, title: "Recibos A4 & Impressora Térmica", desc: "Imprima termos e fichas em folha A4 ou em cupom térmico de 80mm no balcão, e envie o comprovante de quitação no WhatsApp com 1 toque.",
      span: "", accent: false,
    },
    {
      icon: BellRing, title: "Pós-Venda que Traz o Cliente de Volta", desc: "Pesquisa de satisfação NPS e lembretes automáticos de troca de óleo e revisão preventiva aos 30, 90 e 180 dias.",
      span: "", accent: false,
    },
  ];
  return (
    <section id="recursos" className="relative mx-auto max-w-[1200px] scroll-mt-16 px-4 py-20 sm:px-6 sm:py-28">
      <Reveal className="mx-auto max-w-[720px] text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#c8f135]/25 bg-[#c8f135]/[0.07] px-4 py-1.5 text-[12px] font-semibold tracking-[0.14em] text-[#c8f135] uppercase">Feito para o seu dia a dia</div>
        <h2 className="font-display mt-5 text-[24px] sm:text-[46px] leading-tight font-extrabold tracking-tight text-white">Feito para aguentar o ritmo do box.</h2>
        <p className="mt-4 text-white/60 text-[15px] sm:text-[17px] leading-relaxed">Sem travamentos, sem perda de dados e acessível de qualquer lugar: no balcão da recepção, no celular do mecânico ou na sua casa.</p>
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
      {/* benefits strip */}
      <Reveal className="mt-6">
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {["Backup automático na nuvem", "Acesse pelo celular, tablet ou PC", "Compatível com impressora térmica 80mm", "Fotos e vistorias ilimitadas", "Avisos no WhatsApp com 1 clique", "Zero complicação ou instalação", "99,9% de estabilidade garantida"].map((t) => (
            <span key={t} className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-[12.5px] font-medium text-white/70">{t}</span>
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
  const p = singlePlan;

  return (
    <section id="planos" className="relative scroll-mt-16 overflow-hidden py-20 sm:py-28">
      <div className="absolute top-0 left-1/2 h-[400px] w-[800px] -translate-x-1/2 rounded-full bg-[#c8f135]/[0.08] blur-[120px]" />
      <div className="relative mx-auto max-w-[960px] px-4 sm:px-6">
        <Reveal className="mx-auto max-w-[680px] text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#c8f135]/30 bg-[#c8f135]/[0.08] px-4 py-1.5 text-[12px] font-bold tracking-[0.14em] text-[#c8f135] uppercase">
            Transparência total
          </div>
          <h2 className="font-display mt-5 text-[24px] xs:text-[28px] sm:text-[46px] leading-tight font-extrabold tracking-tight text-white">
            Um único plano. <span className="text-[#c8f135] whitespace-nowrap">Todas as ferramentas liberadas.</span>
          </h2>
          <p className="mt-4 text-white/60 text-[15px] sm:text-[17px] leading-relaxed">
            Sem pegadinhas, sem contratos de fidelidade e sem limite de ordens. 30 dias gratuitos para testar na prática e comprovar o resultado no seu pátio.
          </p>
        </Reveal>

        <Reveal delay={0.1} className="mt-10 sm:mt-12">
          <div className="relative overflow-hidden rounded-[32px] border border-[#c8f135]/40 bg-gradient-to-b from-[#141b09] via-[#0d1116] to-[#0b0e13] p-7 sm:p-11 shadow-[0_0_80px_-15px_rgba(200,241,53,0.3)]">
            <div className="absolute top-0 right-0 h-64 w-64 rounded-full bg-[#c8f135]/15 blur-3xl pointer-events-none" />

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-8 border-b border-white/10">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-[#c8f135] px-3.5 py-1 text-[11px] font-extrabold text-black uppercase tracking-wide">
                  {p.badge}
                </div>
                <h3 className="font-display mt-3 text-[26px] sm:text-[32px] font-extrabold text-white">
                  {p.name}
                </h3>
                <p className="mt-1 text-[14px] text-white/60 max-w-[500px]">
                  {p.desc}
                </p>
              </div>

              <div className="flex flex-col sm:items-start lg:items-end bg-white/[0.04] p-5 sm:p-6 rounded-2xl border border-white/10 shrink-0">
                <span className="text-[12px] font-semibold text-[#c8f135] uppercase tracking-wider">Assinatura mensal</span>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="font-display text-[44px] sm:text-[52px] font-extrabold tracking-tight text-white">
                    {p.price}
                  </span>
                  <span className="text-[16px] text-white/50 font-medium">{p.period}</span>
                </div>
                <span className="text-[12.5px] font-semibold text-emerald-400 mt-1">
                  ✓ 30 dias gratuitos para começar
                </span>
              </div>
            </div>

            <div className="mt-8">
              <h4 className="text-[13px] font-bold tracking-wider text-white/50 uppercase">
                O que está incluso na sua oficina:
              </h4>

              <div className="mt-5 grid sm:grid-cols-2 gap-3.5 sm:gap-4">
                {p.features.map((f) => (
                  <div key={f} className="flex items-start gap-3 text-[14px] text-white/85">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#c8f135] text-[11px] font-extrabold text-black">
                      ✓
                    </span>
                    <span className="leading-snug">{f}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-10 pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-5">
              <div className="text-center sm:text-left">
                <div className="text-[14px] font-bold text-white">Cancele quando quiser, sem burocracia.</div>
                <div className="text-[12.5px] text-white/50">Sem multa, sem taxa de adesão, sem surpresas no fim do mês.</div>
              </div>

              <button
                onClick={onCta}
                className="w-full sm:w-auto cursor-pointer rounded-2xl bg-[#c8f135] px-8 py-4 font-display text-[15px] font-extrabold text-black transition-all hover:scale-[1.02] hover:shadow-[0_0_35px_rgba(200,241,53,0.5)] active:scale-95"
              >
                {p.cta} <ArrowRight className="inline ml-1.5 h-4.5 w-4.5" />
              </button>
            </div>
          </div>
        </Reveal>

        <Reveal className="mt-8">
          <div className="mx-auto flex max-w-[760px] flex-wrap items-center justify-center gap-x-8 gap-y-2 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-6 py-4 text-[12.5px] text-white/60">
            <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-[#c8f135]" /> 30 dias grátis, sem cartão</span>
            <span className="flex items-center gap-1.5"><Users className="h-4 w-4 text-[#c8f135]" /> Usuários e mecânicos ilimitados</span>
            <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-[#c8f135]" /> Cancele quando quiser sem burocracia</span>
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
    { q: "Qual é o valor do Drivem e como funciona a cobrança?", a: "Temos um plano único e transparente de R$ 79,90 por mês com todas as ferramentas 100% liberadas. Não cobramos taxa de adesão, não há limite de ordens de serviço e você tem 30 dias totalmente gratuitos para testar." },
    { q: "Posso cancelar quando quiser? Existe fidelidade?", a: "Sem fidelidade, sem contrato de permanência e sem burocracia. Você pode cancelar a qualquer momento direto pelo painel com 1 clique. Além disso, todos os dados da sua oficina podem ser exportados em CSV ou Excel quando você quiser." },
    { q: "E se eu quiser sair ou fazer backup de todos os dados da minha oficina?", a: "Seus dados pertencem 100% à sua oficina. No menu de Configurações você conta com a ferramenta de Backup em 1 Clique para baixar a qualquer momento o banco completo em JSON e planilhas formatadas para o Excel (clientes, veículos, histórico de OS e catálogo de peças). Zero risco de ficar preso ou perder seu histórico." },
    { q: "Preciso cadastrar cartão de crédito para testar?", a: "Não. Você começa seu período de teste de 30 dias gratuitos sem colocar nenhum dado de cartão de crédito. É só cadastrar sua oficina e começar a usar no pátio e no balcão." },
    { q: "Como funciona a migração do Excel e dos meus clientes?", a: "Nosso time importa sua planilha gratuitamente no onboarding: clientes, veículos, placas e histórico. Em média, oficinas com 500+ clientes migram em menos de 48h, sem digitar nada." },
    { q: "Meu cliente precisa baixar aplicativo?", a: "Não — e esse é o grande diferencial do Drivem. Proposta comercial, rastreio ao vivo do veículo e pesquisa de satisfação abrem diretamente no navegador do smartphone do cliente através de links enviados no WhatsApp. Aprovação em 1 clique e assinatura touch com o dedo." },
    { q: "Quantos usuários ou mecânicos posso cadastrar?", a: "Usuários e mecânicos são ilimitados no mesmo plano de R$ 79,90/mês. Toda a sua equipe (recepção, mecânicos do pátio, financeiro) acessa o sistema sem nenhuma cobrança adicional por funcionário." },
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
                  <motion.div initial={{ height: 0, opacity: 1 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}>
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
            <div className="inline-flex items-center gap-2 rounded-full bg-[#c8f135] px-4 py-1.5 text-[12px] font-extrabold tracking-wide text-black uppercase"><span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-black" /> 30 dias gratuitos para sua oficina</div>
            <h2 className="font-display mx-auto mt-6 max-w-[720px] text-[26px] xs:text-[30px] leading-[1.08] font-extrabold tracking-tight text-white sm:text-[56px]">
              Pronto para aposentar <span className="text-[#c8f135]">a planilha?</span>
            </h2>
            <p className="mx-auto mt-4 max-w-[540px] text-[14.5px] text-white/60 sm:text-[17px]">Junte-se a oficinas que recebem mais, organizam o pátio e fidelizam clientes no automático por apenas R$ 79,90/mês.</p>
            <div className="mt-8 flex flex-col items-stretch sm:items-center justify-center gap-3 sm:flex-row w-full max-w-[420px] sm:max-w-none mx-auto">
              <LimeButton onClick={onCta} className="w-full sm:w-auto text-[14.5px] py-3.5">Começar 30 dias grátis <ArrowRight className="h-4.5 w-4.5" /></LimeButton>
              <button onClick={onDemo} className="w-full sm:w-auto cursor-pointer rounded-full border border-white/20 px-7 py-3.5 font-display text-[14.5px] font-semibold text-white transition hover:bg-white/[0.08]">Rever demonstração</button>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[12.5px] text-white/45">
              <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-[#c8f135]" /> Sem cartão de crédito</span>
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
            <div className="flex items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo-dark.png"
                alt="Drivem — Gestão Inteligente Para Oficinas Mecânicas"
                className="h-11 w-auto object-contain"
              />
            </div>
            <p className="mt-4 max-w-[300px] text-[13.5px] leading-relaxed text-white/45">O SaaS de gestão completa para oficinas mecânicas e centros automotivos. Do portão ao pós-venda, 10x mais rápido.</p>
            <div className="mt-5 flex items-center gap-2 text-[12px] text-white/40"><span className="h-2 w-2 animate-pulse-dot rounded-full bg-emerald-400" /> Todos os sistemas operacionais · 99,9% uptime</div>
          </div>
          <div>
            <div className="text-[12px] font-bold tracking-[0.16em] text-white/35 uppercase">Produto</div>
            <ul className="mt-4 space-y-2.5">
              <li><a href="#demo" className="text-[13.5px] text-white/60 transition hover:text-[#c8f135]">Demonstração interativa</a></li>
              <li><Link href="/tv" className="text-[13.5px] text-white/60 transition hover:text-[#c8f135]">Painel TV de pátio</Link></li>
              <li><a href="#workflow" className="text-[13.5px] text-white/60 transition hover:text-[#c8f135]">Aprovação no WhatsApp</a></li>
              <li><a href="#precos" className="text-[13.5px] text-white/60 transition hover:text-[#c8f135]">Planos & R$ 79,90/mês</a></li>
            </ul>
          </div>

          <div>
            <div className="text-[12px] font-bold tracking-[0.16em] text-white/35 uppercase">Jurídico & LGPD</div>
            <ul className="mt-4 space-y-2.5">
              <li><Link href="/termos" className="text-[13.5px] text-white/60 transition hover:text-[#c8f135]">Termos de Uso</Link></li>
              <li><Link href="/privacidade" className="text-[13.5px] text-white/60 transition hover:text-[#c8f135]">Política de Privacidade</Link></li>
              <li><Link href="/reembolso" className="text-[13.5px] text-white/60 transition hover:text-[#c8f135]">Cancelamento & Reembolso</Link></li>
              <li><Link href="/dpa" className="text-[13.5px] text-white/60 transition hover:text-[#c8f135]">Acordo DPA (LGPD B2B)</Link></li>
            </ul>
          </div>

          <div>
            <div className="text-[12px] font-bold tracking-[0.16em] text-white/35 uppercase">Institucional</div>
            <ul className="mt-4 space-y-2.5">
              <li><Link href="/empresa" className="text-[13.5px] text-white/60 transition hover:text-[#c8f135]">Quem Somos (Sobre a Drivem)</Link></li>
              <li><Link href="/contato" className="text-[13.5px] text-white/60 transition hover:text-[#c8f135]">Central de Contato & Suporte</Link></li>
              <li><Link href="/login" className="text-[13.5px] text-white/60 transition hover:text-[#c8f135]">Acesso da Oficina</Link></li>
              <li><a href="https://wa.me/5511999999999" target="_blank" rel="noreferrer" className="text-[13.5px] text-[#c8f135] transition hover:underline">WhatsApp Oficial</a></li>
            </ul>
          </div>
        </div>
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/[0.07] pt-7 sm:flex-row">
          <div className="text-[12.5px] text-white/35">© 2026 Drivem Tecnologia Ltda · CNPJ 00.000.000/0001-00 · Feito para quem vive de box cheio.</div>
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
