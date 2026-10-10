"use client";

import { Suspense, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import { loginAction, quickDemoLoginAction } from "@/actions/auth";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await loginAction({ email, password });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push(callbackUrl);
      router.refresh();
    });
  }

  function handleQuickDemo() {
    setError(null);
    startTransition(async () => {
      const res = await quickDemoLoginAction();
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push(callbackUrl);
      router.refresh();
    });
  }

  return (
    <div className="bg-[#14151b] py-8 px-6 sm:px-10 shadow-2xl rounded-3xl border border-white/10 backdrop-blur-xl">
      {error && (
        <div className="mb-5 flex items-start gap-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 p-3.5 text-xs font-semibold text-rose-300 animate-pop">
          <AlertCircle className="size-4 shrink-0 text-rose-400 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-stone-300 uppercase tracking-wider mb-1.5">
            E-mail de Acesso
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-stone-400">
              <Mail className="size-4" />
            </div>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu.email@oficina.com.br"
              className="w-full rounded-2xl bg-white/5 border border-white/10 pl-10 pr-4 py-3 text-sm text-white placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-[#cbf348] focus:border-transparent transition-all"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-stone-300 uppercase tracking-wider mb-1.5">
            Senha
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-stone-400">
              <Lock className="size-4" />
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-2xl bg-white/5 border border-white/10 pl-10 pr-4 py-3 text-sm text-white placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-[#cbf348] focus:border-transparent transition-all"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={pending}
          className="w-full mt-2 flex items-center justify-center gap-2 rounded-2xl bg-[#cbf348] py-3.5 text-sm font-extrabold text-[#14151b] shadow-lg shadow-[#cbf348]/20 hover:brightness-105 active:scale-[0.99] transition-all disabled:opacity-50"
        >
          <span>{pending ? "Autenticando..." : "Entrar no Sistema"}</span>
          <ArrowRight className="size-4 stroke-[3]" />
        </button>
      </form>

      {/* Divisor */}
      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-white/10" />
        </div>
        <div className="relative flex justify-center text-[10px] uppercase tracking-widest">
          <span className="bg-[#14151b] px-3 text-stone-500 font-bold">Ou Acesso Rápido</span>
        </div>
      </div>

      {/* Botão de Demonstração em 1 Clique */}
      <button
        type="button"
        onClick={handleQuickDemo}
        disabled={pending}
        className="w-full flex items-center justify-center gap-2.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/15 py-3 text-xs font-bold text-stone-200 transition-all hover:border-[#cbf348]/50 group"
      >
        <Sparkles className="size-4 text-[#cbf348] transition-transform group-hover:scale-110" />
        <span>1-Clique Demo: Entrar como Administrador</span>
      </button>

      <div className="mt-6 pt-5 border-t border-white/10 flex items-center justify-between text-[11px] text-stone-400">
        <span className="flex items-center gap-1.5">
          <ShieldCheck className="size-3.5 text-emerald-400" />
          Sessão Criptografada
        </span>
        <span className="flex items-center gap-1.5">
          <CheckCircle2 className="size-3.5 text-[#cbf348]" />
          Multi-Oficina Ativo
        </span>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-[#0d0e12] text-white flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden font-sans select-none">
      {/* Luzes de ambientação decorativas de fundo */}
      <div className="absolute top-[-10%] left-[-10%] size-96 rounded-full bg-[#cbf348]/10 blur-[130px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] size-96 rounded-full bg-emerald-500/10 blur-[140px] pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 text-center">
        {/* Brand Lockup */}
        <div className="inline-flex items-center justify-center gap-2.5 px-4 py-2 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md mb-6 shadow-2xl">
          <div className="size-9 rounded-xl bg-[#cbf348] text-[#14151b] grid place-items-center shadow-md">
            <Wrench className="size-5 stroke-[2.5]" />
          </div>
          <div className="text-left">
            <h1 className="text-base font-extrabold tracking-tight text-white leading-none">MECORA</h1>
            <p className="text-[10px] uppercase font-bold tracking-widest text-[#cbf348]">Oficina & Gestão</p>
          </div>
        </div>

        <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
          Acesse a sua Oficina
        </h2>
        <p className="mt-2 text-xs sm:text-sm text-stone-400">
          Painel restrito de recepção, pátio Kanban e controle financeiro.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <Suspense fallback={<div className="h-96 rounded-3xl bg-[#14151b] animate-pulse" />}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
