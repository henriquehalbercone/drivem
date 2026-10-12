import type { Metadata } from "next";
import { LegalLayout } from "@/components/legal/LegalLayout";
import { MessageCircle, Mail, Clock, HelpCircle, FileSpreadsheet } from "lucide-react";

export const metadata: Metadata = {
  title: "Contato e Suporte Oficial · Drivem",
  description:
    "Fale com o time de suporte e atendimento técnico do Drivem. Atendimento humanizado via WhatsApp e e-mail para donos de oficinas mecânicas.",
};

export default function ContactPage() {
  return (
    <LegalLayout
      title="Central de Contato & Suporte Técnico"
      badge="Atendimento Humanizado · Brasil"
      icon="contact"
    >
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">1. Como Podemos Ajudar Você Hoje?</h2>
        <p>
          Nosso atendimento é feito por especialistas que entendem a realidade de uma oficina mecânica. Seja para tirar dúvidas
          sobre o sistema, solicitar importação gratuita da sua planilha de clientes ou tratar de questões financeiras, escolha o canal mais prático para você:
        </p>

        <div className="grid gap-5 sm:grid-cols-2 pt-2">
          {/* Card WhatsApp */}
          <div className="rounded-3xl border border-[#c8f135]/40 bg-[#0c0e14] p-6 flex flex-col justify-between">
            <div>
              <div className="size-12 rounded-2xl bg-[#c8f135]/15 grid place-items-center text-[#c8f135] mb-4">
                <MessageCircle className="size-6" />
              </div>
              <span className="text-[11px] font-bold text-[#c8f135] uppercase tracking-wider">Canal Mais Rápido</span>
              <h3 className="text-xl font-bold text-white mt-1">WhatsApp de Suporte</h3>
              <p className="mt-2 text-xs text-white/60 leading-relaxed">
                Ideal para dúvidas operacionais no pátio, ajuda com ordens de serviço ou suporte urgente.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-white/10">
              <a
                href="https://wa.me/5511999999999"
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#c8f135] py-3.5 text-xs font-black text-black transition hover:brightness-105 active:scale-95"
              >
                <MessageCircle className="size-4" />
                Iniciar Conversa no WhatsApp
              </a>
            </div>
          </div>

          {/* Card E-mail */}
          <div className="rounded-3xl border border-white/10 bg-[#0c0e14] p-6 flex flex-col justify-between">
            <div>
              <div className="size-12 rounded-2xl bg-white/[0.06] grid place-items-center text-white mb-4">
                <Mail className="size-6 text-[#c8f135]" />
              </div>
              <span className="text-[11px] font-bold text-white/50 uppercase tracking-wider">Formal & Financeiro</span>
              <h3 className="text-xl font-bold text-white mt-1">Atendimento por E-mail</h3>
              <p className="mt-2 text-xs text-white/60 leading-relaxed">
                Envio de planilhas de importação, questões de faturamento, DPO/privacidade ou parcerias comerciais.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-white/10 space-y-2 text-xs">
              <div className="flex justify-between items-center text-white/70">
                <span>Suporte Geral:</span>
                <a href="mailto:suporte@drivem.com.br" className="font-mono text-[#c8f135] hover:underline">suporte@drivem.com.br</a>
              </div>
              <div className="flex justify-between items-center text-white/70">
                <span>Financeiro / Reembolso:</span>
                <a href="mailto:financeiro@drivem.com.br" className="font-mono text-[#c8f135] hover:underline">financeiro@drivem.com.br</a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4 pt-6">
        <h2 className="text-xl font-bold text-white">2. Horários de Atendimento & SLA</h2>
        <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-3">
          <div className="flex items-center gap-3">
            <Clock className="size-5 text-[#c8f135]" />
            <div className="text-sm font-semibold text-white">Horário de Funcionamento do Suporte</div>
          </div>
          <p className="text-xs text-white/70 leading-relaxed">
            De <strong>segunda a sexta-feira, das 08h00 às 18h00 (Horário de Brasília)</strong>. Mensagens enviadas fora do horário comercial são registradas em fila e priorizadas logo no primeiro horário do dia útil seguinte.
          </p>
          <div className="border-t border-white/[0.08] pt-3 text-xs text-white/50">
            Tempo médio de primeira resposta no WhatsApp comercial: <strong>menos de 15 minutos</strong>.
          </div>
        </div>
      </section>

      <section className="space-y-4 pt-4">
        <h2 className="text-xl font-bold text-white">3. Serviços Adicionais Gratuitos</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 flex gap-3">
            <FileSpreadsheet className="size-5 text-[#c8f135] shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-bold text-white">Migração de Planilhas Sem Custo</h4>
              <p className="mt-1 text-xs text-white/60">
                Envie sua planilha Excel de clientes e carros para nosso e-mail e nosso time formata e importa tudo para você em até 48 horas.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 flex gap-3">
            <HelpCircle className="size-5 text-[#c8f135] shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-bold text-white">Treinamento Inicial em Vídeo</h4>
              <p className="mt-1 text-xs text-white/60">
                Vídeos curtos de 2 minutos ensinando a abrir uma OS, tirar fotos e mandar orçamento pelo WhatsApp.
              </p>
            </div>
          </div>
        </div>
      </section>
    </LegalLayout>
  );
}
