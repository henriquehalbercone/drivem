import type { Metadata } from "next";
import { LegalLayout } from "@/components/legal/LegalLayout";
import { CheckCircle2 } from "lucide-react";

export const metadata: Metadata = {
  title: "Política de Cancelamento e Reembolso · Drivem",
  description:
    "Sem fidelidade, sem contratos e sem burocracia. Entenda como funciona o cancelamento em 1 clique, período de teste de 30 dias gratuitos e a política de reembolso do Drivem.",
};

export default function RefundPage() {
  return (
    <LegalLayout
      title="Política de Cancelamento, Reembolso e Devolução"
      badge="Código de Defesa do Consumidor · Decreto 7.962/2013"
      icon="refund"
    >
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">1. Princípio da Transparência e Sem Fidelidade</h2>
        <p>
          Acreditamos que você deve continuar usando o <strong>Drivem</strong> porque ele realmente gera lucro e organização para sua
          oficina mecânica, e nunca porque está amarrado a uma cláusula contratual de permanência.
        </p>
        <div className="grid gap-4 sm:grid-cols-3 pt-2">
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 text-center">
            <CheckCircle2 className="size-6 text-[#c8f135] mx-auto mb-2" />
            <div className="text-sm font-bold text-white">Zero Fidelidade</div>
            <p className="mt-1 text-xs text-white/50">Cancele quando quiser, sem prazos de carência nem taxas rescisórias.</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 text-center">
            <CheckCircle2 className="size-6 text-[#c8f135] mx-auto mb-2" />
            <div className="text-sm font-bold text-white">Cancelamento em 1 Clique</div>
            <p className="mt-1 text-xs text-white/50">Direto no painel de configurações ou no portal Stripe, sem precisar ligar para ninguém.</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 text-center">
            <CheckCircle2 className="size-6 text-[#c8f135] mx-auto mb-2" />
            <div className="text-sm font-bold text-white">Dados Preservados</div>
            <p className="mt-1 text-xs text-white/50">Baixe seu backup completo antes ou durante o cancelamento.</p>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">2. Período de Teste Gratuito de 30 Dias</h2>
        <p>
          Oferecemos a todas as novas oficinas cadastradas um período de degustação operacional de{" "}
          <strong>30 (trinta) dias corridos</strong> totalmente gratuitos, com acesso integral a 100% das ferramentas do sistema.
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-white/80">
          <li>Durante os 30 dias de teste, nenhuma cobrança será efetuada no seu cartão ou gerada via Pix;</li>
          <li>Caso você decida não continuar utilizando o Drivem durante esse período, basta não contratar a assinatura ao término do teste; sua conta não gerará nenhuma pendência financeira;</li>
          <li>Você terá acesso total à ferramenta de backup para exportar todos os clientes e OS que lançou durante o teste.</li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">3. Direito de Arrependimento e Reembolso em 7 Dias</h2>
        <p>
          Em estrito cumprimento ao <strong>Artigo 49 do Código de Defesa do Consumidor (Lei nº 8.078/1990)</strong> e ao{" "}
          <strong>Decreto do Comércio Eletrônico (Decreto nº 7.962/2013)</strong>, garantimos a você o direito de desistência da contratação:
        </p>
        <div className="rounded-2xl border border-[#c8f135]/30 bg-[#c8f135]/[0.03] p-5 space-y-2">
          <h3 className="font-bold text-white">Garantia Incondicional de 7 Dias:</h3>
          <p className="text-sm text-white/75">
            Se dentro dos primeiros 7 (sete) dias corridos a partir da sua primeira cobrança de assinatura você não estiver 100% satisfeito
            com o sistema, nós devolveremos <strong>100% do valor pago</strong>, sem perguntas, retenções ou burocracia.
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">4. Como Funciona o Cancelamento da Assinatura</h2>
        <p>
          O plano do Drivem opera sob o modelo de assinatura mensal recorrente (R$ 79,90/mês):
        </p>
        <ul className="list-disc pl-5 space-y-2 text-white/80">
          <li>
            <strong>Efetivação Imediata:</strong> Ao solicitar o cancelamento através do painel, a renovação automática para os meses seguintes é imediatamente interrompida.
          </li>
          <li>
            <strong>Acesso até o Fim do Ciclo Pago:</strong> A sua oficina continuará com acesso normal às funcionalidades até o último dia do período mensal já pago.
          </li>
          <li>
            <strong>Cobrança de Valores Residuais:</strong> Não há cobrança de qualquer multa, taxa de quebra de contrato ou anuidade.
          </li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">5. Prazos para Estorno e Processamento Bancário</h2>
        <p>Quando aprovado o reembolso, os prazos para crédito do valor dependem do meio de pagamento utilizado:</p>
        <ul className="list-disc pl-5 space-y-1.5 text-white/80">
          <li>
            <strong>Cartão de Crédito (via Stripe):</strong> O estorno é emitido imediatamente pela nossa plataforma. O reflexo na fatura bancária do portador ocorre tipicamente em 5 a 10 dias úteis, a depender da administradora do cartão.
          </li>
          <li>
            <strong>Pix:</strong> O estorno é processado em até 24 horas úteis diretamente para a conta bancária de origem.
          </li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">6. Canal Rápido para Solicitação de Estorno</h2>
        <p>
          Para solicitar reembolso ou tirar dúvidas sobre faturas emitidas, basta enviar um e-mail com o CNPJ da sua oficina ou falar no WhatsApp oficial:
        </p>
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs font-mono text-white/80">
          <p><strong>E-mail Financeiro:</strong> financeiro@drivem.com.br</p>
          <p><strong>Assunto recomendado:</strong> &ldquo;Solicitação de Reembolso - [Nome da Oficina / CNPJ]&rdquo;</p>
          <p><strong>Prazo de Resposta:</strong> Em até 1 dia útil</p>
        </div>
      </section>
    </LegalLayout>
  );
}
