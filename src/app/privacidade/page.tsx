import type { Metadata } from "next";
import { LegalLayout } from "@/components/legal/LegalLayout";

export const metadata: Metadata = {
  title: "Política de Privacidade (LGPD) · Drivem",
  description:
    "Saiba como a Drivem coleta, utiliza, armazena e protege os dados da sua oficina mecânica e dos seus clientes em estrita conformidade com a LGPD (Lei 13.709/2018).",
};

export default function PrivacyPage() {
  return (
    <LegalLayout
      title="Política de Privacidade e Proteção de Dados"
      badge="LGPD Compliance · Lei 13.709/2018"
      icon="lock"
    >
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">1. Visão Geral e Compromisso</h2>
        <p>
          A <strong>Drivem Tecnologia Ltda.</strong> (&ldquo;Drivem&rdquo;, &ldquo;nós&rdquo; ou &ldquo;plataforma&rdquo;) preza pela total
          segurança, privacidade e confidencialidade dos dados tratados através do nosso software de gestão de oficinas mecânicas.
        </p>
        <p>
          Esta Política de Privacidade descreve como coletamos, usamos, armazenamos e compartilhamos informações quando você
          utiliza nosso sistema (web, mobile ou interfaces públicas de clientes), em estrita conformidade com a{" "}
          <strong>Lei Geral de Proteção de Dados Pessoais (LGPD — Lei Federal nº 13.709/2018)</strong> e com o Marco Civil da Internet (Lei nº 12.965/2014).
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">2. Papéis na LGPD: Controlador vs. Operador</h2>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3">
          <p>
            Para que haja total transparência jurídica nas relações da plataforma:
          </p>
          <ul className="list-disc pl-5 space-y-2 text-white/80">
            <li>
              <strong>A Sua Oficina Mecânica é a Controladora:</strong> Você decide quais dados dos seus clientes e motoristas
              (nome, placa, telefone, modelo do veículo) são inseridos no sistema para fins de orçamento, ordem de serviço e pós-venda.
            </li>
            <li>
              <strong>A Drivem atua como Operadora:</strong> Nós apenas processamos, organizamos e armazenamos esses dados
              seguindo estritamente suas instruções e com a finalidade de fornecer a ferramenta contratada.
            </li>
          </ul>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">3. Dados Coletados</h2>
        <p>Dividimos os dados em duas categorias principais:</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 space-y-2">
            <h3 className="font-semibold text-[#c8f135]">Dados Cadastrais da Oficina</h3>
            <ul className="list-disc pl-4 text-xs space-y-1.5 text-white/70">
              <li>Nome do responsável e endereço de e-mail;</li>
              <li>Razão social, nome fantasia e CNPJ/CPF;</li>
              <li>Inscrição Estadual (IE) e endereço da oficina;</li>
              <li>Chave Pix e dados bancários para recebimento direto de pagamentos;</li>
              <li>Credenciais de acesso criptografadas (senhas salgadas com hash).</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 space-y-2">
            <h3 className="font-semibold text-[#c8f135]">Dados Operacionais dos Veículos e Clientes</h3>
            <ul className="list-disc pl-4 text-xs space-y-1.5 text-white/70">
              <li>Nome e WhatsApp/telefone do proprietário do veículo;</li>
              <li>Placa, modelo, marca, ano, km e número de chassi;</li>
              <li>Fotos e vistorias de avarias no momento do checklist;</li>
              <li>Assinatura digitalizada touch de aprovação de orçamento;</li>
              <li>Histórico de peças substituídas e serviços executados.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">4. Finalidade e Bases Legais do Tratamento</h2>
        <p>Os dados tratados pela Drivem possuem finalidades específicas amparadas pela LGPD:</p>
        <ul className="list-disc pl-5 space-y-2 text-white/80">
          <li><strong>Execução de Contrato (Art. 7º, V):</strong> Disponibilização de ordens de serviço, emissão de propostas comerciais e controle financeiro da oficina.</li>
          <li><strong>Legítimo Interesse e Segurança (Art. 7º, IX):</strong> Prevenção a fraudes, logs de auditoria e proteção da oficina em eventuais contestações de avarias pré-existentes.</li>
          <li><strong>Cumprimento de Obrigação Legal ou Regulatória (Art. 7º, II):</strong> Guarda de registros de acesso nos termos do art. 15 do Marco Civil da Internet.</li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">5. Armazenamento, Segurança e Nuvem</h2>
        <p>
          Adotamos as mais rigorosas práticas de segurança da informação da indústria para blindar os dados contra acessos não autorizados:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-white/80">
          <li>Criptografia de ponta a ponta em trânsito via protocolo HTTPS / TLS 1.3;</li>
          <li>Armazenamento de alta resiliência e redundância em banco relacional PostgreSQL e Storage no Supabase com hospedagem serverless na Vercel;</li>
          <li>Isolamento lógico multitenant: uma oficina nunca tem acesso ou visibilidade sobre os registros de outra;</li>
          <li>Rotinas contínuas de backup e proteção contra ataques DDoS.</li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">6. Portabilidade e Garantia de Não Prisão (Anti-Lock-in)</h2>
        <div className="rounded-2xl border border-[#c8f135]/30 bg-[#c8f135]/[0.04] p-5">
          <h3 className="font-bold text-white flex items-center gap-2">
            <span className="size-2 rounded-full bg-[#c8f135]" />
            Seus dados são 100% seus e da sua oficina
          </h3>
          <p className="mt-2 text-sm text-white/70">
            A Drivem garante aos usuários o direito inalienável à portabilidade integral dos dados. A qualquer momento, direto
            pelo painel em <strong>Configurações &gt; Backup</strong>, você pode exportar com 1 clique todas as suas ordens de serviço, clientes,
            veículos e catálogo em formato aberto (CSV/Excel e JSON).
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">7. Direitos dos Titulares de Dados</h2>
        <p>
          Em conformidade com o Artigo 18 da LGPD, os titulares de dados pessoais podem solicitar a qualquer momento:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-white/80">
          <li>Confirmação da existência de tratamento e acesso aos dados;</li>
          <li>Correção de dados incompletos, inexatos ou desatualizados;</li>
          <li>Anonimização, bloqueio ou eliminação de dados desnecessários ou excessivos;</li>
          <li>Eliminação dos dados pessoais tratados mediante consentimento ou término do contrato.</li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">8. Contato do Encarregado pelo Tratamento de Dados (DPO)</h2>
        <p>
          Para exercer quaisquer de seus direitos ou esclarecer dúvidas sobre o tratamento de informações pessoais, entre em contato
          com o nosso canal oficial de privacidade:
        </p>
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs font-mono text-white/80">
          <p><strong>Encarregado (DPO):</strong> Privacidade e Proteção de Dados Drivem</p>
          <p><strong>E-mail:</strong> privacidade@drivem.com.br</p>
          <p><strong>Endereço de Notificação:</strong> Drivem Tecnologia Ltda · São Paulo/SP</p>
        </div>
      </section>
    </LegalLayout>
  );
}
