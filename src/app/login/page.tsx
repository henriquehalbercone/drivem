"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Suspense, useEffect, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  Fingerprint,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Star,
  Zap,
} from "lucide-react";
import { loginAction, quickDemoLoginAction } from "@/actions/auth";
import { Logo, Plate, Toast } from "@/components/landing/ui";
import { cn } from "@/components/landing/cn";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/";

  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; pass?: string; global?: string }>({});
  const [slide, setSlide] = useState(0);

  const [toastMsg, setToastMsg] = useState("");
  const [showToast, setShowToast] = useState(false);
  const [, startTransition] = useTransition();

  const toast = (m: string) => {
    setToastMsg(m);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2600);
  };

  const slides = [
    { metric: "R$ 29,9 mil", label: "receita acumulada este mês", bar: [45, 22, 65, 45, 60, 80], caption: "Oficina Central · outubro" },
    { metric: "9 OS ativas", label: "no pátio agora mesmo", bar: [30, 55, 40, 75, 50, 90], caption: "Kanban sincronizado · TV ligada" },
    { metric: "NPS 78", label: "zona de excelência", bar: [20, 30, 45, 60, 78, 95], caption: "47 avaliações · 70% promotores" },
  ];

  useEffect(() => {
    const t = setInterval(() => setSlide((s) => (s + 1) % slides.length), 4200);
    return () => clearInterval(t);
  }, [slides.length]);

  const handleBack = () => {
    router.push("/");
  };

  const fillDemo = () => {
    setEmail("demo@oficinacentral.com.br");
    setPass("mecora123");
    setErrors({});
    setLoading(true);
    toast("Conectando com credenciais da Oficina Central...");

    startTransition(async () => {
      const res = await quickDemoLoginAction();
      if (!res.ok) {
        setLoading(false);
        setErrors({ global: res.error || "Falha ao autenticar demonstração." });
        return;
      }
      setLoading(false);
      setDone(true);
      setTimeout(() => {
        router.push(callbackUrl);
        router.refresh();
      }, 1600);
    });
  };

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const errs: typeof errors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = "Digite um e-mail válido";
    if (pass.length < 6) errs.pass = "Mínimo de 6 caracteres";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    setErrors({});

    startTransition(async () => {
      const res = await loginAction({ email, password: pass });
      if (!res.ok) {
        setLoading(false);
        setErrors({ global: res.error || "E-mail ou senha incorretos." });
        return;
      }
      setLoading(false);
      setDone(true);
      setTimeout(() => {
        router.push(callbackUrl);
        router.refresh();
      }, 1600);
    });
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* LEFT — brand + live preview (Dark) */}
      <div className="noise relative hidden overflow-hidden bg-[#060709] lg:flex lg:flex-col">
        <div className="grid-bg absolute inset-0 [mask-image:radial-gradient(ellipse_80%_70%_at_30%_20%,black,transparent)]" />
        <div className="absolute top-[-140px] left-[-100px] h-[420px] w-[520px] rounded-full bg-[#c8f135]/[0.12] blur-[120px]" />
        <div className="absolute right-[-120px] bottom-[-100px] h-[380px] w-[420px] rounded-full bg-violet-600/[0.14] blur-[120px]" />

        <div className="relative flex items-center justify-between p-8 z-10">
          <button
            type="button"
            onClick={handleBack}
            className="flex cursor-pointer items-center gap-2 text-[13.5px] font-semibold text-white/60 transition hover:text-white"
          >
            <span className="grid h-9 w-9 place-items-center rounded-full border border-white/12">
              <ArrowLeft className="h-4 w-4" />
            </span>
            Voltar ao site
          </button>
          <Logo />
        </div>

        <div className="relative flex flex-1 flex-col justify-center px-12 pb-6 z-10">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#c8f135]/25 bg-[#c8f135]/[0.07] px-4 py-1.5 text-[12px] font-bold tracking-[0.14em] text-[#c8f135] uppercase">
              <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-[#c8f135]" />
              Oficina Central · ao vivo
            </div>
            <h1 className="font-display mt-5 text-[40px] leading-[1.05] font-extrabold tracking-tight text-white">
              Bom dia, Henrique.<br />
              <span className="text-white/40">Seu pátio já está</span>{" "}
              <span className="text-[#c8f135]">em movimento.</span>
            </h1>
          </motion.div>

          {/* animated preview card */}
          <motion.div
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="mt-8 overflow-hidden rounded-[24px] border border-white/10 bg-white/[0.04] backdrop-blur-xl"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
              <div className="flex items-center gap-2 text-[12px] font-bold text-white/60">
                <Building2 className="h-3.5 w-3.5 text-[#c8f135]" />
                {slides[slide].caption}
              </div>
              <div className="flex gap-1.5">
                {slides.map((_, i) => (
                  <span
                    key={i}
                    className={cn(
                      "h-1.5 rounded-full transition-all",
                      i === slide ? "w-6 bg-[#c8f135]" : "w-1.5 bg-white/20"
                    )}
                  />
                ))}
              </div>
            </div>
            <div className="p-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={slide}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -14 }}
                  transition={{ duration: 0.4 }}
                >
                  <div className="font-display text-[38px] font-extrabold text-white">
                    {slides[slide].metric}
                  </div>
                  <div className="text-[13.5px] text-white/50">{slides[slide].label}</div>
                  <div className="mt-4 flex h-[88px] items-end gap-2">
                    {slides[slide].bar.map((h, i) => (
                      <motion.div
                        key={i}
                        initial={{ height: 0 }}
                        animate={{ height: `${h}%` }}
                        transition={{ delay: i * 0.06, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                        className={cn(
                          "flex-1 rounded-lg",
                          i === slides[slide].bar.length - 1
                            ? "bg-[#c8f135] shadow-[0_0_20px_rgba(200,241,53,0.5)]"
                            : "bg-white/12"
                        )}
                      />
                    ))}
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* mini OS ticker */}
              <div className="mt-5 flex items-center gap-3 overflow-hidden rounded-2xl border border-white/[0.08] bg-black/30 p-3">
                <Plate code="BRA2E19" dark className="scale-90" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-bold text-white">
                    OS-0055 avançou → Em execução
                  </div>
                  <div className="text-[11.5px] text-white/45">Toyota Corolla · Box 07 · há 2 min</div>
                </div>
                <span className="rounded-full bg-[#c8f135] px-2.5 py-1 text-[11px] font-extrabold text-black">
                  LIVE
                </span>
              </div>
            </div>
          </motion.div>

          <div className="mt-6 flex items-center gap-4 text-[12.5px] text-white/40">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[#c8f135]" /> Sessões seguras · scrypt
            </span>
            <span className="flex items-center gap-1.5">
              <Fingerprint className="h-4 w-4 text-[#c8f135]" /> Multi-tenancy isolado
            </span>
            <span className="ml-auto flex items-center gap-1">
              <Star className="h-3.5 w-3.5 fill-[#c8f135] text-[#c8f135]" /> 4.9/5
            </span>
          </div>
        </div>
      </div>

      {/* RIGHT — login form (Light) */}
      <div className="relative flex flex-col justify-between bg-[#f8f9fc] text-slate-900">
        <div className="grid-bg-light absolute inset-0 opacity-40 pointer-events-none" />

        {/* Mobile top bar */}
        <div className="relative flex items-center justify-between p-6 lg:hidden z-10">
          <button
            type="button"
            onClick={handleBack}
            className="flex cursor-pointer items-center gap-2 text-[13.5px] font-semibold text-slate-500"
          >
            <span className="grid h-9 w-9 place-items-center rounded-full border border-slate-200 bg-white">
              <ArrowLeft className="h-4 w-4" />
            </span>
            Voltar
          </button>
          <Logo dark />
        </div>

        <div className="relative flex flex-1 items-center justify-center px-5 py-8 sm:px-10 z-10">
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="w-full max-w-[440px]"
          >
            {!done ? (
              <>
                <div className="hidden lg:block">
                  <Logo dark />
                </div>
                <h2 className="font-display mt-5 text-[30px] leading-tight font-extrabold tracking-tight sm:text-[34px]">
                  Acesse sua oficina
                </h2>
                <p className="mt-2 text-[14.5px] text-slate-500">
                  Bem-vindo de volta. Seu pátio, financeiro e pós-venda em um lugar só.
                </p>

                {errors.global && (
                  <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-[13px] font-semibold text-rose-700 animate-pop">
                    {errors.global}
                  </div>
                )}

                <button
                  type="button"
                  onClick={fillDemo}
                  disabled={loading}
                  className="mt-6 flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-[#9dc41a]/50 bg-[#c8f135]/15 px-5 py-3.5 text-left transition hover:border-[#9dc41a] hover:bg-[#c8f135]/25 disabled:opacity-50"
                >
                  <span className="flex items-center gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#0e1218]">
                      <Zap className="h-5 w-5 text-[#c8f135]" />
                    </span>
                    <span>
                      <span className="block text-[13.5px] font-extrabold">Entrar com dados demo</span>
                      <span className="block text-[12px] text-slate-500">
                        Oficina Central · sem compromisso
                      </span>
                    </span>
                  </span>
                  <ChevronRight className="h-5 w-5 text-slate-400" />
                </button>

                <div className="my-6 flex items-center gap-3 text-[12px] font-semibold text-slate-400">
                  <span className="h-px flex-1 bg-slate-200" />
                  OU CONTINUE COM E-MAIL
                  <span className="h-px flex-1 bg-slate-200" />
                </div>

                <form onSubmit={submit} className="space-y-4" noValidate>
                  <div>
                    <label className="mb-1.5 block text-[13px] font-bold text-slate-700">
                      E-mail corporativo
                    </label>
                    <div
                      className={cn(
                        "flex items-center gap-3 rounded-2xl border-2 bg-white px-4 transition",
                        errors.email
                          ? "border-rose-300"
                          : email
                          ? "border-slate-900"
                          : "border-slate-200 focus-within:border-slate-900"
                      )}
                    >
                      <Mail className="h-4.5 w-4.5 shrink-0 text-slate-400" />
                      <input
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        type="email"
                        placeholder="voce@suaoficina.com.br"
                        className="w-full bg-transparent py-3.5 text-[14.5px] font-medium outline-none placeholder:text-slate-400"
                      />
                      {email && !errors.email && <Check className="h-4 w-4 text-emerald-500" />}
                    </div>
                    {errors.email && (
                      <div className="mt-1.5 text-[12.5px] font-semibold text-rose-500">
                        {errors.email}
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="block text-[13px] font-bold text-slate-700">Senha</label>
                      <button
                        type="button"
                        onClick={() => toast("Link de redefinição enviado para o e-mail")}
                        className="cursor-pointer text-[12.5px] font-bold text-slate-500 hover:text-slate-900"
                      >
                        Esqueci a senha
                      </button>
                    </div>
                    <div
                      className={cn(
                        "flex items-center gap-3 rounded-2xl border-2 bg-white px-4 transition",
                        errors.pass
                          ? "border-rose-300"
                          : pass
                          ? "border-slate-900"
                          : "border-slate-200 focus-within:border-slate-900"
                      )}
                    >
                      <Lock className="h-4.5 w-4.5 shrink-0 text-slate-400" />
                      <input
                        value={pass}
                        onChange={(e) => setPass(e.target.value)}
                        type={show ? "text" : "password"}
                        placeholder="••••••••"
                        className="w-full bg-transparent py-3.5 text-[14.5px] font-medium outline-none placeholder:text-slate-400"
                      />
                      <button
                        type="button"
                        onClick={() => setShow(!show)}
                        className="cursor-pointer text-slate-400 hover:text-slate-700"
                      >
                        {show ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                      </button>
                    </div>
                    {errors.pass && (
                      <div className="mt-1.5 text-[12.5px] font-semibold text-rose-500">
                        {errors.pass}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setRemember(!remember)}
                      className="flex cursor-pointer items-center gap-2.5"
                    >
                      <span
                        className={cn(
                          "relative h-6 w-11 rounded-full transition-colors",
                          remember ? "bg-[#0e1218]" : "bg-slate-300"
                        )}
                      >
                        <span
                          className={cn(
                            "toggle-dot absolute top-0.5 left-0.5 h-5 w-5 rounded-full",
                            remember ? "translate-x-5 bg-[#c8f135]" : "translate-x-0 bg-white"
                          )}
                        />
                      </span>
                      <span className="text-[13px] font-semibold text-slate-600">
                        Manter conectado
                      </span>
                    </button>
                    <span className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-400">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Conexão segura
                    </span>
                  </div>

                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    disabled={loading}
                    className="relative flex w-full cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-2xl bg-[#0e1218] py-4 font-display text-[15px] font-extrabold text-white transition hover:shadow-xl disabled:opacity-90"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin text-[#c8f135]" />
                        Verificando credenciais…
                      </>
                    ) : (
                      <>
                        Entrar na minha oficina <span className="text-[#c8f135]">→</span>
                      </>
                    )}
                  </motion.button>
                </form>

                <div className="mt-6 text-center text-[13.5px] text-slate-500">
                  Ainda não tem conta?{" "}
                  <button
                    type="button"
                    onClick={() => toast("Cadastro iniciado — 14 dias grátis")}
                    className="cursor-pointer font-extrabold text-slate-900 underline decoration-[#9dc41a] decoration-2 underline-offset-4"
                  >
                    Criar conta grátis
                  </button>
                </div>
                <div className="mt-6 flex items-center justify-center gap-5 text-[11.5px] font-medium text-slate-400">
                  <span>Termos</span>
                  <span>Privacidade</span>
                  <span>Suporte</span>
                  <span className="flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> 99,9% uptime
                  </span>
                </div>
              </>
            ) : (
              <motion.div
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                className="rounded-[28px] border border-slate-200 bg-white p-10 text-center shadow-xl"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 200, damping: 14, delay: 0.1 }}
                  className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-[#c8f135] shadow-[0_0_40px_rgba(200,241,53,0.5)]"
                >
                  <Check className="h-9 w-9 text-black" strokeWidth={3} />
                </motion.div>
                <h2 className="font-display mt-6 text-[26px] font-extrabold">Login realizado!</h2>
                <p className="mt-2 text-[14px] text-slate-500">
                  Redirecionando para o painel da <b>Oficina Central</b>…<br />
                  9 OS ativas te esperando no pátio.
                </p>
                <div className="mx-auto mt-6 h-1.5 w-full max-w-[240px] overflow-hidden rounded-full bg-slate-100">
                  <motion.div
                    initial={{ width: "0%" }}
                    animate={{ width: "100%" }}
                    transition={{ duration: 1.5 }}
                    className="h-full rounded-full bg-[#9dc41a]"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleBack}
                  className="mt-6 w-full cursor-pointer rounded-2xl bg-[#0e1218] py-3.5 font-display text-[14px] font-bold text-[#c8f135]"
                >
                  Voltar e explorar a demo
                </button>
              </motion.div>
            )}
          </motion.div>
        </div>
      </div>
      <Toast message={toastMsg} show={showToast} />
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#060709] animate-pulse" />}>
      <LoginFormInner />
    </Suspense>
  );
}
