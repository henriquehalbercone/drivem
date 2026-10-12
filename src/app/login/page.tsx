"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Suspense, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Eye,
  EyeOff,
  Fingerprint,
  HelpCircle,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
  User,
  Wrench,
  Zap,
} from "lucide-react";
import { loginAction, registerAction } from "@/actions/auth";
import { Toast } from "@/components/landing/ui";
import { cn } from "@/components/landing/cn";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/";

  // Modo ativo: 'login' | 'register'
  const [mode, setMode] = useState<"login" | "register">("login");

  // Etapa do cadastro guiado (1: Oficina, 2: Responsável, 3: Senha e Acesso)
  const [regStep, setRegStep] = useState<1 | 2 | 3>(1);

  // Estados de Login
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(true);

  // Estados de Cadastro Passo a Passo
  const [workshopName, setWorkshopName] = useState("");
  const [workshopPhone, setWorkshopPhone] = useState("");
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [userPassword, setUserPassword] = useState("");
  const [showUserPass, setShowUserPass] = useState(false);

  // Estados de Carregamento e Feedback
  const [loading, setLoading] = useState(false);
  const [doneMsg, setDoneMsg] = useState<{ title: string; desc: string } | null>(null);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const [toastMsg, setToastMsg] = useState("");
  const [showToast, setShowToast] = useState(false);
  const [, startTransition] = useTransition();

  const toast = (m: string) => {
    setToastMsg(m);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2600);
  };

  const handleBack = () => {
    router.push("/");
  };

  // Submissão do Login
  const handleLogin = (e?: React.FormEvent) => {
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
      setDoneMsg({
        title: "Login realizado com sucesso!",
        desc: "Entrando no painel operacional da sua oficina...",
      });
      setTimeout(() => {
        window.location.href = callbackUrl;
      }, 1000);
    });
  };

  // Validação da Etapa 1 do Cadastro (Dados da Oficina)
  const handleNextStep1 = () => {
    const errs: typeof errors = {};
    if (!workshopName.trim() || workshopName.trim().length < 2) {
      errs.workshopName = "Por favor, digite o nome da sua oficina.";
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setErrors({});
    setRegStep(2);
  };

  // Validação da Etapa 2 do Cadastro (Responsável e Contato)
  const handleNextStep2 = () => {
    const errs: typeof errors = {};
    if (!userName.trim() || userName.trim().length < 2) {
      errs.userName = "Informe seu nome completo.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(userEmail)) {
      errs.userEmail = "Informe um e-mail válido para acessar o sistema.";
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setErrors({});
    setRegStep(3);
  };

  // Conclusão do Cadastro (Criação de Conta)
  const handleRegister = (e?: React.FormEvent) => {
    e?.preventDefault();
    const errs: typeof errors = {};
    if (userPassword.length < 6) {
      errs.userPassword = "Crie uma senha de no mínimo 6 dígitos.";
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    setErrors({});

    startTransition(async () => {
      const res = await registerAction({
        workshopName,
        userName,
        email: userEmail,
        password: userPassword,
        phone: workshopPhone,
      });

      if (!res.ok) {
        setLoading(false);
        setErrors({ global: res.error || "Não foi possível criar sua conta. Tente novamente." });
        return;
      }

      setLoading(false);
      setDoneMsg({
        title: `Bem-vindo ao Drivem, ${userName.split(" ")[0]}!`,
        desc: `Sua oficina "${workshopName}" foi criada com sucesso. Redirecionando...`,
      });
      setTimeout(() => {
        window.location.href = callbackUrl;
      }, 1400);
    });
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      {/* LEFT — Brand & Benefícios (Fundo Escuro Premium) */}
      <div className="noise relative hidden overflow-hidden bg-[#060709] lg:flex lg:flex-col justify-between p-10 z-10">
        <div className="grid-bg absolute inset-0 [mask-image:radial-gradient(ellipse_80%_70%_at_30%_20%,black,transparent)]" />
        <div className="absolute top-[-140px] left-[-100px] h-[450px] w-[500px] rounded-full bg-[#ccff00]/[0.10] blur-[140px]" />
        <div className="absolute right-[-100px] bottom-[-100px] h-[400px] w-[450px] rounded-full bg-emerald-600/[0.12] blur-[140px]" />

        {/* Topo Esquerdo */}
        <div className="relative flex items-center justify-between z-10">
          <button
            type="button"
            onClick={handleBack}
            className="flex cursor-pointer items-center gap-2 text-[13.5px] font-semibold text-white/60 transition hover:text-white"
          >
            <span className="grid h-9 w-9 place-items-center rounded-full border border-white/12 bg-white/[0.04]">
              <ArrowLeft className="h-4 w-4" />
            </span>
            Voltar ao site
          </button>

          {/* Logo oficial do Drivem no topo */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-dark.png"
            alt="Drivem — Gestão Inteligente Para Oficinas Mecânicas"
            className="h-10 w-auto object-contain"
          />
        </div>

        {/* Conteúdo Central Explicativo (Foco em quebrar barreira do Excel) */}
        <div className="relative z-10 my-auto py-10 max-w-[460px]">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#ccff00]/25 bg-[#ccff00]/[0.08] px-4 py-1.5 text-[12px] font-bold tracking-[0.14em] text-[#ccff00] uppercase">
            <span className="h-2 w-2 animate-pulse-dot rounded-full bg-[#ccff00]" />
            Adeus Planilhas Complicadas
          </div>

          <h1 className="font-display mt-6 text-[36px] font-extrabold leading-[1.1] tracking-tight text-white">
            Tudo o que a sua oficina precisa em poucos cliques.
          </h1>

          <p className="mt-4 text-[15px] leading-relaxed text-white/60">
            Criado pensando no dia a dia real do mecânico e do balcão: sem termos difíceis, sem telas confusas e muito mais rápido do que preencher planilhas.
          </p>

          <div className="mt-8 space-y-3.5">
            {[
              {
                t: "Orçamentos e OS prontas em 1 minuto",
                d: "Sem digitar tudo do zero. Escolha o serviço, coloque as peças e pronto.",
              },
              {
                t: "Fotos das avarias pelo próprio celular",
                d: "Proteja sua oficina registrando o estado do carro na entrada.",
              },
              {
                t: "Envio de aprovação no WhatsApp com 1 clique",
                d: "Seu cliente aprova pelo celular sem precisar ir até a oficina.",
              },
            ].map((item, idx) => (
              <div key={idx} className="flex items-start gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3.5">
                <div className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#ccff00]/20 text-[#ccff00] mt-0.5">
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                </div>
                <div>
                  <h4 className="text-[13.5px] font-bold text-white">{item.t}</h4>
                  <p className="text-[12px] text-white/50">{item.d}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Rodapé Esquerdo */}
        <div className="relative z-10 flex items-center justify-between text-[12.5px] text-white/40 pt-4 border-t border-white/[0.08]">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#ccff00]" /> Seus dados seguros na nuvem
          </span>
          <span className="flex items-center gap-1.5">
            <Star className="h-3.5 w-3.5 fill-[#ccff00] text-[#ccff00]" /> Feito para oficinas do Brasil
          </span>
        </div>
      </div>

      {/* RIGHT — Painel de Acesso (Login / Cadastro Guiado) */}
      <div className="relative flex flex-col justify-between bg-[#f8f9fc] text-slate-900 p-6 sm:p-10">
        <div className="grid-bg-light absolute inset-0 opacity-40 pointer-events-none" />

        {/* Topo Mobile */}
        <div className="relative flex items-center justify-between lg:hidden z-10 pb-6 border-b border-slate-200">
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

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-light.png"
            alt="Drivem"
            className="h-8 w-auto object-contain"
          />
        </div>

        {/* Bloco Central do Formulário */}
        <div className="relative flex flex-1 items-center justify-center py-8 z-10">
          <div className="w-full max-w-[440px]">
            {doneMsg ? (
              /* Tela de Sucesso */
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="rounded-3xl border border-slate-200 bg-white p-8 sm:p-10 text-center shadow-xl"
              >
                <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-[#ccff00] shadow-[0_0_40px_rgba(204,255,0,0.4)]">
                  <Check className="h-10 w-10 text-[#0e1218]" strokeWidth={3} />
                </div>
                <h2 className="font-display mt-6 text-[24px] font-extrabold text-[#0e1218]">
                  {doneMsg.title}
                </h2>
                <p className="mt-2.5 text-[14px] leading-relaxed text-slate-500">
                  {doneMsg.desc}
                </p>
                <div className="mx-auto mt-6 h-1.5 w-full max-w-[200px] overflow-hidden rounded-full bg-slate-100">
                  <motion.div
                    initial={{ width: "0%" }}
                    animate={{ width: "100%" }}
                    transition={{ duration: 1.2 }}
                    className="h-full rounded-full bg-[#ccff00]"
                  />
                </div>
              </motion.div>
            ) : (
              <>
                {/* Seletor Claro: Já tenho conta vs. Criar nova conta */}
                <div className="mb-6 flex rounded-2xl bg-slate-200/70 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMode("login");
                      setErrors({});
                    }}
                    className={cn(
                      "flex-1 py-2.5 text-center text-[13.5px] font-bold rounded-xl transition-all cursor-pointer",
                      mode === "login"
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    )}
                  >
                    Já tenho conta
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("register");
                      setRegStep(1);
                      setErrors({});
                    }}
                    className={cn(
                      "flex-1 py-2.5 text-center text-[13.5px] font-bold rounded-xl transition-all cursor-pointer",
                      mode === "register"
                        ? "bg-[#0e1218] text-[#ccff00] shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    )}
                  >
                    Criar conta da oficina
                  </button>
                </div>

                {errors.global && (
                  <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-[13px] font-semibold text-rose-700 animate-pop">
                    {errors.global}
                  </div>
                )}

                {/* ----------------- MODO 1: LOGIN ----------------- */}
                {mode === "login" ? (
                  <motion.div
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <h2 className="font-display text-[28px] sm:text-[32px] font-extrabold tracking-tight text-slate-900">
                      Acesse sua oficina
                    </h2>
                    <p className="mt-1.5 text-[14px] text-slate-500">
                      Entre com o e-mail e senha cadastrados para abrir seu painel.
                    </p>

                    <form onSubmit={handleLogin} className="mt-6 space-y-4" noValidate>
                      <div>
                        <label className="mb-1.5 block text-[13px] font-bold text-slate-700">
                          Seu e-mail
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
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="exemplo@suaoficina.com.br"
                            className="h-12 w-full bg-transparent text-[14px] font-medium text-slate-900 outline-none placeholder:text-slate-400"
                          />
                        </div>
                        {errors.email && (
                          <p className="mt-1 text-[12px] font-semibold text-rose-600">
                            {errors.email}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="mb-1.5 block text-[13px] font-bold text-slate-700">
                          Sua senha
                        </label>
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
                            type={showPass ? "text" : "password"}
                            value={pass}
                            onChange={(e) => setPass(e.target.value)}
                            placeholder="Digite sua senha"
                            className="h-12 w-full bg-transparent text-[14px] font-medium text-slate-900 outline-none placeholder:text-slate-400"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPass(!showPass)}
                            className="text-slate-400 hover:text-slate-600"
                          >
                            {showPass ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                          </button>
                        </div>
                        {errors.pass && (
                          <p className="mt-1 text-[12px] font-semibold text-rose-600">
                            {errors.pass}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <label className="flex items-center gap-2 text-[13px] font-medium text-slate-600 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={remember}
                            onChange={(e) => setRemember(e.target.checked)}
                            className="size-4 rounded border-slate-300 text-slate-900 focus:ring-0"
                          />
                          Lembrar neste computador
                        </label>
                        <button
                          type="button"
                          onClick={() => toast("Solicite a redefinição pelo suporte")}
                          className="text-[12.5px] font-semibold text-slate-500 hover:text-slate-900"
                        >
                          Esqueceu a senha?
                        </button>
                      </div>

                      <button
                        type="submit"
                        disabled={loading}
                        className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#0e1218] py-4 font-display text-[15px] font-extrabold text-[#ccff00] transition hover:shadow-lg disabled:opacity-80"
                      >
                        {loading ? (
                          <>
                            <Loader2 className="h-5 w-5 animate-spin text-[#ccff00]" />
                            Conectando à sua oficina…
                          </>
                        ) : (
                          <>
                            Entrar no sistema <ArrowRight className="h-4 w-4" />
                          </>
                        )}
                      </button>
                    </form>
                  </motion.div>
                ) : (
                  /* ----------------- MODO 2: CADASTRO PASSO A PASSO (GUIADO) ----------------- */
                  <motion.div
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    {/* Barra de Progresso das Etapas */}
                    <div className="mb-6">
                      <div className="flex items-center justify-between text-[12px] font-bold text-slate-500 mb-2">
                        <span>ETAPA {regStep} DE 3</span>
                        <span className="text-slate-800">
                          {regStep === 1 && "1. Dados da Oficina"}
                          {regStep === 2 && "2. Responsável"}
                          {regStep === 3 && "3. Senha de Acesso"}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="h-2 rounded-full bg-[#ccff00]" />
                        <div className={cn("h-2 rounded-full transition-colors", regStep >= 2 ? "bg-[#ccff00]" : "bg-slate-200")} />
                        <div className={cn("h-2 rounded-full transition-colors", regStep === 3 ? "bg-[#ccff00]" : "bg-slate-200")} />
                      </div>
                    </div>

                    {/* ETAPA 1: O NOME DA OFICINA */}
                    {regStep === 1 && (
                      <motion.div
                        key="step1"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="space-y-4"
                      >
                        <div>
                          <h2 className="font-display text-[26px] font-extrabold text-slate-900">
                            Qual é o nome da sua oficina?
                          </h2>
                          <p className="mt-1 text-[13.5px] text-slate-500">
                            É o nome que vai sair impresso nos orçamentos e mensagens para seus clientes.
                          </p>
                        </div>

                        <div>
                          <label className="mb-1.5 block text-[13px] font-bold text-slate-700">
                            Nome da Oficina Mecânica
                          </label>
                          <div
                            className={cn(
                              "flex items-center gap-3 rounded-2xl border-2 bg-white px-4 transition",
                              errors.workshopName ? "border-rose-300" : "border-slate-200 focus-within:border-slate-900"
                            )}
                          >
                            <Building2 className="h-5 w-5 shrink-0 text-slate-400" />
                            <input
                              type="text"
                              autoFocus
                              value={workshopName}
                              onChange={(e) => setWorkshopName(e.target.value)}
                              placeholder="Ex: Auto Mecânica Modelo, Mecânica do Carlos…"
                              className="h-12 w-full bg-transparent text-[14px] font-semibold text-slate-900 outline-none placeholder:text-slate-400"
                            />
                          </div>
                          {errors.workshopName && (
                            <p className="mt-1 text-[12px] font-semibold text-rose-600">
                              {errors.workshopName}
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="mb-1.5 block text-[13px] font-bold text-slate-700">
                            WhatsApp ou Telefone da oficina <span className="font-normal text-slate-400">(opcional)</span>
                          </label>
                          <div className="flex items-center gap-3 rounded-2xl border-2 border-slate-200 bg-white px-4 focus-within:border-slate-900">
                            <Phone className="h-4.5 w-4.5 shrink-0 text-slate-400" />
                            <input
                              type="tel"
                              value={workshopPhone}
                              onChange={(e) => setWorkshopPhone(e.target.value)}
                              placeholder="(11) 98765-4321"
                              className="h-12 w-full bg-transparent text-[14px] font-medium text-slate-900 outline-none placeholder:text-slate-400"
                            />
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={handleNextStep1}
                          className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#0e1218] py-4 font-display text-[15px] font-extrabold text-[#ccff00] hover:shadow-lg"
                        >
                          Continuar para próximo passo <ArrowRight className="h-4 w-4" />
                        </button>
                      </motion.div>
                    )}

                    {/* ETAPA 2: DADOS DO RESPONSÁVEL */}
                    {regStep === 2 && (
                      <motion.div
                        key="step2"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="space-y-4"
                      >
                        <div>
                          <h2 className="font-display text-[26px] font-extrabold text-slate-900">
                            Quem é o responsável?
                          </h2>
                          <p className="mt-1 text-[13.5px] text-slate-500">
                            Informe seu nome e o e-mail que você usará para entrar no Drivem.
                          </p>
                        </div>

                        <div>
                          <label className="mb-1.5 block text-[13px] font-bold text-slate-700">
                            Seu Nome Completo
                          </label>
                          <div
                            className={cn(
                              "flex items-center gap-3 rounded-2xl border-2 bg-white px-4 transition",
                              errors.userName ? "border-rose-300" : "border-slate-200 focus-within:border-slate-900"
                            )}
                          >
                            <User className="h-5 w-5 shrink-0 text-slate-400" />
                            <input
                              type="text"
                              autoFocus
                              value={userName}
                              onChange={(e) => setUserName(e.target.value)}
                              placeholder="Ex: Carlos Eduardo Silva"
                              className="h-12 w-full bg-transparent text-[14px] font-semibold text-slate-900 outline-none placeholder:text-slate-400"
                            />
                          </div>
                          {errors.userName && (
                            <p className="mt-1 text-[12px] font-semibold text-rose-600">
                              {errors.userName}
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="mb-1.5 block text-[13px] font-bold text-slate-700">
                            Seu E-mail de Acesso
                          </label>
                          <div
                            className={cn(
                              "flex items-center gap-3 rounded-2xl border-2 bg-white px-4 transition",
                              errors.userEmail ? "border-rose-300" : "border-slate-200 focus-within:border-slate-900"
                            )}
                          >
                            <Mail className="h-5 w-5 shrink-0 text-slate-400" />
                            <input
                              type="email"
                              value={userEmail}
                              onChange={(e) => setUserEmail(e.target.value)}
                              placeholder="carlos@gmail.com ou contato@oficina.com.br"
                              className="h-12 w-full bg-transparent text-[14px] font-medium text-slate-900 outline-none placeholder:text-slate-400"
                            />
                          </div>
                          {errors.userEmail && (
                            <p className="mt-1 text-[12px] font-semibold text-rose-600">
                              {errors.userEmail}
                            </p>
                          )}
                        </div>

                        <div className="flex gap-3 pt-2">
                          <button
                            type="button"
                            onClick={() => setRegStep(1)}
                            className="flex-1 cursor-pointer rounded-2xl border border-slate-300 bg-white py-3.5 font-display text-[14px] font-bold text-slate-700 hover:bg-slate-50"
                          >
                            Voltar
                          </button>
                          <button
                            type="button"
                            onClick={handleNextStep2}
                            className="flex-[2] cursor-pointer rounded-2xl bg-[#0e1218] py-3.5 font-display text-[14px] font-extrabold text-[#ccff00] hover:shadow-lg flex items-center justify-center gap-2"
                          >
                            Ir para a Senha <ArrowRight className="h-4 w-4" />
                          </button>
                        </div>
                      </motion.div>
                    )}

                    {/* ETAPA 3: DEFINIÇÃO DE SENHA E FINALIZAÇÃO */}
                    {regStep === 3 && (
                      <motion.div
                        key="step3"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="space-y-4"
                      >
                        <div>
                          <h2 className="font-display text-[26px] font-extrabold text-slate-900">
                            Crie sua senha de acesso
                          </h2>
                          <p className="mt-1 text-[13.5px] text-slate-500">
                            Guarde essa senha com carinho. Ela protege todas as informações da sua oficina.
                          </p>
                        </div>

                        <div>
                          <label className="mb-1.5 block text-[13px] font-bold text-slate-700">
                            Senha de Acesso
                          </label>
                          <div
                            className={cn(
                              "flex items-center gap-3 rounded-2xl border-2 bg-white px-4 transition",
                              errors.userPassword ? "border-rose-300" : "border-slate-200 focus-within:border-slate-900"
                            )}
                          >
                            <Lock className="h-5 w-5 shrink-0 text-slate-400" />
                            <input
                              type={showUserPass ? "text" : "password"}
                              autoFocus
                              value={userPassword}
                              onChange={(e) => setUserPassword(e.target.value)}
                              placeholder="No mínimo 6 dígitos (letras ou números)"
                              className="h-12 w-full bg-transparent text-[14px] font-semibold text-slate-900 outline-none placeholder:text-slate-400"
                            />
                            <button
                              type="button"
                              onClick={() => setShowUserPass(!showUserPass)}
                              className="text-slate-400 hover:text-slate-600"
                            >
                              {showUserPass ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                            </button>
                          </div>
                          {errors.userPassword && (
                            <p className="mt-1 text-[12px] font-semibold text-rose-600">
                              {errors.userPassword}
                            </p>
                          )}
                        </div>

                        {/* Resumo visual do que será criado */}
                        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 text-[13px] text-emerald-900">
                          <p className="font-bold flex items-center gap-1.5 text-emerald-800">
                            <Sparkles className="h-4 w-4 text-emerald-600" /> Tudo pronto para começar:
                          </p>
                          <ul className="mt-2 space-y-1 text-[12.5px] text-emerald-800/80">
                            <li>• Oficina: <b>{workshopName}</b></li>
                            <li>• Usuário: <b>{userName}</b> ({userEmail})</li>
                            <li>• Serviços básicos (troca de óleo, revisão) já pré-configurados</li>
                          </ul>
                        </div>

                        <div className="flex gap-3 pt-2">
                          <button
                            type="button"
                            onClick={() => setRegStep(2)}
                            disabled={loading}
                            className="flex-1 cursor-pointer rounded-2xl border border-slate-300 bg-white py-4 font-display text-[14px] font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                          >
                            Voltar
                          </button>
                          <button
                            type="button"
                            onClick={handleRegister}
                            disabled={loading}
                            className="flex-[2] cursor-pointer rounded-2xl bg-[#0e1218] py-4 font-display text-[15px] font-extrabold text-[#ccff00] hover:shadow-xl flex items-center justify-center gap-2 disabled:opacity-80"
                          >
                            {loading ? (
                              <>
                                <Loader2 className="h-5 w-5 animate-spin text-[#ccff00]" />
                                Criando sua oficina…
                              </>
                            ) : (
                              <>
                                Concluir e Abrir Oficina <Check className="h-4.5 w-4.5" strokeWidth={3} />
                              </>
                            )}
                          </button>
                        </div>

                        <p className="mt-4 text-center text-[11.5px] text-slate-500 leading-relaxed">
                          Ao criar sua oficina, você concorda com os{" "}
                          <Link href="/termos" target="_blank" className="font-semibold text-slate-800 underline hover:text-black">
                            Termos de Uso
                          </Link>{" "}
                          e com a{" "}
                          <Link href="/privacidade" target="_blank" className="font-semibold text-slate-800 underline hover:text-black">
                            Política de Privacidade
                          </Link>{" "}
                          (LGPD).
                        </p>
                      </motion.div>
                    )}
                  </motion.div>
                )}

                {/* Rodapé de Ajuda e Suporte */}
                <div className="mt-8 border-t border-slate-200/80 pt-5 text-center">
                  <p className="text-[12.5px] text-slate-500">
                    Dúvidas ou precisa de ajuda para começar?{" "}
                    <button
                      type="button"
                      onClick={() => toast("Nosso time de suporte está disponível no WhatsApp.")}
                      className="font-bold text-slate-900 hover:underline cursor-pointer"
                    >
                      Falar com suporte
                    </button>
                  </p>
                </div>
              </>
            )}
          </div>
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
