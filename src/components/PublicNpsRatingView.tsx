"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Heart,
  MessageCircle,
  ShieldCheck,
  Smile,
  Sparkles,
  Star,
  ThumbsUp,
  Wrench,
} from "lucide-react";
import { submitPublicRating } from "@/actions/public";
import { formatPlate, whatsappUrl } from "@/lib/format";
import type { WorkshopConfig } from "@/lib/workshop";

type PublicNpsProps = {
  order: {
    id: number;
    publicToken: string;
    customerName: string;
    brand: string;
    model: string;
    plate: string;
    workshopName?: string;
  };
  workshop: WorkshopConfig;
};

export function PublicNpsRatingView({ order, workshop }: PublicNpsProps) {
  const [rating, setRating] = useState<number | null>(null);
  const [feedback, setFeedback] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (rating === null) {
      setError("Por favor, selecione uma nota de 0 a 10.");
      return;
    }
    setError(null);

    startTransition(async () => {
      const res = await submitPublicRating(order.publicToken, rating, feedback);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSubmitted(true);
    });
  }

  function getRatingTone(n: number) {
    if (n >= 9) return "bg-emerald-500 text-[#14151b] border-emerald-400 font-black shadow-lg shadow-emerald-500/30 scale-105";
    if (n >= 7) return "bg-amber-400 text-[#14151b] border-amber-300 font-black shadow-lg shadow-amber-400/30 scale-105";
    return "bg-rose-500 text-white border-rose-400 font-black shadow-lg shadow-rose-500/30 scale-105";
  }

  function getRatingLabel(n: number | null) {
    if (n === null) return "Selecione uma nota de 0 a 10";
    if (n === 10) return "Excelente! Encantado com o serviço 🎉";
    if (n === 9) return "Muito bom! Excelente atendimento ✨";
    if (n === 8) return "Bom serviço, atendeu às expectativas 👍";
    if (n === 7) return "Razoável, alguns pontos a melhorar 🙂";
    if (n >= 5) return "Neutro ou regular 😐";
    return "Insatisfeito com o serviço ⚠️";
  }

  return (
    <div className="min-h-screen bg-[#0d0e12] text-white flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden font-sans select-none">
      {/* Luzes de ambientação decorativas de fundo */}
      <div className="absolute top-[-10%] left-[-10%] size-96 rounded-full bg-[#cbf348]/10 blur-[130px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] size-96 rounded-full bg-emerald-500/10 blur-[140px] pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-xl relative z-10 text-center">
        {/* Brand Lockup */}
        <div className="inline-flex items-center justify-center gap-2.5 px-4 py-2 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md mb-6 shadow-2xl">
          <div className="size-9 rounded-xl bg-[#cbf348] text-[#14151b] grid place-items-center shadow-md">
            <Wrench className="size-5 stroke-[2.5]" />
          </div>
          <div className="text-left">
            <h1 className="text-base font-extrabold tracking-tight text-white leading-none">
              {workshop.name}
            </h1>
            <p className="text-[10px] uppercase font-bold tracking-widest text-[#cbf348]">
              Pesquisa de Satisfação & Qualidade
            </p>
          </div>
        </div>

        <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
          Sua opinião move a nossa oficina
        </h2>
        <p className="mt-2 text-xs sm:text-sm text-stone-400">
          Olá, <strong className="text-white">{order.customerName}</strong>! Queremos saber como foi o atendimento do seu{" "}
          <strong className="text-white">{order.brand} {order.model}</strong> ({formatPlate(order.plate)}).
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-xl relative z-10">
        <div className="bg-[#14151b] py-8 px-6 sm:px-10 shadow-2xl rounded-3xl border border-white/10 backdrop-blur-xl">
          {submitted ? (
            <div className="text-center py-6 animate-fade-in">
              <div className="size-16 rounded-full bg-emerald-500/20 text-emerald-400 grid place-items-center mx-auto mb-4 border border-emerald-500/30">
                <Heart className="size-8 fill-emerald-400" />
              </div>

              <h3 className="text-xl sm:text-2xl font-black text-white">Muito obrigado pelo seu feedback!</h3>
              <p className="mt-2 text-sm text-stone-300 max-w-md mx-auto">
                Sua resposta foi registrada com sucesso e ajuda a equipe técnica da <strong className="text-white">{workshop.name}</strong> a aprimorar cada detalhe dos nossos serviços.
              </p>

              <div className="mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-center gap-3">
                <a
                  href={whatsappUrl(
                    workshop.phone,
                    `Olá! Acabei de enviar minha avaliação sobre o serviço no meu ${order.model} (${order.plate}). Muito obrigado!`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-6 py-3.5 text-xs font-black text-[#14151b] hover:brightness-105 transition-all shadow-lg shadow-emerald-500/20"
                >
                  <MessageCircle className="size-4" />
                  <span>Falar com a Oficina no WhatsApp</span>
                </a>

                <Link
                  href={`/rastreio/${order.publicToken}`}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-white/5 border border-white/10 px-6 py-3.5 text-xs font-bold text-stone-300 hover:text-white hover:bg-white/10 transition-all"
                >
                  <span>Ver Rastreio do Veículo</span>
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="rounded-2xl bg-rose-500/10 border border-rose-500/20 p-3.5 text-xs font-semibold text-rose-300 animate-pop">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-stone-300 uppercase tracking-wider text-center mb-3">
                  Em uma escala de 0 a 10, qual a probabilidade de recomendar nossa oficina?
                </label>

                {/* Régua de notas de 0 a 10 */}
                <div className="grid grid-cols-11 gap-1 sm:gap-1.5">
                  {Array.from({ length: 11 }, (_, i) => i).map((n) => {
                    const isSelected = rating === n;
                    return (
                      <button
                        key={n}
                        type="button"
                        onClick={() => {
                          setRating(n);
                          setError(null);
                        }}
                        className={`h-11 sm:h-12 rounded-xl text-xs sm:text-sm font-bold transition-all border ${
                          isSelected
                            ? getRatingTone(n)
                            : "bg-white/5 text-stone-300 border-white/10 hover:border-white/20 hover:bg-white/10"
                        }`}
                      >
                        {n}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between text-[11px] font-bold text-stone-400 mt-2 px-1">
                  <span>0 - Jamais indicaria</span>
                  <span className="text-[#cbf348] text-xs font-black">{getRatingLabel(rating)}</span>
                  <span>10 - Recomendo com certeza!</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-300 uppercase tracking-wider mb-2">
                  Deixe seu comentário, elogio ou sugestão (opcional)
                </label>
                <textarea
                  rows={3}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Conte o que mais chamou sua atenção no serviço, transparência da equipe ou o que podemos melhorar..."
                  className="w-full rounded-2xl bg-white/5 border border-white/10 p-4 text-xs sm:text-sm text-white placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-[#cbf348] focus:border-transparent transition-all resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={pending}
                className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#cbf348] py-4 text-sm font-black text-[#14151b] shadow-lg shadow-[#cbf348]/20 hover:brightness-105 active:scale-[0.99] transition-all disabled:opacity-50"
              >
                <Sparkles className="size-4" />
                <span>{pending ? "Enviando avaliação..." : "Enviar Minha Avaliação"}</span>
              </button>

              <div className="pt-2 text-center">
                <span className="inline-flex items-center gap-1.5 text-[11px] text-stone-400">
                  <ShieldCheck className="size-3.5 text-emerald-400" />
                  Sua avaliação é anônima para a equipe operacional se preferir.
                </span>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
