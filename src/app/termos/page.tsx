import type { Metadata } from "next";
import { LegalLayout } from "@/components/legal/LegalLayout";

export const metadata: Metadata = {
  title: "Termos de Uso e Serviço · Drivem",
  description:
    "Conheça as condições gerais de contratação, direitos e deveres para utilização do software de gestão para oficinas mecânicas Drivem.",
};

export default function TermsPage() {
  return (
    <LegalLayout
      title="Termos de Uso e Condições Gerais de Serviço"
      badge="Contrato de Licenciamento SaaS · Código Civil Brasileiro"
      icon="terms"
    >
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">1. Objeto e Aceitação dos Termos</h2>
        <p>
          Estes Termos de Uso e Serviço regulam a licença de uso do software como serviço (SaaS) fornecido pela{" "}
          <strong>Drivem Tecnologia Ltda.</strong> (&ldquo;Drivem&rdquo;), destinado exclusivamente à gestão operacional, recepção de veículos,
          controle de estoque, ordens de serviço, orçamentos, faturamento e relacionamento com clientes de oficinas mecânicas e centros automotivos.
        </p>
        <p>
          Ao cadastrar sua oficina ou utilizar o sistema, você declara ter lido, compreendido e concordado integralmente com
          estas condições, bem como com a nossa Política de Privacidade.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">2. Cadastro, Acesso e Responsabilidade da Oficina</h2>
        <ul className="list-disc pl-5 space-y-2 text-white/80">
          <li>
            <strong>Veracidade Cadastral:</strong> O usuário é o único responsável pela veracidade e autenticidade dos dados fornecidos no cadastro da oficina (CNPJ, IE, endereço e responsável legal).
          </li>
          <li>
            <strong>Sigilo das Credenciais:</strong> A senha de acesso à conta administrativa do Drivem é pessoal e intransferível. A oficina responde por qualquer atividade realizada sob suas credenciais.
          </li>
          <li>
            <strong>Controle de Equipe:</strong> O cadastro de mecânicos e colaboradores no sistema serve para fins de rateio operacional, apontamento de tempos de box e comissões. Apenas o administrador titular possui perfil de acesso financeiro e configurações.
          </li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">3. Orçamentos, Ordens de Serviço e Assinatura Digital</h2>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3">
          <p>
            O Drivem disponibiliza links públicos seguros para que o cliente final da oficina (proprietário do veículo) possa:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-white/80">
            <li>Visualizar a proposta comercial detalhada com peças e mão de obra;</li>
            <li>Aprovar o orçamento online mediante aposição de assinatura digital no celular;</li>
            <li>Acompanhar em tempo real o status do veículo no pátio da oficina.</li>
          </ul>
          <p className="text-xs text-white/60">
            A oficina reconhece que o conteúdo do orçamento, valores aplicados, peças orçadas e garantia legal dos serviços
            prestados são de sua exclusiva responsabilidade técnica perante o consumidor final.
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">4. Disponibilidade do Serviço (SLA) e Manutenção</h2>
        <p>
          O Drivem opera sobre infraestrutura de ponta na nuvem (Vercel e Supabase com PostgreSQL e Storage dedicado em São Paulo/Brasil), com arquitetura moderna e redundante.
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-white/80">
          <li>Nosso objetivo operacional é manter disponibilidade de <strong>99,9% (noventa e nove vírgula nove por cento)</strong> do tempo;</li>
          <li>Manutenções preventivas programadas são realizadas prioritariamente em horários de menor impacto operacional (madrugadas ou finais de semana);</li>
          <li>A Drivem não responde por instabilidades decorrentes da conexão local de internet da oficina ou falhas nas operadoras de telefonia/WhatsApp.</li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">5. Planos, Mensalidade e Pagamento</h2>
        <p>
          O plano de uso do sistema possui as seguintes características:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-white/80">
          <li>Valor único de <strong>R$ 79,90 por mês</strong> sem limites de OS, clientes cadastrados ou mecânicos;</li>
          <li>Primeiros 30 dias gratuitos para novas oficinas;</li>
          <li>Faturamento via cartão de crédito recorrente ou Pix através da processadora de pagamentos homologada (Stripe);</li>
          <li>Ausência de qualquer taxa de adesão, taxa de instalação ou cobrança por suporte técnico.</li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">6. Propriedade Intelectual</h2>
        <p>
          O software Drivem, seus algoritmos, layout, código-fonte, marcas, logotipos e documentação são de propriedade
          exclusiva da Drivem Tecnologia Ltda. É estritamente vedada a engenharia reversa, cópia ou comercialização não autorizada da plataforma.
        </p>
        <p>
          Por outro lado, <strong>a totalidade dos dados operacionais, fotos de vistorias e relatórios gerados pertencem exclusivamente à sua oficina</strong>.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">7. Foro de Eleição</h2>
        <p>
          Estes Termos são regidos pelas leis da República Federativa do Brasil. Para dirimir eventuais controvérsias oriundas
          deste contrato, fica eleito o Foro da Comarca de São Paulo/SP, com renúncia expressa a qualquer outro, por mais privilegiado que seja.
        </p>
      </section>
    </LegalLayout>
  );
}
