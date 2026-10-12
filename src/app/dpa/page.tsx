import type { Metadata } from "next";
import { LegalLayout } from "@/components/legal/LegalLayout";

export const metadata: Metadata = {
  title: "Acordo de Processamento de Dados (DPA) · Drivem",
  description:
    "Data Processing Agreement (DPA) em conformidade com a LGPD: define as obrigações da Drivem como Operadora e da Oficina Mecânica como Controladora no tratamento de dados.",
};

export default function DpaPage() {
  return (
    <LegalLayout
      title="Acordo de Processamento de Dados (DPA)"
      badge="LGPD Compliance B2B · Operador & Controlador"
      icon="dpa"
    >
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">1. Propósito e Aplicabilidade</h2>
        <p>
          Este <strong>Acordo de Processamento de Dados (&ldquo;DPA&rdquo; - Data Processing Agreement)</strong> complementa os Termos de Uso
          do Drivem e formaliza o compromisso mútuo entre a <strong>sua Oficina Mecânica (&ldquo;Controladora&rdquo;)</strong> e a{" "}
          <strong>Drivem Tecnologia Ltda. (&ldquo;Operadora&rdquo;)</strong> com relação ao tratamento de dados pessoais de clientes finais,
          motoristas e colaboradores, nos termos da Lei Geral de Proteção de Dados (Lei nº 13.709/2018 — LGPD).
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">2. Objeto e Escopo do Processamento</h2>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3">
          <ul className="list-disc pl-5 space-y-2 text-white/80">
            <li>
              <strong>Finalidade Única:</strong> A Operadora processará os dados pessoais exclusivamente para o cumprimento
              do contrato de fornecimento da plataforma de gestão (emissão de OS, orçamentos, vistorias e relatórios).
            </li>
            <li>
              <strong>Proibição de Desvio de Finalidade:</strong> A Drivem compromete-se a não vender, alugar, ceder ou monetizar
              de qualquer forma os dados de veículos, proprietários ou históricos de serviços cadastrados pela oficina.
            </li>
            <li>
              <strong>Instruções Documentadas:</strong> Todo tratamento de dados é realizado estritamente conforme as ações e
              comandos disparados pela própria oficina na interface do sistema.
            </li>
          </ul>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">3. Obrigações e Garantias da Operadora (Drivem)</h2>
        <p>A Drivem assume formalmente as seguintes obrigações perante a oficina:</p>
        <ul className="list-disc pl-5 space-y-2 text-white/80">
          <li>
            <strong>Confidencialidade Estrita:</strong> Assegurar que todo o pessoal com acesso aos sistemas esteja sujeito a rigorosos acordos de sigilo profissional.
          </li>
          <li>
            <strong>Medidas Técnicas de Segurança:</strong> Implementar barreiras de segurança contra vazamentos, incluindo criptografia SSL/TLS em trânsito, hashes criptográficos em senhas, firewalls de aplicação e controle de privilégios mínimos.
          </li>
          <li>
            <strong>Notificação de Incidentes:</strong> Notificar a Controladora imediatamente em caso de incidente de segurança relevante que envolva dados pessoais tratados no âmbito da sua conta, prestando todas as informações necessárias para a comunicação à ANPD (Autoridade Nacional de Proteção de Dados), caso aplicável.
          </li>
          <li>
            <strong>Auxílio aos Direitos dos Titulares:</strong> Fornecer à oficina ferramentas técnicas adequadas (exportação de dados, relatórios e exclusão) para atender às requisições dos titulares de dados (Art. 18 da LGPD).
          </li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">4. Sub-processadores Autorizados</h2>
        <p>
          Para garantir a alta disponibilidade e escalabilidade de nossa nuvem, a Controladora autoriza previamente a contratação
          dos seguintes sub-processadores de primeira linha mundial, auditados pelas mais rígidas normas internacionais (ISO 27001, SOC 2 Type II):
        </p>
        <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 text-xs space-y-2 text-white/80">
          <p><strong>Vercel Inc.</strong> — Hospedagem e borda serverless (Next.js Edge e Serverless Functions).</p>
          <p><strong>Supabase Inc.</strong> — Banco de dados relacional PostgreSQL e armazenamento seguro de fotos de vistoria (Supabase Storage).</p>
          <p><strong>Stripe Payments Inc.</strong> — Gateway seguro e certificado PCI-DSS Level 1 para processamento de cartões de crédito e assinaturas.</p>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">5. Término do Contrato, Devolução e Exclusão</h2>
        <p>
          Ao término do vínculo contratual ou encerramento da conta da oficina:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-white/80">
          <li>A oficina tem o direito de realizar o download prévio de todo o seu banco de dados via ferramenta de Backup em 1 Clique;</li>
          <li>Após solicitação expressa de exclusão, os dados pessoais serão anonimizados ou apagados com segurança dos servidores ativos, ressalvada a guarda obrigatória de registros exigida por lei (ex.: registros fiscais ou cumprimento do Marco Civil da Internet).</li>
        </ul>
      </section>
    </LegalLayout>
  );
}
