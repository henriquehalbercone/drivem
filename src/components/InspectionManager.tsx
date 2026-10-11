"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronRight,
  Eye,
  FileCheck,
  Fuel,
  Gauge,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Maximize2,
  PenLine,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { compressImage } from "@/lib/image-compress";
import { updateOrderDetails, signOrderIntake } from "@/actions/orders";
import { DigitalSignaturePad } from "@/components/DigitalSignaturePad";
import { Badge, cn } from "@/components/ui";
import { fmtDateTime } from "@/lib/format";

export type DamageType = "risco" | "amassado" | "quebrado" | "faltando" | "outro";

export type CarSection = "frente" | "traseira" | "esquerda" | "direita" | "teto";

export interface DamagePoint {
  id: string;
  section: CarSection;
  x: number; // 0 to 100%
  y: number; // 0 to 100%
  type: DamageType;
  note?: string;
}

export interface AttachmentItem {
  id: number;
  fileUrl: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  category: string;
  createdAt: Date | string;
}

export interface InspectionData {
  fuelLevel: string;
  mileageIn: number;
  items: {
    estepe: boolean;
    macaco: boolean;
    chave_roda: boolean;
    triangulo: boolean;
    documento: boolean;
    som: boolean;
    calotas: boolean;
    ar_condicionado: boolean;
    luzes: boolean;
    objetos: boolean;
    objetos_descricao: string;
  };
  damages: DamagePoint[];
  intakeSignature?: {
    signedBy: string;
    signedAt: string;
    signatureUrl?: string | null;
  };
  notes?: string;
}

const DAMAGE_META: Record<
  DamageType,
  { label: string; color: string; bg: string; border: string; dot: string }
> = {
  risco: {
    label: "Risco / Arranhão",
    color: "text-amber-800",
    bg: "bg-amber-100",
    border: "border-amber-400",
    dot: "bg-amber-500",
  },
  amassado: {
    label: "Amassado / Mossa",
    color: "text-orange-800",
    bg: "bg-orange-100",
    border: "border-orange-400",
    dot: "bg-orange-500",
  },
  quebrado: {
    label: "Trincado / Quebrado",
    color: "text-rose-800",
    bg: "bg-rose-100",
    border: "border-rose-400",
    dot: "bg-rose-600",
  },
  faltando: {
    label: "Peça Ausente",
    color: "text-purple-800",
    bg: "bg-purple-100",
    border: "border-purple-400",
    dot: "bg-purple-600",
  },
  outro: {
    label: "Outra Avaria",
    color: "text-stone-800",
    bg: "bg-stone-100",
    border: "border-stone-400",
    dot: "bg-stone-500",
  },
};

const SECTIONS: { id: CarSection; label: string; icon: string }[] = [
  { id: "frente", label: "Frente", icon: "🚘" },
  { id: "traseira", label: "Traseira", icon: "🚗" },
  { id: "esquerda", label: "Lateral Esquerda", icon: "⬅️" },
  { id: "direita", label: "Lateral Direita", icon: "➡️" },
  { id: "teto", label: "Teto / Superior", icon: "🔝" },
];

interface InspectionManagerProps {
  orderId: number;
  customerName: string;
  initialChecklist?: string;
  initialFuelLevel?: string;
  initialMileageIn?: number;
  initialAttachments?: AttachmentItem[];
  diagnosis?: string;
  internalNotes?: string;
  mechanicId?: number | null;
  promisedAt?: string;
  readOnly?: boolean;
}

