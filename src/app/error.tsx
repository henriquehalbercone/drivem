"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, RefreshCw, Wrench } from "lucide-react";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const isChunkError =
    Boolean(
      error?.message &&
        (error.message.includes("Failed to fetch dynamically imported module") ||
          error.message.includes("Loading chunk") ||
          error.message.includes("error loading dynamically imported module")),
    );

  useEffect(() => {
    console.error("[drivem] Erro capturado na interface:", error);
    if (isChunkError && typeof window !== "undefined") {
      const lastReload = sessionStorage.getItem("drivem_chunk_reload_ts");
      const now = Date.now();
      if (!lastReload || now - parseInt(lastReload, 10) > 8000) {
        sessionStorage.setItem("drivem_chunk_reload_ts", now.toString());
        window.location.reload();
      }
    }
  }, [error, isChunkError]);

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center p-6 text-center select-none font-sans">
      <div className="size-16 rounded-3xl bg-rose-500/10 border border-rose-500/20 text-rose-500 grid place-items-center mb-6 shadow-xl animate-pop">
        <AlertCircle className="size-8 stroke-[2.5]" />
      </div>

      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-bold text-stone-400 uppercase tracking-widest mb-3">
        <Wrench className="size-3 text-[#cbf348]" />
        <span>{isChunkError ? "Atualização de Versão" : "Instabilidade Temporária"}</span>
      </div>

      <h1 className="text-2xl sm:text-3xl font-black text-ink tracking-tight">
        {isChunkError ? "Nova versão do sistema disponível" : "Não foi possível carregar esta tela"}
      </h1>

      <p className="mt-2 text-sm text-muted max-w-md mx-auto leading-relaxed">
        {isChunkError
          ? "Uma nova atualização do Drivem foi aplicada no servidor. Clique abaixo para carregar os recursos atualizados."
          : error.message && !error.message.includes("digest")
            ? error.message
            : "Ocorreu uma oscilação na conexão com o servidor. Clique no botão abaixo para tentar recarregar."}
      </p>

      {error.digest && !isChunkError && (
        <p className="mt-1 font-mono text-[10px] text-stone-400">
          Código do erro: {error.digest}
        </p>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          onClick={() => {
            if (isChunkError && typeof window !== "undefined") {
              window.location.reload();
            } else {
              reset();
            }
          }}
          className="inline-flex items-center gap-2 rounded-2xl bg-lime-primary px-6 py-3.5 text-xs font-black text-ink hover:brightness-105 active:scale-95 transition-all shadow-md shadow-lime-primary/20"
        >
          <RefreshCw className="size-4" />
          <span>{isChunkError ? "Atualizar Sistema" : "Tentar Novamente"}</span>
        </button>

        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-2xl bg-white border border-line px-5 py-3.5 text-xs font-bold text-ink hover:bg-canvas transition-all"
        >
          <ArrowLeft className="size-4" />
          <span>Voltar ao Início</span>
        </Link>
      </div>
    </div>
  );
}
