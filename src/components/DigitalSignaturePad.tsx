"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { CheckCircle2, Eraser, PenLine, ShieldCheck, User } from "lucide-react";
import { signOrderDelivery } from "@/actions/public";
import { fmtDateTime } from "@/lib/format";

export type DigitalSignaturePadProps = {
  title?: string;
  description?: string;
  customerName: string;
  orderToken?: string;
  orderId?: number;
  initialSigned?: boolean;
  signatureUrl?: string | null;
  signedAt?: Date | string | null;
  signedBy?: string | null;
  legalNotice?: string;
  allowSignerChange?: boolean;
  onSave?: (
    signatureBase64: string,
    signerName: string,
  ) => Promise<{ ok: boolean; error?: string; signedAt?: string; signatureUrl?: string }>;
  onSuccess?: (result: { signedAt: string; signatureUrl?: string }) => void;
  onCancel?: () => void;
};

export function DigitalSignaturePad({
  title = "Assinatura Digital",
  description,
  customerName,
  orderToken,
  orderId,
  initialSigned = false,
  signatureUrl,
  signedAt,
  signedBy,
  legalNotice = "Validade jurídica nos termos do Art. 10 da MP 2.200-2/2001.",
  allowSignerChange = true,
  onSave,
  onSuccess,
  onCancel,
}: DigitalSignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [signed, setSigned] = useState(initialSigned || Boolean(signatureUrl));
  const [currentSignatureUrl, setCurrentSignatureUrl] = useState<string | null>(signatureUrl || null);
  const [currentSigner, setCurrentSigner] = useState(signedBy || customerName);
  const [currentSignedAt, setCurrentSignedAt] = useState<Date | string | null>(signedAt || null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (signed) return;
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
  }, [signed]);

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
      try {
        if (onSave) {
          const res = await onSave(signatureBase64 || "", currentSigner);
          if (!res.ok) {
            setError(res.error || "Falha ao salvar assinatura.");
            return;
          }
          setSigned(true);
          if (res.signatureUrl) setCurrentSignatureUrl(res.signatureUrl);
          if (res.signedAt) setCurrentSignedAt(res.signedAt);
          onSuccess?.({ signedAt: res.signedAt || new Date().toISOString(), signatureUrl: res.signatureUrl });
        } else if (orderToken || orderId) {
          const tokenOrId = orderToken || orderId!;
          const res = await signOrderDelivery(tokenOrId, currentSigner, signatureBase64);
          if (!res.ok) {
            setError(res.error);
            return;
          }
          setSigned(true);
          if (res.signatureUrl) setCurrentSignatureUrl(res.signatureUrl);
          if (res.signedAt) setCurrentSignedAt(res.signedAt);
          onSuccess?.({ signedAt: res.signedAt, signatureUrl: res.signatureUrl });
        } else {
          setError("Configuração de salvamento de assinatura não encontrada.");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erro ao registrar assinatura.");
      }
    });
  }

  function handleReSign() {
    setSigned(false);
    setHasDrawn(false);
    setCurrentSignatureUrl(null);
    setError(null);
  }

  return (
    <div className="rounded-3xl bg-white p-5 sm:p-6 shadow-sm border border-stone-200/80 space-y-3.5">
      <div className="flex items-center justify-between border-b border-stone-100 pb-2.5">
        <div className="flex items-center gap-2">
          <PenLine className="size-4 text-graphite-900" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-stone-900">
            {title}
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
        <div className="rounded-2xl bg-emerald-50/80 border border-emerald-200 p-4 text-center space-y-2.5 animate-fade-in">
          {currentSignatureUrl ? (
            <div className="flex justify-center py-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={currentSignatureUrl}
                alt="Assinatura Digital"
                className="max-h-20 w-auto object-contain bg-white rounded-lg p-2 border border-emerald-200 shadow-2xs"
              />
            </div>
          ) : (
            <CheckCircle2 className="size-8 text-emerald-600 mx-auto" />
          )}

          <div>
            <p className="text-sm font-bold text-emerald-950">
              Termo Confirmado Digitalmente
            </p>
            <p className="text-xs text-emerald-800">
              Assinado por <strong>{currentSigner}</strong>
              {currentSignedAt && (
                <> em {fmtDateTime(currentSignedAt)}</>
              )}
            </p>
          </div>

          <div className="flex items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleReSign}
              className="text-[11px] font-semibold text-stone-600 hover:text-stone-900 underline"
            >
              Assinar novamente
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-stone-600 leading-relaxed">
            {description || "Faça sua rubrica no quadro abaixo com o dedo ou mouse para validar:"}
          </p>

          {allowSignerChange && (
            <div className="flex items-center gap-2 rounded-xl bg-stone-50 border border-stone-200 px-3 py-1.5 text-xs">
              <User className="size-3.5 text-stone-500 shrink-0" />
              <span className="text-stone-500 font-medium shrink-0">Assinado por:</span>
              <input
                type="text"
                value={currentSigner}
                onChange={(e) => setCurrentSigner(e.target.value)}
                placeholder="Nome completo do signatário"
                className="w-full bg-transparent font-bold text-stone-900 outline-none placeholder:text-stone-400"
              />
            </div>
          )}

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
              className="w-full h-36 cursor-crosshair block"
            />
            {!hasDrawn && (
              <div className="pointer-events-none absolute inset-0 grid place-items-center text-xs font-semibold text-stone-400 select-none">
                ✍️ Assine ou rubrique com o dedo ou mouse aqui
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={clearCanvas}
                disabled={!hasDrawn || pending}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-stone-600 hover:bg-stone-50 transition-all disabled:opacity-40"
              >
                <Eraser className="size-3.5" />
                <span>Limpar</span>
              </button>

              {onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-50"
                >
                  Cancelar
                </button>
              )}
            </div>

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
            <span>{legalNotice}</span>
          </div>
        </div>
      )}
    </div>
  );
}
