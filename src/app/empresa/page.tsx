import type { Metadata } from "next";
import { LegalLayout } from "@/components/legal/LegalLayout";
import { Wrench, Shield, Zap, HeartHandshake } from "lucide-react";

export const metadata: Metadata = {
  title: "Quem Somos e Dados da Empresa · Drivem",
  description:
    "Conheça a história, propósito e dados regulatórios da Drivem Tecnologia Ltda., empresa brasileira focada em simplificar a gestão de oficinas mecânicas.",
};

export default function CompanyPage() {
  return (
    <LegalLayout
      title="Quem Somos & Dados Institucionais"
      badge="Transparência Corporativa · Brasil"
      icon="company"
    >
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">1. Nosso Propósito</h2>
        <p>
          O <strong>Drivem</strong> nasceu da vivência direta com o dia a dia pesado das oficinas mecânicas e centros automotivos
          brasileiros. Vimos de perto mecânicos talentosos e donos de oficina trabalhando até tarde, perdendo dinheiro com
          peças esquecidas, lidando com mal-entendidos por avarias prévias e presos a planilhas confusas ou sistemas legados que travam o computador.
        </p>
        <p>
          Nossa missão é direta: <strong>transformar o box de mecânica em uma máquina de produtividade e transparência</strong>. Criamos
          um software rápido, ágil no celular, sem enrolação técnica e focado no que importa: atender rápido, aprovar orçamentos no WhatsApp e encher o pátio com lucro previsível.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 pt-2">
        <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-2">
          <div className="size-10 rounded-xl bg-[#c8f135]/10 grid place-items-center text-[#c8f135] mb-3">
            <Zap className="size-5" />
          </div>
          <h3 className="font-bold text-white">Velocidade no Chão de Oficina</h3>
          <p className="text-xs text-white/60 leading-relaxed">
            Nada de telas lentas ou formulários intermináveis. Orçamento montado em 1 minuto e aprovado no celular do cliente com assinatura pelo dedo.
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-2">
          <div className="size-10 rounded-xl bg-[#c8f135]/10 grid place-items-center text-[#c8f135] mb-3">
            <Shield className="size-5" />
          </div>
          <h3 className="font-bold text-white">Blindagem Jurídica da Oficina</h3>
          <p className="text-xs text-white/60 leading-relaxed">
            Checklist com fotos das avarias tiradas pelo celular na entrada do veículo, eliminando cobranças indevidas e desconfiança de clientes.
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-2">
          <div className="size-10 rounded-xl bg-[#c8f135]/10 grid place-items-center text-[#c8f135] mb-3">
            <HeartHandshake className="size-5" />
          </div>
          <h3 className="font-bold text-white">Parceria sem Amarras</h3>
          <p className="text-xs text-white/60 leading-relaxed">
            Preço justo e único de R$ 79,90/mês, 30 dias grátis para testar e backup completo em 1 clique para você nunca ficar preso a nós.
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-2">
          <div className="size-10 rounded-xl bg-[#c8f135]/10 grid place-items-center text-[#c8f135] mb-3">
            <Wrench className="size-5" />
          </div>
          <h3 className="font-bold text-white">Feito para o Mecânico Real</h3>
          <p className="text-xs text-white/60 leading-relaxed">
            Desenvolvido ouvindo quem passa graxa na mão todos os dias. Sem termos difíceis de TI, com vocabulário simples e direto ao ponto.
          </p>
        </div>
      </section>

      <section className="space-y-4 pt-4">
        <h2 className="text-xl font-bold text-white">2. Dados Cadastrais e Regulatórios (Decreto nº 7.962/2013)</h2>
        <p>
          Em conformidade com a legislação brasileira de comércio eletrônico, apresentamos abaixo todas as informações
          institucionais de identificação da pessoa jurídica responsável pela operação do software:
        </p>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 space-y-4 text-sm">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <span className="text-xs font-semibold text-white/40 uppercase">Razão Social</span>
              <p className="font-bold text-white">DRIVEM TECNOLOGIA LTDA</p>
            </div>
            <div>
              <span className="text-xs font-semibold text-white/40 uppercase">Nome Fantasia</span>
              <p className="font-bold text-white">Drivem — Gestão Inteligente para Oficinas</p>
            </div>
            <div>
              <span className="text-xs font-semibold text-white/40 uppercase">CNPJ</span>
              <p className="font-mono font-bold text-white">00.000.000/0001-00</p>
            </div>
            <div>
              <span className="text-xs font-semibold text-white/40 uppercase">Atividade Principal (CNAE)</span>
              <p className="font-bold text-white">62.01-5-01 — Desenvolvimento de programas de computador sob encomenda e SaaS</p>
            </div>
            <div>
              <span className="text-xs font-semibold text-white/40 uppercase">Sede Administrativa</span>
              <p className="text-white">São Paulo / SP — Brasil</p>
            </div>
            <div>
              <span className="text-xs font-semibold text-white/40 uppercase">E-mail Institucional</span>
              <p className="text-[#c8f135] font-mono">contato@drivem.com.br</p>
            </div>
          </div>
        </div>
      </section>
    </LegalLayout>
  );
}