export function InspectionManager({
  orderId,
  customerName,
  initialChecklist,
  initialFuelLevel = "1/2",
  initialMileageIn = 0,
  initialAttachments = [],
  diagnosis = "",
  internalNotes = "",
  mechanicId = null,
  promisedAt = "",
  readOnly = false,
}: InspectionManagerProps) {
  // Parse initial checklist state
  const parsedData: InspectionData = (() => {
    try {
      if (initialChecklist) {
        const raw = JSON.parse(initialChecklist);
        return {
          fuelLevel: raw.fuelLevel || initialFuelLevel,
          mileageIn: raw.mileageIn ?? initialMileageIn,
          items: {
            estepe: raw.items?.estepe ?? raw.estepe ?? true,
            macaco: raw.items?.macaco ?? raw.macaco ?? true,
            chave_roda: raw.items?.chave_roda ?? raw.chaveRoda ?? true,
            triangulo: raw.items?.triangulo ?? raw.triangulo ?? true,
            documento: raw.items?.documento ?? raw.documento ?? true,
            som: raw.items?.som ?? true,
            calotas: raw.items?.calotas ?? true,
            ar_condicionado: raw.items?.ar_condicionado ?? raw.arCondicionadoOk ?? true,
            luzes: raw.items?.luzes ?? raw.luzesOk ?? true,
            objetos: raw.items?.objetos ?? raw.pertencesPessoais ?? false,
            objetos_descricao: raw.items?.objetos_descricao || "",
          },
          damages: Array.isArray(raw.damages) ? raw.damages : [],
          intakeSignature: raw.intakeSignature || undefined,
          notes: raw.notes || "",
        };
      }
    } catch {
      // Falha no parse
    }
    return {
      fuelLevel: initialFuelLevel,
      mileageIn: initialMileageIn,
      items: {
        estepe: true,
        macaco: true,
        chave_roda: true,
        triangulo: true,
        documento: true,
        som: true,
        calotas: true,
        ar_condicionado: true,
        luzes: true,
        objetos: false,
        objetos_descricao: "",
      },
      damages: [],
      notes: "",
    };
  })();

  const [activeSection, setActiveSection] = useState<CarSection>("frente");
  const [data, setData] = useState<InspectionData>(parsedData);
  const [attachments, setAttachments] = useState<AttachmentItem[]>(initialAttachments);
  const [isPending, startTransition] = useTransition();
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Upload state
  const [isUploading, setIsUploading] = useState(false);
  const [uploadFeedback, setUploadFeedback] = useState<string | null>(null);
  const [activeLightbox, setActiveLightbox] = useState<string | null>(null);

  // Signature modal state
  const [showSignatureModal, setShowSignatureModal] = useState(false);

  // Pin placement state
  const [newPinTemp, setNewPinTemp] = useState<{ x: number; y: number } | null>(null);
  const [selectedDamageType, setSelectedDamageType] = useState<DamageType>("risco");
  const [damageNote, setDamageNote] = useState("");
  const carCanvasRef = useRef<HTMLDivElement | null>(null);

  // File input refs
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  // Salva alterações no banco
  async function persistData(updated: InspectionData) {
    setData(updated);
    setSaveSuccess(false);

    startTransition(async () => {
      const res = await updateOrderDetails(orderId, {
        diagnosis,
        notes: internalNotes,
        mechanicId,
        promisedAt,
        mileageIn: updated.mileageIn,
        fuelLevel: updated.fuelLevel,
        checklist: JSON.stringify(updated),
      });

      if (res.ok) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      }
    });
  }

  // Adicionar ponto de avaria
  function handleAddDamagePin() {
    if (!newPinTemp) return;

    const newPoint: DamagePoint = {
      id: `${activeSection}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      section: activeSection,
      x: Math.round(newPinTemp.x * 10) / 10,
      y: Math.round(newPinTemp.y * 10) / 10,
      type: selectedDamageType,
      note: damageNote.trim(),
    };

    const updatedDamages = [...data.damages, newPoint];
    const updated = { ...data, damages: updatedDamages };
    persistData(updated);

    setNewPinTemp(null);
    setDamageNote("");
  }

  // Remover ponto de avaria
  function handleRemoveDamagePin(id: string) {
    const updatedDamages = data.damages.filter((d) => d.id !== id);
    const updated = { ...data, damages: updatedDamages };
    persistData(updated);
  }

  // Clique no diagrama do carro para posicionar avaria
  function handleCarClick(e: React.MouseEvent<HTMLDivElement>) {
    if (readOnly) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setNewPinTemp({ x, y });
  }

  // Upload e compressão client-side obrigatória
  async function handleFileUpload(files: FileList | null, category: "avaria" | "checklist") {
    if (!files || files.length === 0) return;

    setIsUploading(true);
    setUploadFeedback(null);

    let totalOriginal = 0;
    let totalCompressed = 0;
    const uploadedItems: AttachmentItem[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        totalOriginal += file.size;

        // Comprime no cliente para WebP otimizado (1280px máx, 80% qualidade)
        const compressed = await compressImage(file, {
          maxWidth: 1280,
          maxHeight: 1280,
          quality: 0.8,
          outputFormat: "image/webp",
        });

        totalCompressed += compressed.compressedSize;

        const formData = new FormData();
        formData.append("file", compressed.file);
        formData.append("category", category);
        formData.append("workOrderId", String(orderId));

        const res = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || `Erro ao enviar ${file.name}`);
        }

        const dataRes = await res.json();
        if (dataRes.ok && dataRes.url) {
          uploadedItems.push({
            id: dataRes.attachmentId || Date.now() + i,
            fileUrl: dataRes.url,
            fileName: dataRes.fileName,
            fileSize: dataRes.fileSize,
            fileType: dataRes.fileType,
            category,
            createdAt: new Date().toISOString(),
          });
        }
      }

      setAttachments((prev) => [...uploadedItems, ...prev]);

      const percentSaved = Math.max(
        0,
        Math.round(((totalOriginal - totalCompressed) / totalOriginal) * 100),
      );

      const origKb = Math.round(totalOriginal / 1024);
      const compKb = Math.round(totalCompressed / 1024);

      setUploadFeedback(
        `✨ ${files.length} foto(s) enviada(s)! Otimizado de ${origKb > 1024 ? `${(origKb / 1024).toFixed(1)}MB` : `${origKb}KB`} para ${compKb > 1024 ? `${(compKb / 1024).toFixed(1)}MB` : `${compKb}KB`} (${percentSaved}% de economia no banco/storage).`,
      );
    } catch (err) {
      console.error("[mecora-inspection] Erro no upload:", err);
      alert(err instanceof Error ? err.message : "Erro ao enviar imagem.");
    } finally {
      setIsUploading(false);
      if (cameraInputRef.current) cameraInputRef.current.value = "";
      if (galleryInputRef.current) galleryInputRef.current.value = "";
    }
  }

  // Deletar foto
  async function handleDeleteAttachment(id: number) {
    if (!confirm("Deseja realmente remover esta foto da vistoria?")) return;

    try {
      const res = await fetch(`/api/upload?id=${id}`, { method: "DELETE" });
      if (!res.ok) {
        throw new Error("Erro ao excluir imagem");
      }
      setAttachments((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      alert("Não foi possível excluir a imagem.");
    }
  }

  const currentSectionDamages = data.damages.filter((d) => d.section === activeSection);

  return (
    <div className="space-y-6">
      {/* ===================================================================== */}
      {/* 1. BARRA SUPERIOR: STATUS DO CHECKLIST & ASSINATURA DE ENTRADA        */}
      {/* ===================================================================== */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 font-bold">
              📸
            </span>
            <h2 className="text-base font-bold text-stone-900">
              Vistoria de Pátio & Mapeamento de Avarias
            </h2>
            {saveSuccess && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200 animate-fade-in">
                <CheckCircle2 className="size-3" /> Salvo
              </span>
            )}
          </div>
          <p className="text-xs text-stone-500 leading-relaxed">
            Registre o estado do veículo no momento da entrada com fotos de celular comprimidas,
            checklist de componentes e autorização do cliente.
          </p>
        </div>

        {/* Botão de Coleta de Assinatura de Entrada */}
        <div className="flex flex-wrap items-center gap-2">
          {data.intakeSignature?.signatureUrl ? (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs text-emerald-900">
              <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
              <div>
                <p className="font-bold">Autorização Assinada</p>
                <p className="text-[10px] text-emerald-700">
                  {data.intakeSignature.signedBy} em {fmtDateTime(data.intakeSignature.signedAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSignatureModal(true)}
                className="ml-2 font-bold text-emerald-800 underline hover:text-emerald-950 text-[11px]"
              >
                Ver / Reassinar
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={readOnly}
              onClick={() => setShowSignatureModal(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-graphite-900 px-4 py-2.5 text-xs font-black text-white hover:bg-black transition-all shadow-sm active:scale-95 disabled:opacity-50"
            >
              <PenLine className="size-4 text-[#cbf348]" />
              <span>✍️ Coletar Assinatura do Cliente (Entrada)</span>
            </button>
          )}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 2. COMBUSTÍVEL, QUILOMETRAGEM & COMPONENTES                            */}
      {/* ===================================================================== */}
      <div className="grid gap-5 lg:grid-cols-[16rem_1fr]">
        {/* Painel Esquerdo: Combustível e Km */}
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4.5 space-y-4 shadow-xs">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
              <Fuel className="size-3.5 text-amber-500" />
              Tanque de Combustível
            </span>
            <div className="grid grid-cols-5 gap-1 pt-1">
              {["Reserva", "1/4", "1/2", "3/4", "Cheio"].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  disabled={readOnly}
                  onClick={() => persistData({ ...data, fuelLevel: lvl })}
                  className={cn(
                    "rounded-lg border py-2 text-center text-xs font-bold transition-all",
                    data.fuelLevel === lvl
                      ? "border-amber-500 bg-amber-50 text-amber-900 shadow-2xs"
                      : "border-stone-200 bg-stone-50/50 text-stone-600 hover:bg-stone-100",
                  )}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-stone-100">
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
              <Gauge className="size-3.5 text-indigo-500" />
              Km na Recepção
            </span>
            <div className="relative">
              <input
                type="text"
                disabled={readOnly}
                value={data.mileageIn ? data.mileageIn.toLocaleString("pt-BR") : ""}
                onChange={(e) => {
                  const val = Number(e.target.value.replace(/\D/g, "")) || 0;
                  persistData({ ...data, mileageIn: val });
                }}
                placeholder="Ex: 85.000"
                className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3 py-2 text-sm font-bold text-stone-900 outline-none focus:border-brand-500 focus:bg-white"
              />
              <span className="absolute right-3 top-2.5 text-xs font-bold text-stone-400">km</span>
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-stone-100">
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
              Observações da Recepção
            </span>
            <textarea
              disabled={readOnly}
              value={data.notes || ""}
              onChange={(e) => persistData({ ...data, notes: e.target.value })}
              placeholder="Detalhes ou observações passadas pelo cliente..."
              className="w-full rounded-xl border border-stone-200 bg-stone-50/50 p-2.5 text-xs text-stone-800 outline-none focus:border-brand-500 focus:bg-white min-h-[70px] resize-none"
            />
          </div>
        </div>

        {/* Painel Direito: Checklist de Acessórios & Pertences */}
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4.5 space-y-3.5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
              <FileCheck className="size-3.5 text-emerald-600" />
              Itens & Acessórios Conferidos
            </span>
            <span className="text-[11px] text-stone-400 font-medium">Toque para alternar</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 text-xs">
            {[
              { key: "estepe", label: "Estepe", icon: "🛞" },
              { key: "macaco", label: "Macaco", icon: "🔧" },
              { key: "chave_roda", label: "Chave de Roda", icon: "🔩" },
              { key: "triangulo", label: "Triângulo", icon: "🔺" },
              { key: "documento", label: "Documento", icon: "📄" },
              { key: "calotas", label: "Calotas / Rodas", icon: "🔘" },
              { key: "som", label: "Som / Rádio", icon: "📻" },
              { key: "ar_condicionado", label: "Ar Funcionando", icon: "❄️" },
              { key: "luzes", label: "Faróis / Luzes", icon: "💡" },
              { key: "objetos", label: "Pertences a bordo", icon: "🎒" },
            ].map((item) => {
              const isChecked = Boolean(data.items[item.key as keyof typeof data.items]);
              return (
                <button
                  key={item.key}
                  type="button"
                  disabled={readOnly}
                  onClick={() => {
                    const updatedItems = {
                      ...data.items,
                      [item.key]: !isChecked,
                    };
                    persistData({ ...data, items: updatedItems });
                  }}
                  className={cn(
                    "flex flex-col items-center justify-center p-2.5 rounded-xl border text-center transition-all gap-1 select-none",
                    isChecked
                      ? "border-emerald-300 bg-emerald-50/70 text-emerald-950 font-bold shadow-2xs"
                      : "border-stone-200 bg-stone-50/40 text-stone-500 opacity-60 hover:opacity-100",
                  )}
                >
                  <span className="text-base">{item.icon}</span>
                  <span className="text-[11px] leading-tight">{item.label}</span>
                  <span
                    className={cn(
                      "text-[9px] font-black uppercase px-1.5 py-0.2 rounded",
                      isChecked ? "bg-emerald-600 text-white" : "bg-stone-200 text-stone-600",
                    )}
                  >
                    {isChecked ? "OK" : "AUSENTE"}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Campo para detalhar pertences se houver */}
          {data.items.objetos && (
            <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-2.5 space-y-1 animate-fade-in text-xs">
              <span className="font-bold text-amber-900 block">
                Pertences pessoais informados no veículo:
              </span>
              <input
                type="text"
                disabled={readOnly}
                value={data.items.objetos_descricao || ""}
                onChange={(e) => {
                  const updatedItems = {
                    ...data.items,
                    objetos_descricao: e.target.value,
                  };
                  persistData({ ...data, items: updatedItems });
                }}
                placeholder="Ex: Óculos de sol no porta-luvas, mochila no porta-malas..."
                className="w-full rounded-lg border border-amber-300 bg-white p-2 text-xs text-stone-900 outline-none"
              />
            </div>
          )}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 3. MAPA INTERATIVO DO CARRO & REGISTRO DE AVARIAS                     */}
      {/* ===================================================================== */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-5 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <MapPin className="size-4 text-rose-600" />
              Mapeamento Visual de Avarias & Danos
            </h3>
            <p className="text-xs text-stone-500">
              Selecione o ângulo do veículo e clique na imagem para marcar o local exato do risco ou
              amassado.
            </p>
          </div>

          {/* Seletor de Ângulo / Vista do Carro */}
          <div className="flex flex-wrap items-center gap-1 bg-stone-100 p-1 rounded-xl">
            {SECTIONS.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => {
                  setActiveSection(sec.id);
                  setNewPinTemp(null);
                }}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all",
                  activeSection === sec.id
                    ? "bg-white text-stone-900 shadow-2xs"
                    : "text-stone-600 hover:text-stone-900",
                )}
              >
                <span>{sec.icon}</span>
                <span>{sec.label}</span>
                {data.damages.filter((d) => d.section === sec.id).length > 0 && (
                  <span className="size-4 flex items-center justify-center rounded-full bg-rose-500 text-white text-[9px]">
                    {data.damages.filter((d) => d.section === sec.id).length}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Canvas / Diagrama do Carro */}
        <div className="grid gap-5 lg:grid-cols-[1fr_20rem] items-start">
          <div className="relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-stone-200 bg-stone-50/70 p-4 min-h-[320px] select-none overflow-hidden">
            <div
              ref={carCanvasRef}
              onClick={handleCarClick}
              className="relative w-full max-w-lg aspect-[16/10] bg-white rounded-xl border border-stone-200/80 shadow-2xs cursor-crosshair overflow-hidden"
            >
              {/* Ilustrações SVG do Carro correspondentes à vista */}
              {activeSection === "frente" && <CarFrontView />}
              {activeSection === "traseira" && <CarRearView />}
              {activeSection === "esquerda" && <CarSideView inverted={false} />}
              {activeSection === "direita" && <CarSideView inverted={true} />}
              {activeSection === "teto" && <CarTopView />}

              {/* Pinos existentes nesta seção */}
              {currentSectionDamages.map((pin) => {
                const meta = DAMAGE_META[pin.type];
                return (
                  <div
                    key={pin.id}
                    style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 group z-10"
                    title={`${meta.label}: ${pin.note || ""}`}
                  >
                    <div
                      className={cn(
                        "size-6 rounded-full flex items-center justify-center text-[10px] font-black text-white shadow-md border-2 border-white ring-2 animate-bounce-short",
                        meta.dot,
                      )}
                    >
                      !
                    </div>

                    {/* Popover flutuante no hover */}
                    <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap bg-graphite-900 text-white text-[10px] rounded-lg px-2.5 py-1 z-30 shadow-lg">
                      <p className="font-bold">{meta.label}</p>
                      {pin.note && <p className="text-stone-300">{pin.note}</p>}
                    </div>
                  </div>
                );
              })}

              {/* Pino provisório recém-clicado */}
              {newPinTemp && (
                <div
                  style={{ left: `${newPinTemp.x}%`, top: `${newPinTemp.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
                >
                  <div className="size-7 rounded-full bg-rose-600 text-white flex items-center justify-center text-xs font-black shadow-lg border-2 border-white ring-4 ring-rose-300 animate-pulse">
                    +
                  </div>
                </div>
              )}
            </div>

            <p className="mt-3 text-[11px] font-semibold text-stone-400 text-center">
              📍 Clique no veículo para marcar uma avaria neste ângulo ({SECTIONS.find((s) => s.id === activeSection)?.label})
            </p>
          </div>

          {/* Formulário de Nova Avaria ou Lista da Seção */}
          <div className="space-y-4">
            {newPinTemp ? (
              <div className="rounded-2xl border-2 border-rose-300 bg-rose-50/50 p-4 space-y-3 animate-fade-in shadow-xs">
                <div className="flex items-center justify-between border-b border-rose-200/80 pb-2">
                  <span className="text-xs font-bold text-rose-950 flex items-center gap-1.5">
                    <AlertTriangle className="size-4 text-rose-600" />
                    Registrar Avaria Marcada
                  </span>
                  <button
                    type="button"
                    onClick={() => setNewPinTemp(null)}
                    className="text-stone-400 hover:text-stone-600 text-xs font-bold"
                  >
                    ✕ Cancelar
                  </button>
                </div>

                <div className="space-y-2">
                  <span className="text-[11px] font-bold text-stone-700 block">Tipo de Dano:</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(Object.keys(DAMAGE_META) as DamageType[]).map((type) => {
                      const m = DAMAGE_META[type];
                      return (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setSelectedDamageType(type)}
                          className={cn(
                            "flex items-center gap-1.5 rounded-lg border p-2 text-left text-xs font-bold transition-all",
                            selectedDamageType === type
                              ? `${m.bg} ${m.color} ${m.border} shadow-2xs`
                              : "border-stone-200 bg-white text-stone-600",
                          )}
                        >
                          <span className={cn("size-2 rounded-full", m.dot)} />
                          <span className="truncate">{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-stone-700 block">
                    Observação rápida:
                  </span>
                  <input
                    type="text"
                    value={damageNote}
                    onChange={(e) => setDamageNote(e.target.value)}
                    placeholder="Ex: Risco fundo, lascado, desencaixado..."
                    className="w-full rounded-xl border border-stone-200 bg-white p-2 text-xs text-stone-900 outline-none"
                    autoFocus
                  />
                </div>

                <button
                  type="button"
                  onClick={handleAddDamagePin}
                  className="w-full rounded-xl bg-graphite-900 py-2.5 text-xs font-black text-white hover:bg-black transition-all shadow-sm"
                >
                  Confirmar Avaria no Mapa
                </button>
              </div>
            ) : (
              <div className="rounded-2xl border border-stone-200 bg-stone-50/50 p-4 space-y-3">
                <span className="text-xs font-bold text-stone-700 flex items-center justify-between">
                  <span>Avarias nesta vista ({currentSectionDamages.length})</span>
                  <span className="text-[10px] text-stone-400 font-normal">
                    Total geral: {data.damages.length}
                  </span>
                </span>

                {currentSectionDamages.length === 0 ? (
                  <p className="text-xs text-stone-400 italic py-4 text-center">
                    Nenhuma avaria marcada na vista {activeSection}. Clique no carro para adicionar.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {currentSectionDamages.map((pin) => {
                      const meta = DAMAGE_META[pin.type];
                      return (
                        <div
                          key={pin.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white p-2.5 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className={cn("size-2.5 rounded-full shrink-0", meta.dot)} />
                            <div className="truncate">
                              <p className="font-bold text-stone-900">{meta.label}</p>
                              {pin.note && <p className="text-[11px] text-stone-500 truncate">{pin.note}</p>}
                            </div>
                          </div>

                          {!readOnly && (
                            <button
                              type="button"
                              onClick={() => handleRemoveDamagePin(pin.id)}
                              className="text-stone-400 hover:text-rose-600 transition-colors p-1"
                              title="Remover ponto de avaria"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 4. GALERIA DE FOTOS DA VISTORIA COM COMPRESSÃO WEBP CLIENT-SIDE        */}
      {/* ===================================================================== */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-5 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <Camera className="size-4 text-brand-600" />
              Fotos da Vistoria & Avarias (Compactadas no Celular)
            </h3>
            <p className="text-xs text-stone-500">
              Fotos tiradas no smartphone são convertidas para WebP (~150KB) antes do upload,
              economizando armazenamento no Cloudflare R2 e sem pesar o banco de dados.
            </p>
          </div>

          {/* Botões de Ação de Upload */}
          {!readOnly && (
            <div className="flex items-center gap-2">
              {/* Input direto da Câmera do Celular */}
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => handleFileUpload(e.target.files, "avaria")}
              />

              {/* Input de Galeria / Múltiplas fotos */}
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => handleFileUpload(e.target.files, "avaria")}
              />

              <button
                type="button"
                disabled={isUploading}
                onClick={() => cameraInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-700 transition-all shadow-xs active:scale-95 disabled:opacity-50"
              >
                {isUploading ? <Loader2 className="size-3.5 animate-spin" /> : <Camera className="size-3.5" />}
                <span>Tirar Foto</span>
              </button>

              <button
                type="button"
                disabled={isUploading}
                onClick={() => galleryInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-stone-700 hover:bg-stone-50 transition-all shadow-2xs active:scale-95 disabled:opacity-50"
              >
                <Upload className="size-3.5 text-stone-500" />
                <span>Galeria</span>
              </button>
            </div>
          )}
        </div>

        {/* Feedback visual de compressão */}
        {uploadFeedback && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900 animate-fade-in flex items-center gap-2">
            <Sparkles className="size-4 text-emerald-600 shrink-0" />
            <span>{uploadFeedback}</span>
          </div>
        )}

        {/* Grid de Imagens */}
        {attachments.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-stone-200 bg-stone-50/50 p-8 text-center space-y-2">
            <div className="size-12 rounded-2xl bg-stone-100 flex items-center justify-center text-stone-400">
              <ImageIcon className="size-6" />
            </div>
            <p className="text-xs font-bold text-stone-700">Nenhuma foto anexada nesta OS ainda</p>
            <p className="text-[11px] text-stone-400 max-w-sm">
              Tire fotos do para-brisa, painel, avarias ou do veículo inteiro pelo celular para anexar
              ao laudo digital.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {attachments.map((att) => (
              <div
                key={att.id}
                className="group relative rounded-xl border border-stone-200/80 bg-white overflow-hidden shadow-2xs hover:shadow-md transition-all"
              >
                <div
                  className="aspect-square bg-stone-100 cursor-pointer overflow-hidden relative"
                  onClick={() => setActiveLightbox(att.fileUrl)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={att.fileUrl}
                    alt={att.fileName}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                    <Maximize2 className="size-5" />
                  </div>
                </div>

                <div className="p-2 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 px-1 py-0.5 rounded bg-stone-100">
                      {att.category}
                    </span>
                    {!readOnly && (
                      <button
                        type="button"
                        onClick={() => handleDeleteAttachment(att.id)}
                        className="text-stone-400 hover:text-rose-600 transition-colors p-0.5"
                        title="Excluir imagem"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    )}
                  </div>
                  <p className="text-[10px] text-stone-400 truncate">
                    {att.fileSize ? `${Math.round(att.fileSize / 1024)} KB` : "WebP"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* 5. MODAL DE ASSINATURA TOUCH DA ENTRADA                               */}
      {/* ===================================================================== */}
      {showSignatureModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-lg rounded-3xl bg-white p-5 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setShowSignatureModal(false)}
              className="absolute right-4 top-4 size-8 flex items-center justify-center rounded-full bg-stone-100 text-stone-600 hover:bg-stone-200"
            >
              <X className="size-4" />
            </button>

            <DigitalSignaturePad
              title="Assinatura de Recepção & Vistoria"
              description="Autorizo a realização de vistoria técnica e testes no veículo, conferindo os itens assinalados no checklist de entrada:"
              customerName={customerName}
              initialSigned={Boolean(data.intakeSignature?.signatureUrl)}
              signatureUrl={data.intakeSignature?.signatureUrl}
              signedAt={data.intakeSignature?.signedAt}
              signedBy={data.intakeSignature?.signedBy}
              onSave={async (signatureBase64, signerName) => {
                const res = await signOrderIntake(orderId, signerName, signatureBase64);
                if (res.ok) {
                  const updated = {
                    ...data,
                    intakeSignature: {
                      signedBy: signerName,
                      signedAt: res.signedAt || new Date().toISOString(),
                      signatureUrl: res.signatureUrl,
                    },
                  };
                  setData(updated);
                  setShowSignatureModal(false);
                }
                return res;
              }}
              onCancel={() => setShowSignatureModal(false)}
            />
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 6. MODAL LIGHTBOX PARA VISUALIZAÇÃO DE FOTO CHEIA                      */}
      {/* ===================================================================== */}
      {activeLightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs animate-fade-in"
          onClick={() => setActiveLightbox(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl bg-black">
            <button
              type="button"
              onClick={() => setActiveLightbox(null)}
              className="absolute right-3 top-3 z-10 size-8 flex items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/40"
            >
              <X className="size-4" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeLightbox}
              alt="Foto da Vistoria"
              className="max-h-[85vh] w-auto object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================================== */
/* COMPONENTES DE ESBOÇO VETORIAL DO CARRO (FRONT, REAR, SIDES, TOP)          */
/* =========================================================================== */

function CarFrontView() {
  return (
    <svg viewBox="0 0 400 250" className="w-full h-full p-4 pointer-events-none">
      <defs>
        <linearGradient id="frontGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="100%" stopColor="#e2e8f0" />
        </linearGradient>
      </defs>
      {/* Silhueta Dianteira */}
      <path
        d="M 60 190 Q 55 130 90 90 Q 140 50 200 50 Q 260 50 310 90 Q 345 130 340 190 Q 340 215 320 220 L 80 220 Q 60 215 60 190 Z"
        fill="url(#frontGrad)"
        stroke="#475569"
        strokeWidth="3"
      />
      {/* Para-brisa */}
      <path
        d="M 105 95 Q 145 68 200 68 Q 255 68 295 95 L 305 125 Q 200 115 95 125 Z"
        fill="#cbd5e1"
        stroke="#64748b"
        strokeWidth="2"
      />
      {/* Capô */}
      <path d="M 95 125 Q 200 135 305 125 L 320 160 Q 200 170 80 160 Z" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="1.5" />
      {/* Faróis Dianteiros */}
      <polygon points="75,160 115,162 105,178 70,175" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.5" />
      <polygon points="325,160 285,162 295,178 330,175" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.5" />
      {/* Grade Frontal & Placa */}
      <rect x="140" y="165" width="120" height="25" rx="4" fill="#334155" stroke="#1e293b" strokeWidth="1.5" />
      <rect x="160" y="195" width="80" height="18" rx="2" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
      <text x="200" y="208" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#0f172a">FRENTE</text>
      {/* Rodas / Pneus dianteiros */}
      <rect x="52" y="180" width="14" height="40" rx="3" fill="#1e293b" />
      <rect x="334" y="180" width="14" height="40" rx="3" fill="#1e293b" />
      {/* Retrovisores */}
      <polygon points="85,115 55,110 60,128 85,125" fill="#e2e8f0" stroke="#475569" strokeWidth="1.5" />
      <polygon points="315,115 345,110 340,128 315,125" fill="#e2e8f0" stroke="#475569" strokeWidth="1.5" />
    </svg>
  );
}

function CarRearView() {
  return (
    <svg viewBox="0 0 400 250" className="w-full h-full p-4 pointer-events-none">
      <defs>
        <linearGradient id="rearGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="100%" stopColor="#e2e8f0" />
        </linearGradient>
      </defs>
      {/* Silhueta Traseira */}
      <path
        d="M 60 190 Q 55 130 90 90 Q 140 50 200 50 Q 260 50 310 90 Q 345 130 340 190 Q 340 215 320 220 L 80 220 Q 60 215 60 190 Z"
        fill="url(#rearGrad)"
        stroke="#475569"
        strokeWidth="3"
      />
      {/* Vidro Traseiro */}
      <path
        d="M 105 95 Q 145 68 200 68 Q 255 68 295 95 L 305 130 Q 200 120 95 130 Z"
        fill="#cbd5e1"
        stroke="#64748b"
        strokeWidth="2"
      />
      {/* Tampa do Porta-Malas */}
      <path d="M 95 130 Q 200 135 305 130 L 315 170 Q 200 175 85 170 Z" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="1.5" />
      {/* Lanternas Traseiras (Vermelho) */}
      <polygon points="70,155 110,157 105,175 68,172" fill="#f43f5e" stroke="#be123c" strokeWidth="1.5" />
      <polygon points="330,155 290,157 295,175 332,172" fill="#f43f5e" stroke="#be123c" strokeWidth="1.5" />
      {/* Suporte da Placa */}
      <rect x="160" y="165" width="80" height="20" rx="2" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
      <text x="200" y="179" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#0f172a">TRASEIRA</text>
      {/* Para-choque traseiro */}
      <path d="M 70 195 Q 200 205 330 195 L 325 218 Q 200 222 75 218 Z" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.5" />
      {/* Rodas / Pneus */}
      <rect x="52" y="180" width="14" height="40" rx="3" fill="#1e293b" />
      <rect x="334" y="180" width="14" height="40" rx="3" fill="#1e293b" />
    </svg>
  );
}

function CarSideView({ inverted = false }: { inverted?: boolean }) {
  return (
    <svg
      viewBox="0 0 450 200"
      className={cn("w-full h-full p-3 pointer-events-none", inverted && "scale-x-[-1]")}
    >
      <defs>
        <linearGradient id="sideGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="100%" stopColor="#e2e8f0" />
        </linearGradient>
      </defs>
      {/* Silhueta da Carroceria */}
      <path
        d="M 25 140 Q 20 120 40 115 L 75 110 L 130 65 Q 170 45 270 45 L 330 70 L 400 95 Q 430 105 425 130 L 420 145 Q 400 150 370 150 Q 360 115 325 115 Q 290 115 280 150 L 170 150 Q 160 115 125 115 Q 90 115 80 150 L 35 150 Q 20 150 25 140 Z"
        fill="url(#sideGrad)"
        stroke="#475569"
        strokeWidth="2.5"
      />
      {/* Janelas Laterais */}
      <path
        d="M 135 70 L 210 70 L 210 105 L 90 105 L 135 70 Z"
        fill="#cbd5e1"
        stroke="#64748b"
        strokeWidth="1.5"
      />
      <path
        d="M 220 70 L 270 70 L 320 90 L 320 105 L 220 105 Z"
        fill="#cbd5e1"
        stroke="#64748b"
        strokeWidth="1.5"
      />
      {/* Linhas das Portas */}
      <line x1="215" y1="70" x2="215" y2="150" stroke="#94a3b8" strokeWidth="1.5" />
      <line x1="100" y1="105" x2="100" y2="150" stroke="#94a3b8" strokeWidth="1.5" />
      <line x1="320" y1="105" x2="320" y2="150" stroke="#94a3b8" strokeWidth="1.5" />
      {/* Maçanetas */}
      <rect x="180" y="112" width="16" height="4" rx="2" fill="#475569" />
      <rect x="235" y="112" width="16" height="4" rx="2" fill="#475569" />
      {/* Roda Dianteira */}
      <circle cx="125" cy="150" r="28" fill="#1e293b" />
      <circle cx="125" cy="150" r="15" fill="#94a3b8" stroke="#475569" strokeWidth="2" />
      {/* Roda Traseira */}
      <circle cx="325" cy="150" r="28" fill="#1e293b" />
      <circle cx="325" cy="150" r="15" fill="#94a3b8" stroke="#475569" strokeWidth="2" />
      {/* Retrovisor */}
      <path d="M 105 95 L 85 92 L 88 105 Z" fill="#475569" />
    </svg>
  );
}

function CarTopView() {
  return (
    <svg viewBox="0 0 250 400" className="w-full h-full p-4 pointer-events-none">
      <defs>
        <linearGradient id="topGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="100%" stopColor="#e2e8f0" />
        </linearGradient>
      </defs>
      {/* Contorno Geral Superior do Veículo */}
      <path
        d="M 60 50 Q 125 30 190 50 Q 215 80 215 150 L 215 270 Q 215 350 190 370 Q 125 385 60 370 Q 35 350 35 270 L 35 150 Q 35 80 60 50 Z"
        fill="url(#topGrad)"
        stroke="#475569"
        strokeWidth="3"
      />
      {/* Capô Dianteiro */}
      <path d="M 60 50 Q 125 35 190 50 L 180 110 Q 125 105 70 110 Z" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="1.5" />
      <text x="125" y="85" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#64748b">FRENTE / CAPÔ</text>
      {/* Para-brisa Dianteiro */}
      <polygon points="70,110 180,110 175,150 75,150" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.5" />
      {/* Teto do Veículo */}
      <rect x="75" y="150" width="100" height="110" rx="4" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.5" />
      <text x="125" y="210" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#64748b">TETO</text>
      {/* Vidro Traseiro */}
      <polygon points="75,260 175,260 180,300 70,300" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.5" />
      {/* Tampa Traseira */}
      <path d="M 70 300 Q 125 305 180 300 L 190 370 Q 125 385 60 370 Z" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="1.5" />
      <text x="125" y="345" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#64748b">PORTA-MALAS</text>
    </svg>
  );
}
