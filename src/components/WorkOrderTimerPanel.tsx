"use client";

import { useEffect, useState, useTransition } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  History,
  Loader2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  TrendingUp,
  UserCheck,
  Wrench,
  X,
} from "lucide-react";
import {
  addManualTimeEntry,
  completeTimeEntry,
  deleteTimeEntry,
  pauseTimeEntry,
  resumeTimeEntry,
  startTimeEntry,
} from "@/actions/timer";
import { fmtDateTime } from "@/lib/format";
import type { TimeEntryStatus } from "@/lib/domain";

export interface TimeEntryItem {
  id: number;
  workOrderId: number;
  mechanicId: number | null;
  mechanicName?: string | null;
  serviceName: string;
  startedAt: Date | string | number;
  endedAt?: Date | string | number | null;
  durationSeconds: number;
  status: TimeEntryStatus;
  notes: string;
  createdAt: Date | string | number;
}

interface WorkOrderTimerPanelProps {
  workOrderId: number;
  mechanics: { id: number; name: string; specialty: string }[];
  orderMechanicId?: number | null;
  items: { id: number; type: "servico" | "peca"; description: string; unit?: string; quantity: number }[];
  timeEntries: TimeEntryItem[];
  readOnly?: boolean;
}

export function WorkOrderTimerPanel({
  workOrderId,
  mechanics,
  orderMechanicId,
  items,
  timeEntries,
  readOnly = false,
}: WorkOrderTimerPanelProps) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Serviços da OS elegíveis para apontamento
  const serviceItems = items.filter((i) => i.type === "servico");
  const defaultServiceName = serviceItems.length > 0 ? serviceItems[0].description : "Diagnóstico e mão de obra";

  // Form de novo início de cronômetro
  const [selectedService, setSelectedService] = useState(defaultServiceName);
  const [customService, setCustomService] = useState("");
  const [selectedMechanicId, setSelectedMechanicId] = useState<number | "">(
    orderMechanicId ? Number(orderMechanicId) : mechanics.length > 0 ? mechanics[0].id : ""
  );

  // Modal de apontamento manual
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [manualMinutes, setManualMinutes] = useState("60");
  const [manualNotes, setManualNotes] = useState("");

  // Cronômetro ao vivo: detecta se há apontamento com status 'running'
  const activeEntry = timeEntries.find((e) => e.status === "running");
  const [nowTimestamp, setNowTimestamp] = useState<number>(Date.now());

  useEffect(() => {
    if (!activeEntry) return;
    const interval = setInterval(() => {
      setNowTimestamp(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, [activeEntry]);

  // Cálculo de segundos decorridos no apontamento ativo
  const currentRunningSeconds = (() => {
    if (!activeEntry) return 0;
    const startMs = new Date(activeEntry.startedAt).getTime();
    const elapsedSinceStart = Math.max(0, Math.floor((nowTimestamp - startMs) / 1000));
    return (activeEntry.durationSeconds || 0) + elapsedSinceStart;
  })();

  // Formatação de segundos em HH:MM:SS
  function formatDuration(totalSeconds: number): string {
    const s = Math.max(0, totalSeconds);
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  // Cálculos de produtividade e comparativo
  const totalSecondsLogged = timeEntries.reduce((acc, e) => {
    if (e.status === "running" && e.id === activeEntry?.id) {
      return acc + currentRunningSeconds;
    }
    return acc + (e.durationSeconds || 0);
  }, 0);

  const totalMinutesLogged = Math.round(totalSecondsLogged / 60);
  const totalHoursLogged = (totalSecondsLogged / 3600).toFixed(1);

  // Horas orçadas (itens tipo 'servico')
  const totalEstimatedHours = serviceItems.reduce((acc, i) => {
    if (i.unit === "h") return acc + i.quantity;
    return acc + (i.quantity || 1); // fallback 1h por serviço
  }, 0);
  const totalEstimatedSeconds = Math.round(totalEstimatedHours * 3600);

  // Índice de eficiência (Tempo estimado vs Tempo real)
  const efficiencyRatio = totalSecondsLogged > 0 && totalEstimatedSeconds > 0
    ? Math.round((totalEstimatedSeconds / totalSecondsLogged) * 100)
    : null;

  // Ações do Cronômetro
  function handleStart() {
    setError(null);
    const serviceName = selectedService === "__custom__" ? customService.trim() : selectedService;
    if (!serviceName) {
      setError("Informe o nome do serviço a ser executado.");
      return;
    }

    startTransition(async () => {
      const res = await startTimeEntry({
        workOrderId,
        mechanicId: selectedMechanicId ? Number(selectedMechanicId) : null,
        serviceName,
      });
      if (!res.ok) setError(res.error || "Erro ao iniciar cronômetro");
    });
  }

  function handlePause(id: number) {
    setError(null);
    startTransition(async () => {
      const res = await pauseTimeEntry(id);
      if (!res.ok) setError(res.error || "Erro ao pausar");
    });
  }

  function handleResume(id: number) {
    setError(null);
    startTransition(async () => {
      const res = await resumeTimeEntry(id);
      if (!res.ok) setError(res.error || "Erro ao retomar");
    });
  }

  function handleComplete(id: number) {
    setError(null);
    startTransition(async () => {
      const res = await completeTimeEntry(id);
      if (!res.ok) setError(res.error || "Erro ao concluir");
    });
  }

  function handleDelete(id: number) {
    if (!confirm("Deseja realmente excluir este apontamento de horas?")) return;
    setError(null);
    startTransition(async () => {
      const res = await deleteTimeEntry(id);
      if (!res.ok) setError(res.error || "Erro ao excluir registro");
    });
  }

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const mins = Number(manualMinutes) || 0;
    if (mins <= 0) {
      setError("A duração em minutos deve ser maior que zero.");
      return;
    }
    const serviceName = selectedService === "__custom__" ? customService.trim() : selectedService;

    startTransition(async () => {
      const res = await addManualTimeEntry({
        workOrderId,
        mechanicId: selectedMechanicId ? Number(selectedMechanicId) : null,
        serviceName,
        durationMinutes: mins,
        notes: manualNotes,
      });
      if (!res.ok) {
        setError(res.error || "Erro ao registrar horas");
        return;
      }
      setManualModalOpen(false);
      setManualNotes("");
    });
  }

  return (
    <div className="space-y-6">
      {/* Alerta de erro */}
      {error && (
        <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-sm font-medium text-rose-700 ring-1 ring-inset ring-rose-200">
          <AlertCircle className="size-4 shrink-0" />
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="ml-auto text-rose-500 hover:text-rose-700">
            <X className="size-4" />
          </button>
        </div>
      )}

      {/* PAINEL COCKPIT DO CRONÔMETRO */}
      <div className="relative overflow-hidden rounded-2xl bg-stone-900 p-6 text-white shadow-xl ring-1 ring-white/10">
        
        {/* Glow decorativo de fundo */}
        <div className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-lime-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-16 size-64 rounded-full bg-emerald-500/10 blur-3xl" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          
          {/* Display Digital */}
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <span className="flex size-2 rounded-full bg-lime-400 animate-pulse" />
              <span className="text-[11px] font-mono uppercase tracking-widest text-lime-400/90 font-bold">
                {activeEntry ? "Box Ativo · Cronômetro em Execução" : "Box Operacional de Pátio"}
              </span>
            </div>

            {/* Mostrador Numérico Digital */}
            <div className="font-mono text-4xl sm:text-5xl font-black tracking-tight text-white tabular-nums drop-shadow-sm">
              {activeEntry ? formatDuration(currentRunningSeconds) : formatDuration(totalSecondsLogged)}
            </div>

            {/* Subtítulo informativo */}
            <p className="mt-2 text-xs text-stone-400">
              {activeEntry ? (
                <>
                  Executando: <b className="text-white">{activeEntry.serviceName}</b>
                  {activeEntry.mechanicName && (
                    <span> · Mecânico: <b className="text-lime-300">{activeEntry.mechanicName}</b></span>
                  )}
                </>
              ) : (
                <>
                  Total acumulado nesta OS: <b className="text-white">{totalHoursLogged} h</b> ({totalMinutesLogged} min)
                </>
              )}
            </p>
          </div>

          {/* Botões de Controle do Cronômetro */}
          {!readOnly && (
            <div className="flex flex-wrap items-center gap-2.5">
              {activeEntry ? (
                <>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => handlePause(activeEntry.id)}
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-stone-950 shadow-lg shadow-amber-500/20 hover:bg-amber-400 active:scale-95 transition"
                  >
                    {pending ? <Loader2 className="size-4 animate-spin" /> : <Pause className="size-4" />}
                    <span>Pausar</span>
                  </button>

                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => handleComplete(activeEntry.id)}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-stone-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 active:scale-95 transition"
                  >
                    {pending ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
                    <span>Concluir Serviço</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={handleStart}
                    className="inline-flex items-center gap-2 rounded-xl bg-lime-400 px-5 py-3 text-xs font-black tracking-wide text-stone-950 shadow-lg shadow-lime-400/25 hover:bg-lime-300 active:scale-95 transition"
                  >
                    {pending ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4 fill-stone-950" />}
                    <span>Iniciar Serviço</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setManualModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-3 text-xs font-semibold text-stone-200 hover:bg-white/15 transition"
                    title="Lançar horas já realizadas sem cronômetro"
                  >
                    <Plus className="size-3.5" />
                    <span>Lançar Manual</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Seletores de Contexto (Serviço & Mecânico) quando parado */}
        {!activeEntry && !readOnly && (
          <div className="mt-5 border-t border-stone-800 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-400 mb-1">
                Serviço a executar
              </label>
              <select
                value={selectedService}
                onChange={(e) => setSelectedService(e.target.value)}
                className="w-full rounded-xl bg-stone-800/90 border border-stone-700 px-3 py-2 text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-lime-400"
              >
                {serviceItems.map((item) => (
                  <option key={item.id} value={item.description}>
                    {item.description} ({item.quantity} {item.unit || "un"})
                  </option>
                ))}
                <option value="__custom__">+ Outro serviço avulso...</option>
              </select>

              {selectedService === "__custom__" && (
                <input
                  type="text"
                  placeholder="Nome do serviço técnico..."
                  value={customService}
                  onChange={(e) => setCustomService(e.target.value)}
                  className="mt-2 w-full rounded-xl bg-stone-800 border border-stone-700 px-3 py-1.5 text-xs text-white placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-lime-400"
                />
              )}
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-400 mb-1">
                Mecânico responsável no Box
              </label>
              <select
                value={selectedMechanicId}
                onChange={(e) => setSelectedMechanicId(e.target.value ? Number(e.target.value) : "")}
                className="w-full rounded-xl bg-stone-800/90 border border-stone-700 px-3 py-2 text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-lime-400"
              >
                <option value="">Oficina Geral</option>
                {mechanics.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.specialty || "Mecânica Geral"})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* METRICAS DE PRODUTIVIDADE & COMPARATIVO DE HORAS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        
        {/* Card 1: Horas Orçadas */}
        <div className="rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
            <span className="font-semibold">Horas Orçadas na OS</span>
            <Clock className="size-4 text-stone-400" />
          </div>
          <p className="text-2xl font-black text-stone-900 tabular-nums">
            {totalEstimatedHours.toFixed(1)} h
          </p>
          <p className="mt-1 text-[11px] text-stone-400">
            {serviceItems.length} serviços técnicos previstos
          </p>
        </div>

        {/* Card 2: Horas Reais Apontadas */}
        <div className="rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
            <span className="font-semibold">Tempo Real no Box</span>
            <Wrench className="size-4 text-brand-600" />
          </div>
          <p className="text-2xl font-black text-brand-700 tabular-nums">
            {totalHoursLogged} h
          </p>
          <p className="mt-1 text-[11px] text-stone-400">
            {totalMinutesLogged} minutos cronometrados
          </p>
        </div>

        {/* Card 3: Eficiência Operacional */}
        <div className="rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
            <span className="font-semibold">Eficiência da Equipe</span>
            <TrendingUp className="size-4 text-emerald-600" />
          </div>
          <p className={`text-2xl font-black tabular-nums ${
            efficiencyRatio && efficiencyRatio >= 100
              ? "text-emerald-600"
              : efficiencyRatio
                ? "text-amber-600"
                : "text-stone-400"
          }`}>
            {efficiencyRatio ? `${efficiencyRatio}%` : "---"}
          </p>
          <p className="mt-1 text-[11px] text-stone-500">
            {efficiencyRatio && efficiencyRatio >= 100
              ? "Excelente: executado dentro do prazo"
              : efficiencyRatio
                ? "Atenção: ultrapassou tempo orçado"
                : "Aguardando conclusão de serviços"}
          </p>
        </div>

      </div>

      {/* HISTÓRICO DE APONTAMENTOS REALIZADOS NESTA OS */}
      <div className="rounded-2xl border border-stone-200/90 bg-white shadow-sm overflow-hidden">
        <div className="flex items-center justify-between border-b border-stone-200/80 px-5 py-3.5 bg-stone-50/60">
          <div className="flex items-center gap-2">
            <History className="size-4 text-stone-500" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-700">
              Histórico de Apontamentos Técnicos ({timeEntries.length})
            </h3>
          </div>
          {!readOnly && (
            <button
              type="button"
              onClick={() => setManualModalOpen(true)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-800"
            >
              <Plus className="size-3" />
              <span>Adicionar manual</span>
            </button>
          )}
        </div>

        {timeEntries.length === 0 ? (
          <div className="p-8 text-center text-xs text-stone-400">
            Nenhum tempo apontado nesta Ordem de Serviço ainda. Inicie o cronômetro acima ao iniciar o serviço no box.
          </div>
        ) : (
          <div className="divide-y divide-stone-100">
            {timeEntries.map((entry) => {
              const isRunning = entry.status === "running";
              const isPaused = entry.status === "paused";
              const durationSecs = isRunning ? currentRunningSeconds : entry.durationSeconds;
              const mins = Math.max(1, Math.round(durationSecs / 60));

              return (
                <div key={entry.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-stone-50/70 transition">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-stone-900">{entry.serviceName}</span>
                      
                      {isRunning && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200 animate-pulse">
                          <span className="size-1.5 rounded-full bg-emerald-500" />
                          Em andamento
                        </span>
                      )}
                      {isPaused && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 ring-1 ring-inset ring-amber-200">
                          Pausado
                        </span>
                      )}
                      {entry.status === "completed" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-600 ring-1 ring-inset ring-stone-200">
                          <Check className="size-3 text-emerald-600" />
                          Concluído
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-stone-500">
                      Mecânico: <b className="text-stone-700">{entry.mechanicName || "Não atribuído"}</b> · Iniciado em {fmtDateTime(new Date(entry.startedAt))}
                      {entry.notes ? ` · (${entry.notes})` : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="font-mono text-sm font-bold text-stone-900 tabular-nums">
                        {formatDuration(durationSecs)}
                      </span>
                      <p className="text-[10px] text-stone-400 font-medium">({mins} min)</p>
                    </div>

                    {!readOnly && (
                      <div className="flex items-center gap-1">
                        {isPaused && (
                          <button
                            type="button"
                            disabled={pending}
                            onClick={() => handleResume(entry.id)}
                            className="rounded-lg p-1.5 text-stone-600 hover:bg-stone-200 hover:text-stone-900"
                            title="Retomar cronômetro"
                          >
                            <Play className="size-3.5 fill-stone-700" />
                          </button>
                        )}
                        {isRunning && (
                          <button
                            type="button"
                            disabled={pending}
                            onClick={() => handlePause(entry.id)}
                            className="rounded-lg p-1.5 text-stone-600 hover:bg-stone-200 hover:text-stone-900"
                            title="Pausar cronômetro"
                          >
                            <Pause className="size-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => handleDelete(entry.id)}
                          className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Excluir este apontamento"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* MODAL DE LANÇAMENTO MANUAL DE HORAS */}
      {manualModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl ring-1 ring-stone-900/10">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <div className="flex items-center gap-2">
                <Clock className="size-5 text-brand-600" />
                <h3 className="text-sm font-bold text-stone-900">Lançamento Manual de Horas</h3>
              </div>
              <button
                type="button"
                onClick={() => setManualModalOpen(false)}
                className="text-stone-400 hover:text-stone-700"
              >
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleManualSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Serviço Realizado
                </label>
                <select
                  value={selectedService}
                  onChange={(e) => setSelectedService(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  {serviceItems.map((item) => (
                    <option key={item.id} value={item.description}>
                      {item.description}
                    </option>
                  ))}
                  <option value="__custom__">+ Outro serviço avulso...</option>
                </select>

                {selectedService === "__custom__" && (
                  <input
                    type="text"
                    required
                    placeholder="Nome do serviço..."
                    value={customService}
                    onChange={(e) => setCustomService(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-1.5 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Duração (em minutos)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="1440"
                    required
                    value={manualMinutes}
                    onChange={(e) => setManualMinutes(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs font-mono font-bold text-stone-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                  <p className="mt-1 text-[10px] text-stone-400">
                    Ex: 45 min, 90 min (1,5h)
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Mecânico Responsável
                  </label>
                  <select
                    value={selectedMechanicId}
                    onChange={(e) => setSelectedMechanicId(e.target.value ? Number(e.target.value) : "")}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="">Oficina Geral</option>
                    {mechanics.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Observações Técnicas (Opcional)
                </label>
                <input
                  type="text"
                  placeholder="Ex: Troca concluída sem intercorrências..."
                  value={manualNotes}
                  onChange={(e) => setManualNotes(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setManualModalOpen(false)}
                  className="btn btn-ghost btn-sm"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={pending}
                  className="btn btn-primary btn-sm inline-flex items-center gap-1.5"
                >
                  {pending && <Loader2 className="size-3.5 animate-spin" />}
                  <span>Salvar Apontamento</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
