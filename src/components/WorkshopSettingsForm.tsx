"use client";

import { useState, useTransition } from "react";
import {
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  HardDrive,
  HeartHandshake,
  Loader2,
  Lock,
  MessageSquare,
  Plus,
  Save,
  Shield,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  Wrench,
} from "lucide-react";
import {
  saveWorkshopSettings,
  saveMechanic,
  toggleMechanicActive,
  deleteMechanic,
  type MechanicInput,
} from "@/actions/workshop";
import { Modal } from "@/components/Modal";
import { Card, Field, cn } from "@/components/ui";
import type { WorkshopConfig } from "@/lib/workshop";

import type { SubscriptionDetails } from "@/actions/subscription";

type MechanicRow = {
  id: number;
  name: string;
  specialty: string;
  commissionRate: number;
  active: boolean;
};

export type BackupStats = {
  customers: number;
  vehicles: number;
  workOrders: number;
  catalogItems: number;
};

export function WorkshopSettingsForm({
  initialConfig,
  initialTab,
  mechanics,
  backupStats,
  subscription,
}: {
  initialConfig: WorkshopConfig;
  initialTab?: "dados" | "pix" | "termos" | "mecanicos" | "pos_atendimento" | "backup" | "assinatura";
  mechanics: MechanicRow[];
  backupStats?: BackupStats;
  subscription?: SubscriptionDetails;
}) {
  const [activeTab, setActiveTab] = useState<
    "dados" | "pix" | "termos" | "mecanicos" | "pos_atendimento" | "backup" | "assinatura"
  >(initialTab || "dados");
  const [isPending, startTransition] = useTransition();
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form states
  const [config, setConfig] = useState<WorkshopConfig>(initialConfig);
  const [conditionsText, setConditionsText] = useState(
    initialConfig.commercialConditions.join("\n"),
  );

  // Modal mecânico
  const [mechanicModalOpen, setMechanicModalOpen] = useState(false);
  const [editingMechanic, setEditingMechanic] = useState<MechanicRow | null>(null);
  const [mechForm, setMechForm] = useState<MechanicInput>({
    name: "",
    specialty: "",
    commissionRate: 10,
  });

  function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSuccessMsg(null);
    setErrorMsg(null);

    startTransition(async () => {
      const res = await saveWorkshopSettings({
        ...config,
        commercialConditionsText: conditionsText,
      });

      if (!res.ok) {
        setErrorMsg(res.error || "Erro ao salvar.");
      } else {
        setSuccessMsg("Configurações da oficina salvas com sucesso!");
        setTimeout(() => setSuccessMsg(null), 4000);
      }
    });
  }

  function openNewMechanic() {
    setEditingMechanic(null);
    setMechForm({ name: "", specialty: "Geral", commissionRate: 10 });
    setMechanicModalOpen(true);
  }

  function openEditMechanic(m: MechanicRow) {
    setEditingMechanic(m);
    setMechForm({ name: m.name, specialty: m.specialty, commissionRate: m.commissionRate });
    setMechanicModalOpen(true);
  }

  function handleSaveMechanic(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveMechanic(editingMechanic ? editingMechanic.id : null, mechForm);
      if (res.ok) {
        setMechanicModalOpen(false);
      } else {
        alert(res.error || "Erro ao salvar mecânico");
      }
    });
  }

  function handleToggleMechanic(m: MechanicRow) {
    startTransition(async () => {
      await toggleMechanicActive(m.id, m.active);
    });
  }

  function handleDeleteMechanic(id: number) {
    if (!confirm("Tem certeza que deseja excluir este mecânico?")) return;
    startTransition(async () => {
      await deleteMechanic(id);
    });
  }

  return (
    <div className="space-y-6">
      {/* Abas Superiores Estilo Excel/Pílula de Fácil Acesso */}
      <div className="flex flex-wrap items-center gap-2 border-b border-line pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("dados")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all",
            activeTab === "dados"
              ? "bg-[#14151b] text-white shadow-sm"
              : "bg-white text-muted hover:text-ink border border-line",
          )}
        >
          <Building2 className="size-4 text-emerald-400" />
          Dados da Oficina
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("pix")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all",
            activeTab === "pix"
              ? "bg-[#14151b] text-white shadow-sm"
              : "bg-white text-muted hover:text-ink border border-line",
          )}
        >
          <CreditCard className="size-4 text-amber-400" />
          Cobrança & Chave Pix
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("termos")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all",
            activeTab === "termos"
              ? "bg-[#14151b] text-white shadow-sm"
              : "bg-white text-muted hover:text-ink border border-line",
          )}
        >
          <ShieldCheck className="size-4 text-sky-400" />
          Garantia CDC & Contrato
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("mecanicos")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all",
            activeTab === "mecanicos"
              ? "bg-[#14151b] text-white shadow-sm"
              : "bg-white text-muted hover:text-ink border border-line",
          )}
        >
          <Users className="size-4 text-violet-400" />
          Equipe de Mecânicos ({mechanics.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("pos_atendimento")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all",
            activeTab === "pos_atendimento"
              ? "bg-[#14151b] text-white shadow-sm"
              : "bg-white text-muted hover:text-ink border border-line",
          )}
        >
          <HeartHandshake className="size-4 text-pink-500" />
          Pós-Atendimento & Retenção
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("backup")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all",
            activeTab === "backup"
              ? "bg-[#14151b] text-white shadow-sm"
              : "bg-white text-muted hover:text-ink border border-line",
          )}
        >
          <Database className="size-4 text-emerald-500" />
          Segurança & Backup
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("assinatura")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all",
            activeTab === "assinatura"
              ? "bg-[#14151b] text-white shadow-sm"
              : "bg-white text-muted hover:text-ink border border-line",
          )}
        >
          <CreditCard className="size-4 text-emerald-400" />
          Assinatura & Plano
        </button>
      </div>

      {/* Alertas Visuais de Sucesso ou Erro */}
      {successMsg && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-bold text-emerald-800 animate-fade-in">
          <Check className="size-5 shrink-0 text-emerald-600" />
          {successMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-bold text-rose-800">
          {errorMsg}
        </div>
      )}

      {/* ABA 1: DADOS DA OFICINA */}
      {activeTab === "dados" && (
        <form onSubmit={handleSaveSettings} className="space-y-6">
          <Card
            title="Identificação Comercial da Oficina"
            description="Essas informações serão exibidas no topo do sistema, nas propostas comerciais e nas ordens de serviço impressas."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nome Fantasia (como os clientes conhecem)">
                <input
                  type="text"
                  required
                  value={config.name}
                  onChange={(e) => setConfig({ ...config, name: e.target.value })}
                  placeholder="Ex: Oficina Central"
                  className="input font-bold text-ink"
                />
              </Field>

              <Field label="Razão Social (empresa oficial)">
                <input
                  type="text"
                  value={config.legalName}
                  onChange={(e) => setConfig({ ...config, legalName: e.target.value })}
                  placeholder="Ex: Auto Mecânica Central Ltda."
                  className="input"
                />
              </Field>

              <Field label="CNPJ ou CPF">
                <input
                  type="text"
                  value={config.document}
                  onChange={(e) => setConfig({ ...config, document: e.target.value })}
                  placeholder="00.000.000/0001-00"
                  className="input font-mono"
                />
              </Field>

              <Field label="Inscrição Estadual (IE)">
                <input
                  type="text"
                  value={config.stateRegistration || ""}
                  onChange={(e) => setConfig({ ...config, stateRegistration: e.target.value })}
                  placeholder="Isento ou número da IE"
                  className="input font-mono"
                />
              </Field>

              <Field label="Telefone Fixo da Recepção">
                <input
                  type="text"
                  value={config.phone}
                  onChange={(e) => setConfig({ ...config, phone: e.target.value })}
                  placeholder="(11) 3456-7890"
                  className="input"
                />
              </Field>

              <Field label="WhatsApp Comercial (para envio de orçamentos e avisos)">
                <input
                  type="text"
                  required
                  value={config.whatsapp}
                  onChange={(e) => setConfig({ ...config, whatsapp: e.target.value })}
                  placeholder="(11) 98765-4321"
                  className="input font-bold text-emerald-800"
                />
              </Field>

              <Field label="E-mail da Oficina">
                <input
                  type="email"
                  value={config.email}
                  onChange={(e) => setConfig({ ...config, email: e.target.value })}
                  placeholder="contato@oficina.com.br"
                  className="input"
                />
              </Field>

              <Field label="Site ou Instagram">
                <input
                  type="text"
                  value={config.website || ""}
                  onChange={(e) => setConfig({ ...config, website: e.target.value })}
                  placeholder="www.oficina.com.br"
                  className="input"
                />
              </Field>

              <div className="sm:col-span-2">
                <Field label="Consultor Técnico ou Responsável da Oficina">
                  <input
                    type="text"
                    value={config.technician}
                    onChange={(e) => setConfig({ ...config, technician: e.target.value })}
                    placeholder="Nome do consultor ou mecânico chefe"
                    className="input font-medium"
                  />
                </Field>
              </div>
            </div>
          </Card>

          <Card
            title="Endereço da Oficina"
            description="Endereço impresso no rodapé de propostas e enviado para os clientes no WhatsApp."
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Field label="Logradouro (Rua / Av.)">
                  <input
                    type="text"
                    value={config.address.street}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        address: { ...config.address, street: e.target.value },
                      })
                    }
                    placeholder="Av. dos Bandeirantes"
                    className="input"
                  />
                </Field>
              </div>

              <Field label="Número">
                <input
                  type="text"
                  value={config.address.number}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      address: { ...config.address, number: e.target.value },
                    })
                  }
                  placeholder="123"
                  className="input font-bold"
                />
              </Field>

              <Field label="Complemento (Galpão / Box)">
                <input
                  type="text"
                  value={config.address.complement || ""}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      address: { ...config.address, complement: e.target.value },
                    })
                  }
                  placeholder="Galpão A"
                  className="input"
                />
              </Field>

              <Field label="Bairro">
                <input
                  type="text"
                  value={config.address.neighborhood}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      address: { ...config.address, neighborhood: e.target.value },
                    })
                  }
                  placeholder="Centro"
                  className="input"
                />
              </Field>

              <Field label="Cidade">
                <input
                  type="text"
                  value={config.address.city}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      address: { ...config.address, city: e.target.value },
                    })
                  }
                  placeholder="São Paulo"
                  className="input"
                />
              </Field>

              <Field label="Estado (UF)">
                <input
                  type="text"
                  maxLength={2}
                  value={config.address.state}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      address: { ...config.address, state: e.target.value.toUpperCase() },
                    })
                  }
                  placeholder="SP"
                  className="input font-bold uppercase"
                />
              </Field>

              <Field label="CEP">
                <input
                  type="text"
                  value={config.address.zipCode}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      address: { ...config.address, zipCode: e.target.value },
                    })
                  }
                  placeholder="00000-000"
                  className="input font-mono"
                />
              </Field>
            </div>
          </Card>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isPending}
              className="btn btn-primary !px-6 !py-3 text-sm font-bold shadow-md shadow-brand-500/20"
            >
              {isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              Salvar Dados da Oficina
            </button>
          </div>
        </form>
      )}

      {/* ABA 2: COBRANÇA & CHAVE PIX */}
      {activeTab === "pix" && (
        <form onSubmit={handleSaveSettings} className="space-y-6">
          <Card
            title="Chave Pix da Oficina para Recebimentos"
            description="Esta chave Pix é enviada automaticamente nos botões de cobrança do WhatsApp e na página de aprovação de orçamento para o cliente."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Tipo da Chave Pix">
                <select
                  value={config.pixKeyType}
                  onChange={(e) => setConfig({ ...config, pixKeyType: e.target.value })}
                  className="select font-bold text-ink"
                >
                  <option value="CNPJ">CNPJ</option>
                  <option value="CPF">CPF</option>
                  <option value="Celular">Celular / Telefone</option>
                  <option value="E-mail">E-mail</option>
                  <option value="Aleatória">Chave Aleatória (EVP)</option>
                </select>
              </Field>

              <Field label="Chave Pix">
                <input
                  type="text"
                  required
                  value={config.pixKey}
                  onChange={(e) => setConfig({ ...config, pixKey: e.target.value })}
                  placeholder="Digite sua chave Pix"
                  className="input font-bold font-mono text-emerald-800"
                />
              </Field>

              <div className="sm:col-span-2">
                <Field label="Nome do Titular / Razão Social no Banco">
                  <input
                    type="text"
                    value={config.pixRecipient}
                    onChange={(e) => setConfig({ ...config, pixRecipient: e.target.value })}
                    placeholder="Ex: Oficina Central Ltda - Banco Itaú"
                    className="input font-medium"
                  />
                  <p className="mt-1 text-xs text-muted">
                    O cliente confere esse nome no aplicativo do banco antes de confirmar a transferência.
                  </p>
                </Field>
              </div>
            </div>

            <div className="mt-5 rounded-2xl bg-amber-50/70 border border-amber-200/80 p-4">
              <p className="text-xs font-bold text-amber-900 uppercase tracking-wide">
                💡 Como isso ajuda no dia a dia da oficina?
              </p>
              <p className="mt-1 text-xs text-amber-800 leading-relaxed">
                Ao clicar em &quot;Cobrar pelo WhatsApp&quot; no módulo Financeiro ou quando o cliente abre o link da proposta no celular, o sistema já gera o texto pronto com a sua chave Pix e o saldo exato. Você não precisa ficar copiando e colando a chave manualmente.
              </p>
            </div>
          </Card>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isPending}
              className="btn btn-primary !px-6 !py-3 text-sm font-bold shadow-md shadow-brand-500/20"
            >
              {isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              Salvar Chave Pix
            </button>
          </div>
        </form>
      )}

      {/* ABA 3: TERMOS DO CDC & CONTRATO */}
      {activeTab === "termos" && (
        <form onSubmit={handleSaveSettings} className="space-y-6">
          <Card
            title="Termos de Garantia Legal (Código de Defesa do Consumidor)"
            description="Texto que protege a oficina e esclarece o cliente nas ordens de serviço e orçamentos impressos."
          >
            <div className="space-y-4">
              <Field label="Cláusula de Garantia Padrão">
                <textarea
                  rows={3}
                  value={config.defaultWarranty}
                  onChange={(e) => setConfig({ ...config, defaultWarranty: e.target.value })}
                  className="input !h-auto font-medium leading-relaxed"
                />
                <p className="mt-1 text-xs text-muted">
                  Recomendado: 90 dias conforme Art. 26 da Lei 8.078/1990 (CDC).
                </p>
              </Field>

              <Field label="Condições Comerciais e Normas da Oficina (uma por linha)">
                <textarea
                  rows={6}
                  value={conditionsText}
                  onChange={(e) => setConditionsText(e.target.value)}
                  className="input !h-auto font-mono text-xs leading-relaxed"
                />
                <p className="mt-1 text-xs text-muted">
                  Cada linha será exibida como um item com marcador nas propostas comerciais e fichas de entrega.
                </p>
              </Field>
            </div>
          </Card>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isPending}
              className="btn btn-primary !px-6 !py-3 text-sm font-bold shadow-md shadow-brand-500/20"
            >
              {isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              Salvar Termos de Garantia
            </button>
          </div>
        </form>
      )}

      {/* ABA 4: EQUIPE DE MECÂNICOS & COMISSÕES */}
      {activeTab === "mecanicos" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-ink">Mecânicos da Oficina</h2>
              <p className="text-xs text-muted">
                Cadastre a equipe e a porcentagem de comissão por mão de obra para apuração automática no Financeiro.
              </p>
            </div>
            <button
              type="button"
              onClick={openNewMechanic}
              className="btn btn-primary"
            >
              <Plus className="size-4" />
              Adicionar Mecânico
            </button>
          </div>

          <Card bodyClassName="p-0" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Mecânico</th>
                    <th>Especialidade</th>
                    <th className="text-center">Comissão</th>
                    <th className="text-center">Status</th>
                    <th className="text-right">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {mechanics.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-muted">
                        Nenhum mecânico cadastrado. Clique no botão acima para adicionar.
                      </td>
                    </tr>
                  ) : (
                    mechanics.map((m) => (
                      <tr key={m.id} className="row-hover">
                        <td className="font-bold text-ink">
                          <div className="flex items-center gap-2">
                            <span className="grid size-8 place-items-center rounded-full bg-stone-100 text-stone-700 font-bold text-xs">
                              {m.name.slice(0, 2).toUpperCase()}
                            </span>
                            <span>{m.name}</span>
                          </div>
                        </td>
                        <td className="text-muted">{m.specialty || "Manutenção Geral"}</td>
                        <td className="text-center">
                          <span className="inline-block rounded-full bg-emerald-100 text-emerald-800 font-bold px-2.5 py-0.5 text-xs">
                            {m.commissionRate}%
                          </span>
                        </td>
                        <td className="text-center">
                          <button
                            type="button"
                            onClick={() => handleToggleMechanic(m)}
                            className={cn(
                              "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold transition-all",
                              m.active
                                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                                : "bg-stone-100 text-stone-500 ring-1 ring-stone-200",
                            )}
                          >
                            {m.active ? "Ativo" : "Inativo"}
                          </button>
                        </td>
                        <td className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openEditMechanic(m)}
                              className="btn btn-secondary btn-sm"
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMechanic(m.id)}
                              className="btn btn-ghost btn-sm text-rose-600 hover:bg-rose-50"
                              title="Excluir"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ABA DE PÓS-ATENDIMENTO & RETENÇÃO */}
      {activeTab === "pos_atendimento" && (
        <form onSubmit={handleSaveSettings} className="space-y-6 animate-fade-in">
          {/* Banner de Boas-vindas / Visão Geral da Régua de Relacionamento */}
          <div className="relative overflow-hidden rounded-3xl border border-pink-200/90 bg-gradient-to-br from-pink-50/70 via-white to-white p-6 sm:p-8 text-stone-900 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-pink-300 bg-pink-100/70 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-pink-800">
                  <HeartHandshake className="size-3.5 text-pink-700" />
                  Régua Automática de Fidelização Drivem
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
                  Prazos dos Próximos Acompanhamentos
                </h3>
                <p className="text-sm text-stone-600 leading-relaxed">
                  Ao registrar a <strong>entrega do veículo</strong> em qualquer Ordem de Serviço, o Drivem agenda automaticamente as datas exatas de contato com o cliente na tela de <strong>Pós-atendimento</strong>. Configure abaixo quantos dias após a entrega cada lembrete deve vencer.
                </p>
              </div>
              <div className="hidden sm:flex size-20 rounded-2xl bg-pink-100/80 items-center justify-center shrink-0 shadow-inner">
                <HeartHandshake className="size-10 text-pink-600" />
              </div>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {/* 1. PESQUISA DE SATISFAÇÃO / FEEDBACK */}
            <Card
              title="1. Pesquisa de Satisfação"
              description="Avaliação pós-serviço e NPS"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1 text-xs font-bold text-amber-700">
                    <Sparkles className="size-3 text-amber-500" />
                    Recomendado: 2 a 3 dias
                  </span>
                </div>

                <Field label="Dias após a entrega">
                  <div className="relative">
                    <input
                      type="number"
                      min={1}
                      max={90}
                      required
                      value={config.followupDaysSatisfaction ?? 2}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          followupDaysSatisfaction: Number(e.target.value),
                        })
                      }
                      className="input font-bold tabular-nums pr-12 text-lg"
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted">
                      dias
                    </span>
                  </div>
                </Field>

                <p className="text-xs text-muted leading-relaxed">
                  Momento ideal para perguntar se o veículo ficou perfeito, demonstrar atenção profissional e enviar o link de avaliação 5 estrelas.
                </p>
              </div>
            </Card>

            {/* 2. CHECAGEM DE GARANTIA / RETORNO */}
            <Card
              title="2. Checagem de Garantia"
              description="Retorno preventivo da OS"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 border border-sky-200 px-2.5 py-1 text-xs font-bold text-sky-700">
                    <ShieldCheck className="size-3 text-sky-500" />
                    Padrão: 30 dias
                  </span>
                </div>

                <Field label="Dias após a entrega">
                  <div className="relative">
                    <input
                      type="number"
                      min={7}
                      max={180}
                      required
                      value={config.followupDaysWarranty ?? 30}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          followupDaysWarranty: Number(e.target.value),
                        })
                      }
                      className="input font-bold tabular-nums pr-12 text-lg"
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted">
                      dias
                    </span>
                  </div>
                </Field>

                <p className="text-xs text-muted leading-relaxed">
                  Certifica se o conserto permanece impecável após 1 mês de uso rodoviário ou urbano, prevenindo problemas antes do fim da garantia de 90 dias.
                </p>
              </div>
            </Card>

            {/* 3. REVISÃO PERIÓDICA / RETENÇÃO */}
            <Card
              title="3. Lembrete de Revisão"
              description="Troca de óleo e manutenção"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-bold text-emerald-700">
                    <Calendar className="size-3 text-emerald-500" />
                    Recomendado: 180 dias (~6 meses)
                  </span>
                </div>

                <Field label="Dias após a entrega">
                  <div className="relative">
                    <input
                      type="number"
                      min={30}
                      max={730}
                      required
                      value={config.followupDaysReview ?? 180}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          followupDaysReview: Number(e.target.value),
                        })
                      }
                      className="input font-bold tabular-nums pr-12 text-lg"
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted">
                      dias
                    </span>
                  </div>
                </Field>

                <p className="text-xs text-muted leading-relaxed">
                  O lembrete mais rentável da oficina. Convida o motorista a retornar para troca de óleo, filtros, freios e alinhamento periódico.
                </p>
              </div>
            </Card>
          </div>

          {/* Barra de Salvamento */}
          <div className="flex items-center justify-between rounded-2xl border border-line bg-card p-5 shadow-xs">
            <div className="text-xs text-muted">
              Novas ordens de serviço entregues seguirão automaticamente estes intervalos.
            </div>
            <button
              type="submit"
              disabled={isPending}
              className="btn btn-primary px-6"
            >
              {isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Salvando Prazos...
                </>
              ) : (
                <>
                  <Save className="size-4" />
                  Salvar Prazos de Pós-Atendimento
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* ABA 5: SEGURANÇA & BACKUP DOS DADOS */}
      {activeTab === "backup" && (
        <div className="space-y-6">
          {/* Banner de Garantia Anti-Lock-in (Design Claro & Elegante) */}
          <div className="relative overflow-hidden rounded-3xl border border-emerald-200/90 bg-gradient-to-br from-emerald-50/70 via-white to-white p-6 sm:p-8 text-stone-900 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300 bg-emerald-100/70 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                  <ShieldCheck className="size-3.5 text-emerald-700" />
                  Garantia Anti-Lock-in Drivem
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
                  Seus dados pertencem 100% à sua oficina. Sem amarras.
                </h3>
                <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                  Você nunca fica preso a nós. Baixe a qualquer momento uma cópia integral de todo o histórico do seu negócio em formatos abertos (JSON estruturado e planilhas CSV para abrir no Excel).
                </p>
              </div>

              <div className="shrink-0 flex flex-col items-center justify-center rounded-2xl border border-emerald-200/80 bg-white p-4 text-center min-w-[170px] shadow-sm">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
                  <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                  Nuvem Segura Ativa
                </div>
                <span className="text-[10px] text-stone-500 mt-1 font-medium">Postgres & Storage Ativos</span>
                <span className="mt-2 text-xs font-mono font-bold text-stone-700 bg-stone-100 border border-stone-200 px-2.5 py-0.5 rounded-lg">
                  Supabase & Vercel
                </span>
              </div>
            </div>

            {/* Métricas do Banco de Dados da Oficina */}
            <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 border-t border-emerald-100">
              <div className="rounded-2xl border border-stone-200/80 bg-white p-4 text-center shadow-xs">
                <div className="text-2xl sm:text-3xl font-black text-stone-900 font-mono">
                  {backupStats?.customers ?? 0}
                </div>
                <div className="text-[11px] font-bold text-stone-500 uppercase mt-0.5 tracking-wide">
                  Clientes Cadastrados
                </div>
              </div>

              <div className="rounded-2xl border border-stone-200/80 bg-white p-4 text-center shadow-xs">
                <div className="text-2xl sm:text-3xl font-black text-stone-900 font-mono">
                  {backupStats?.vehicles ?? 0}
                </div>
                <div className="text-[11px] font-bold text-stone-500 uppercase mt-0.5 tracking-wide">
                  Veículos & Placas
                </div>
              </div>

              <div className="rounded-2xl border border-stone-200/80 bg-white p-4 text-center shadow-xs">
                <div className="text-2xl sm:text-3xl font-black text-stone-900 font-mono">
                  {backupStats?.workOrders ?? 0}
                </div>
                <div className="text-[11px] font-bold text-stone-500 uppercase mt-0.5 tracking-wide">
                  Ordens de Serviço
                </div>
              </div>

              <div className="rounded-2xl border border-stone-200/80 bg-white p-4 text-center shadow-xs">
                <div className="text-2xl sm:text-3xl font-black text-stone-900 font-mono">
                  {backupStats?.catalogItems ?? 0}
                </div>
                <div className="text-[11px] font-bold text-stone-500 uppercase mt-0.5 tracking-wide">
                  Itens no Catálogo
                </div>
              </div>
            </div>
          </div>

          {/* Cards de Download / Exportação em 1 Clique */}
          <Card
            title="Exportação Completa e Download em 1 Clique"
            description="Escolha o formato desejado para baixar uma cópia imediata dos arquivos no seu computador ou celular."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              {/* Opção 1: Backup Integral JSON */}
              <div className="flex flex-col justify-between rounded-2xl border-2 border-emerald-500/30 bg-emerald-50/20 p-5 transition hover:border-emerald-500/60">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600/10 text-emerald-700 px-2.5 py-1 text-xs font-bold">
                      <HardDrive className="size-4" />
                      Backup Master Integral
                    </span>
                    <span className="text-[11px] font-mono font-bold text-stone-400">.JSON</span>
                  </div>
                  <h4 className="text-base font-bold text-ink">Banco Completo da Oficina</h4>
                  <p className="mt-1 text-xs text-muted leading-relaxed">
                    Contém todas as tabelas: clientes, veículos, OS, itens, orçamentos, apontamentos de mecânicos e recebimentos. Formato padrão para restauração técnica ou segurança fria.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-line">
                  <a
                    href="/api/backup?type=json"
                    download
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-700 active:scale-95 transition"
                  >
                    <Download className="size-4" />
                    Baixar Backup Master (.json)
                  </a>
                </div>
              </div>

              {/* Opção 2: Planilha de Clientes e Veículos CSV */}
              <div className="flex flex-col justify-between rounded-2xl border border-line bg-card p-5 transition hover:border-brand-300">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 text-sky-700 px-2.5 py-1 text-xs font-bold">
                      <FileSpreadsheet className="size-4 text-sky-600" />
                      Planilha Excel
                    </span>
                    <span className="text-[11px] font-mono font-bold text-stone-400">.CSV</span>
                  </div>
                  <h4 className="text-base font-bold text-ink">Clientes & Veículos</h4>
                  <p className="mt-1 text-xs text-muted leading-relaxed">
                    Lista completa com nomes, telefones/WhatsApp, e-mails, placas, modelos e datas de cadastro prontos para mala direta, Excel ou Google Sheets.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-line">
                  <a
                    href="/api/backup?type=customers_csv"
                    download
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 py-3 text-xs font-extrabold text-white shadow-sm hover:bg-black active:scale-95 transition"
                  >
                    <Download className="size-4 text-[#cbf348]" />
                    Exportar Clientes (.csv)
                  </a>
                </div>
              </div>

              {/* Opção 3: Planilha de Ordens de Serviço CSV */}
              <div className="flex flex-col justify-between rounded-2xl border border-line bg-card p-5 transition hover:border-brand-300">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 text-amber-700 px-2.5 py-1 text-xs font-bold">
                      <FileSpreadsheet className="size-4 text-amber-600" />
                      Histórico Operacional
                    </span>
                    <span className="text-[11px] font-mono font-bold text-stone-400">.CSV</span>
                  </div>
                  <h4 className="text-base font-bold text-ink">Ordens de Serviço (OS)</h4>
                  <p className="mt-1 text-xs text-muted leading-relaxed">
                    Histórico detalhado de todas as ordens de serviço, status, valores cobrados, descontos, peças, mão de obra e datas de entrega.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-line">
                  <a
                    href="/api/backup?type=orders_csv"
                    download
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 py-3 text-xs font-extrabold text-white shadow-sm hover:bg-black active:scale-95 transition"
                  >
                    <Download className="size-4 text-[#cbf348]" />
                    Exportar Ordens de Serviço (.csv)
                  </a>
                </div>
              </div>

              {/* Opção 4: Planilha de Peças & Catálogo CSV */}
              <div className="flex flex-col justify-between rounded-2xl border border-line bg-card p-5 transition hover:border-brand-300">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-violet-50 text-violet-700 px-2.5 py-1 text-xs font-bold">
                      <FileSpreadsheet className="size-4 text-violet-600" />
                      Estoque & Preços
                    </span>
                    <span className="text-[11px] font-mono font-bold text-stone-400">.CSV</span>
                  </div>
                  <h4 className="text-base font-bold text-ink">Catálogo de Peças & Serviços</h4>
                  <p className="mt-1 text-xs text-muted leading-relaxed">
                    Tabela de precificação com códigos SKU, unidades, preços de venda, custos unitários e níveis de estoque mínimo.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-line">
                  <a
                    href="/api/backup?type=catalog_csv"
                    download
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 py-3 text-xs font-extrabold text-white shadow-sm hover:bg-black active:scale-95 transition"
                  >
                    <Download className="size-4 text-[#cbf348]" />
                    Exportar Catálogo (.csv)
                  </a>
                </div>
              </div>
            </div>
          </Card>

          {/* Dúvidas Frequentes sobre Segurança */}
          <Card
            title="Dúvidas Frequentes sobre Segurança e Seus Dados"
            description="Entenda como seus registros ficam protegidos 24 horas por dia contra perdas ou falhas de computadores."
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-line bg-stone-50/50 p-4 space-y-1.5">
                <h5 className="text-sm font-bold text-ink flex items-center gap-2">
                  <Lock className="size-4 text-emerald-600" /> E se meu PC quebrar?
                </h5>
                <p className="text-xs text-muted leading-relaxed">
                  Nada é perdido. Se o computador do balcão queimar ou for roubado, basta abrir o navegador em outro computador ou no celular e fazer login. Seus dados continuam intactos na nuvem.
                </p>
              </div>

              <div className="rounded-2xl border border-line bg-stone-50/50 p-4 space-y-1.5">
                <h5 className="text-sm font-bold text-ink flex items-center gap-2">
                  <FileSpreadsheet className="size-4 text-sky-600" /> Abre no Excel?
                </h5>
                <p className="text-xs text-muted leading-relaxed">
                  Sim! Nossos arquivos CSV utilizam codificação UTF-8 com BOM e separador de ponto e vírgula, formatados sob medida para o Excel e LibreOffice em português do Brasil.
                </p>
              </div>

              <div className="rounded-2xl border border-line bg-stone-50/50 p-4 space-y-1.5">
                <h5 className="text-sm font-bold text-ink flex items-center gap-2">
                  <Shield className="size-4 text-violet-600" /> Como restauro os dados?
                </h5>
                <p className="text-xs text-muted leading-relaxed">
                  O arquivo Master JSON preserva as relações originais entre clientes e carros. Caso precise restaurar ou migrar sua conta, nosso suporte realiza o procedimento sem custos adicionais.
                </p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* ABA 6: ASSINATURA & PLANO (STRIPE) */}
      {activeTab === "assinatura" && (
        <div className="space-y-6">
          {/* Card do Status da Assinatura */}
          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#14151b] p-6 sm:p-8 text-white shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#cbf348]/30 bg-[#cbf348]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#cbf348]">
                  <CreditCard className="size-3.5" />
                  Plano Operacional da Oficina
                </div>
                <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  Drivem Pro — Gestão Completa
                </h3>
                <p className="text-xs sm:text-sm text-stone-300">
                  R$ 79,90 / mês · Todas as ferramentas 100% liberadas sem limites de OS ou mecânicos.
                </p>
              </div>

              {/* Status Badge */}
              <div className="flex flex-col items-start sm:items-end gap-2 shrink-0">
                {subscription?.status === "active" ? (
                  <span className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 px-4 py-2 text-xs font-bold text-emerald-400">
                    <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
                    Assinatura Ativa
                  </span>
                ) : subscription?.status === "past_due" ? (
                  <span className="inline-flex items-center gap-2 rounded-2xl bg-amber-500/20 border border-amber-500/30 px-4 py-2 text-xs font-bold text-amber-400">
                    <span className="size-2 rounded-full bg-amber-400" />
                    Pagamento Pendente
                  </span>
                ) : subscription?.status === "canceled" ? (
                  <span className="inline-flex items-center gap-2 rounded-2xl bg-rose-500/20 border border-rose-500/30 px-4 py-2 text-xs font-bold text-rose-400">
                    <span className="size-2 rounded-full bg-rose-400" />
                    Assinatura Cancelada
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 rounded-2xl bg-[#cbf348]/20 border border-[#cbf348]/30 px-4 py-2 text-xs font-bold text-[#cbf348]">
                    <span className="size-2 rounded-full bg-[#cbf348] animate-pulse" />
                    Período de Teste Gratuito
                  </span>
                )}

                {subscription?.status === "trialing" && subscription?.trialEndsAt && (
                  <p className="text-[11px] text-stone-400">
                    Degustação gratuita até: <strong className="text-white">{subscription.trialEndsAt}</strong>
                  </p>
                )}

                {subscription?.status === "active" && subscription?.currentPeriodEnd && (
                  <p className="text-[11px] text-stone-400">
                    Próxima renovação: <strong className="text-white">{subscription.currentPeriodEnd}</strong>
                  </p>
                )}
              </div>
            </div>

            {/* Ações da Assinatura (Checkout ou Portal) */}
            <div className="mt-8 flex flex-wrap items-center gap-3 pt-6 border-t border-white/10">
              {subscription?.status === "active" ? (
                <a
                  href="/api/stripe/portal"
                  className="inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-xs font-black text-black hover:bg-stone-200 transition shadow-sm active:scale-95"
                >
                  <CreditCard className="size-4" />
                  Gerenciar Cartão e Faturas (Portal Stripe)
                </a>
              ) : (
                <a
                  href="/api/stripe/checkout"
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#cbf348] px-6 py-3.5 text-xs font-black text-black hover:brightness-105 transition shadow-lg shadow-[#cbf348]/20 active:scale-95"
                >
                  <CreditCard className="size-4" />
                  {subscription?.status === "canceled"
                    ? "Reativar Assinatura (R$ 79,90/mês)"
                    : "Ativar Assinatura Drivem Pro"}
                </a>
              )}

              {subscription?.hasSubscription && (
                <a
                  href="/api/stripe/portal"
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/15 px-5 py-3.5 text-xs font-bold text-white/80 hover:bg-white/10 transition"
                >
                  Ver Histórico de Faturas & Recibos
                </a>
              )}
            </div>
          </div>

          {/* O que está incluído */}
          <Card
            title="O Que Está Incluso no Seu Plano"
            description="Sem taxas ocultas, sem módulos adicionais pagos à parte e sem surpresas no fim do mês."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-start gap-3 rounded-2xl border border-line bg-card p-4">
                <CheckCircle2 className="size-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-bold text-ink">Ordens de Serviço e Orçamentos Ilimitados</h4>
                  <p className="text-xs text-muted mt-0.5">
                    Abra quantas OS precisar no mês sem nenhum custo extra por volume.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-line bg-card p-4">
                <CheckCircle2 className="size-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-bold text-ink">Aprovação no WhatsApp com Assinatura Touch</h4>
                  <p className="text-xs text-muted mt-0.5">
                    Seu cliente recebe o link seguro e assina na tela do celular com o dedo.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-line bg-card p-4">
                <CheckCircle2 className="size-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-bold text-ink">Painel TV de Pátio em Tempo Real</h4>
                  <p className="text-xs text-muted mt-0.5">
                    Projete o status dos veículos em qualquer Smart TV ou monitor da oficina.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-line bg-card p-4">
                <CheckCircle2 className="size-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-bold text-ink">Segurança e Backup Completo em 1 Clique</h4>
                  <p className="text-xs text-muted mt-0.5">
                    Baixe planilhas e o banco master da oficina sempre que desejar. Seus dados são seus.
                  </p>
                </div>
              </div>
            </div>
          </Card>

          {/* Garantia e Segurança do Pagamento */}
          <div className="rounded-2xl border border-line bg-stone-50 p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-xs text-muted">
              <ShieldCheck className="size-5 text-emerald-600 shrink-0" />
              <span>
                Processamento oficial e seguro via <strong>Stripe Payments</strong> com criptografia nível bancário (PCI-DSS Level 1). Cancele quando quiser com 1 clique.
              </span>
            </div>
            <div className="flex gap-3 text-xs font-semibold shrink-0">
              <a href="/reembolso" target="_blank" className="text-brand-600 hover:underline">
                Política de Cancelamento
              </a>
              <span>·</span>
              <a href="/termos" target="_blank" className="text-brand-600 hover:underline">
                Termos de Uso
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Cadastro / Edição de Mecânico */}
      <Modal
        open={mechanicModalOpen}
        onClose={() => setMechanicModalOpen(false)}
        title={editingMechanic ? "Editar Mecânico" : "Novo Mecânico da Equipe"}
      >
        <form onSubmit={handleSaveMechanic} className="space-y-4">
          <Field label="Nome Completo do Mecânico">
            <input
              type="text"
              required
              value={mechForm.name}
              onChange={(e) => setMechForm({ ...mechForm, name: e.target.value })}
              placeholder="Ex: Carlos Mendes"
              className="input font-bold"
              autoFocus
            />
          </Field>

          <Field label="Especialidade Principal">
            <input
              type="text"
              value={mechForm.specialty}
              onChange={(e) => setMechForm({ ...mechForm, specialty: e.target.value })}
              placeholder="Ex: Motor, Suspensão, Elétrica, Injeção"
              className="input"
            />
          </Field>

          <Field label="Taxa de Comissão (% sobre a mão de obra)">
            <div className="relative">
              <input
                type="number"
                min={0}
                max={100}
                required
                value={mechForm.commissionRate}
                onChange={(e) =>
                  setMechForm({ ...mechForm, commissionRate: Number(e.target.value) })
                }
                className="input font-bold tabular-nums pr-8"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 font-bold">
                %
              </span>
            </div>
            <p className="mt-1 text-xs text-muted">
              Exemplo: 10% significa que o mecânico recebe R$ 10 a cada R$ 100 de serviços concluídos.
            </p>
          </Field>

          <div className="mt-6 flex justify-end gap-2 pt-2 border-t border-line">
            <button
              type="button"
              onClick={() => setMechanicModalOpen(false)}
              className="btn btn-secondary"
            >
              Cancelar
            </button>
            <button type="submit" disabled={isPending} className="btn btn-primary">
              {isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              Salvar Mecânico
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
