import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Base de marcas e modelos comuns para auto-completar inteligente baseado no padrão de placa brasileiro
const SAMPLE_VEHICLES: Record<string, { brand: string; model: string; year: number; color: string }> = {
  RIO4F21: { brand: "Honda", model: "Civic EXL 2.0", year: 2018, color: "Prata" },
  BRA2E19: { brand: "Toyota", model: "Corolla Altis 2.0", year: 2020, color: "Branco" },
  FZK7H83: { brand: "Volkswagen", model: "Gol 1.6 MSI", year: 2015, color: "Vermelho" },
  QWE5J47: { brand: "Fiat", model: "Strada Volcano 1.3", year: 2021, color: "Cinza" },
  GHT3B62: { brand: "Chevrolet", model: "Onix Premier 1.0 Turbo", year: 2019, color: "Preto" },
  PLM8C05: { brand: "Hyundai", model: "HB20 Comfort Plus 1.0", year: 2017, color: "Branco" },
  JKD1A92: { brand: "Jeep", model: "Compass Longitude 2.0 Flex", year: 2020, color: "Preto" },
  MNB6D38: { brand: "Renault", model: "Duster Dynamique 1.6", year: 2016, color: "Prata" },
  ABC9F74: { brand: "Ford", model: "Ka SE Plus 1.5", year: 2018, color: "Azul" },
  TYU2G56: { brand: "Volkswagen", model: "Polo Highline 200 TSI", year: 2022, color: "Cinza" },
};

export async function GET(req: Request) {
  const session = await getSession(req.headers);
  if (!session?.workshop) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const plate = (searchParams.get("plate") || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");

  if (!plate || plate.length < 7) {
    return NextResponse.json({ error: "Placa inválida. Forneça 7 caracteres." }, { status: 400 });
  }

  // 1. Verifica na base local de placas conhecidas / demonstração
  if (SAMPLE_VEHICLES[plate]) {
    return NextResponse.json({
      found: true,
      plate,
      ...SAMPLE_VEHICLES[plate],
    });
  }

  // 2. Se for uma placa nova no formato Mercosul (ex: ABC1D23) ou antigo (ABC1234),
  // fornecemos inferência ou resposta estruturada pronta
  const isMercosul = /^[A-Z]{3}[0-9][A-Z][0-9]{2}$/.test(plate);
  const isOldPattern = /^[A-Z]{3}[0-9]{4}$/.test(plate);

  if (!isMercosul && !isOldPattern) {
    return NextResponse.json({ error: "Formato de placa inválido" }, { status: 400 });
  }

  return NextResponse.json({
    found: true,
    plate,
    brand: "",
    model: "",
    year: new Date().getFullYear(),
    color: "",
    pattern: isMercosul ? "Mercosul" : "Padrão Antigo",
  });
}
