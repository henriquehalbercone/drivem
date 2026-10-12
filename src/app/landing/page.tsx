import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/LandingPage";

export const metadata: Metadata = {
  title: "Drivem — Gestão completa para oficinas mecânicas",
  description:
    "Drivem é o SaaS de gestão completa para oficinas: recepção ágil por placa, Kanban de pátio, orçamentos via WhatsApp, rastreio do cliente, financeiro e estoque. 10x mais rápido que planilhas.",
};

export default function LandingPageRoute() {
  return <LandingPage />;
}
