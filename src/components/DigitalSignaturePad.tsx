"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { CheckCircle2, Eraser, PenLine, ShieldCheck } from "lucide-react";
import { signOrderDelivery } from "@/actions/public";

type DigitalSignaturePadProps = {
  orderToken: string;
  customerName: string;
  orderId: number;
};

export function DigitalSignaturePad({
  orderToken,
  customerName,
  orderId,
}: DigitalSignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [signed, setSigned] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Ajusta resolução do canvas para telas Retina/Mobile
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * 2;
    canvas.height = rect.height * 2;
    ctx.scale(2, 2);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#14151b";
  }, []);

  function startDrawing(e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas || signed) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    setIsDrawing(true);
    setHasDrawn(true);
    setError(null);

    const rect = canvas.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;

    ctx.beginPath();
    ctx.moveTo(clientX - rect.left, clientY - rect.top);
  }

  function draw(e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) {
    if (!isDrawing || signed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;

    ctx.lineTo(clientX - rect.left, clientY - rect.top);
    ctx.stroke();
  }

  function stopDrawing() {
    setIsDrawing(false);
  }

  function clearCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
    setError(null);
  }

  function handleConfirmSignature() {
    if (!hasDrawn) {
      setError("Por favor, faça sua assinatura ou rubrica no quadro acima.");
      return;
    }

    const canvas = canvasRef.current;
    const signatureBase64 = canvas ? canvas.toDataURL("image/png") : undefined;

    startTransition(async () => {
      const res = await signOrderDelivery(orderToken, customerName, signatureBase64);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSigned(true);
    });
  }

  return (
    <div className="rounded-3xl bg-white p-5 sm:p-6 shadow-sm border border-stone-200/80 space-y-3.5">
      <div className="flex items-center justify-between border-b border-stone-100 pb-2.5">
        <div className="flex items-center gap-2">
          <PenLine className="size-4 text-graphite-900" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-stone-900">
            Assinatura Digital de Retirada
          </h3>
        </div>
        {signed && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="size-3" />
            Assinado
          </span>
        )}
      </div>

      {signed ? (
        <div className="rounded-2xl bg-emerald-50/80 border border-emerald-200 p-4 text-center space-y-1.5 animate-fade-in">
          <CheckCircle2 className="size-8 text-emerald-600 mx-auto" />
          <p className="text-sm font-bold text-emerald-950">
            Termo de Retirada Confirmado Digitalmente
          </p>
          <p className="text-xs text-emerald-800">
            Assinatura de <strong>{customerName}</strong> registrada na ordem de serviço. O histórico de conformidade técnica está arquivado com segurança.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-stone-600 leading-relaxed">
            Faça sua rubrica no quadro abaixo para validar o recebimento do veículo e encerramento do serviço:
          </p>

          {error && (
            <p className="text-xs font-semibold text-rose-600 bg-rose-50 p-2.5 rounded-xl border border-rose-200">
              {error}
            </p>
          )}

          <div className="relative rounded-2xl border-2 border-dashed border-stone-300 bg-stone-50 overflow-hidden touch-none">
            <canvas
              ref={canvasRef}
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
              onTouchStart={startDrawing}
              onTouchMove={draw}
              onTouchEnd={stopDrawing}
              className="w-full h-32 cursor-crosshair block"
            />
            {!hasDrawn && (
              <div className="pointer-events-none absolute inset-0 grid place-items-center text-xs font-semibold text-stone-400 select-none">
                ✍️ Assine ou rubrique com o dedo ou mouse aqui
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={clearCanvas}
              disabled={!hasDrawn || pending}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-stone-600 hover:bg-stone-50 transition-all disabled:opacity-40"
            >
              <Eraser className="size-3.5" />
              <span>Limpar</span>
            </button>

            <button
              type="button"
              onClick={handleConfirmSignature}
              disabled={!hasDrawn || pending}
              className="inline-flex items-center gap-1.5 rounded-xl bg-graphite-900 px-4 py-2 text-xs font-black text-white hover:bg-black transition-all shadow-sm active:scale-95 disabled:opacity-40"
            >
              <CheckCircle2 className="size-3.5 text-[#cbf348]" />
              <span>{pending ? "Registrando..." : "Confirmar Assinatura"}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-[10px] text-stone-400 pt-1">
            <ShieldCheck className="size-3.5 text-stone-500" />
            <span>Validade jurídica nos termos do Art. 10 da MP 2.200-2/2001.</span>
          </div>
        </div>
      )}
    </div>
  );
}
