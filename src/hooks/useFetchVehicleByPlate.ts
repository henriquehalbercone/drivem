"use client";

import { useCallback, useState } from "react";

export type VehicleLookupData = {
  found: boolean;
  plate: string;
  brand: string;
  model: string;
  year: number | null;
  color?: string;
  pattern?: string;
  error?: string;
};

/**
 * Hook para consulta de placa de veículos.
 * Pronto para integração com APIs externas (Apicar, Fipe, BrasilAPI ou banco interno).
 */
export function useFetchVehicleByPlate() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<VehicleLookupData | null>(null);

  const lookup = useCallback(async (rawPlate: string): Promise<VehicleLookupData | null> => {
    // Limpar caracteres não alfanuméricos
    const cleanPlate = rawPlate.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");

    // Formato brasileiro precisa ter exatamente 7 caracteres
    if (cleanPlate.length < 7) {
      setError("Placa incompleta. Digite os 7 caracteres.");
      return null;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/plate-lookup?plate=${encodeURIComponent(cleanPlate)}`);
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || "Não foi possível consultar os dados da placa.");
      }

      const json = (await res.json()) as VehicleLookupData;
      setData(json);
      return json;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Falha ao consultar placa.";
      setError(msg);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setLoading(false);
    setError(null);
    setData(null);
  }, []);

  return {
    lookup,
    loading,
    error,
    data,
    reset,
  };
}

/**
 * Helper para formatar placa no padrão brasileiro (Mercosul ABC1D23 ou Padrão Cinza ABC-1234)
 */
export function formatPlate(val: string): string {
  const clean = val.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 7);
  if (clean.length <= 3) return clean;
  // Se o 5º caractere for letra -> Mercosul (ABC1D23)
  const isMercosul = /^[A-Z]{3}[0-9][A-Z]/.test(clean);
  if (isMercosul) {
    return clean;
  }
  // Se for o formato antigo (3 letras + 4 números -> ABC-1234)
  if (/^[A-Z]{3}[0-9]/.test(clean)) {
    return `${clean.slice(0, 3)}-${clean.slice(3)}`;
  }
  return clean;
}

/**
 * Helper para formatar telefone brasileiro com DDD: (11) 98765-4321
 */
export function formatPhone(val: string): string {
  const nums = val.replace(/\D/g, "").slice(0, 11);
  if (nums.length <= 2) return nums ? `(${nums}` : "";
  if (nums.length <= 6) return `(${nums.slice(0, 2)}) ${nums.slice(2)}`;
  if (nums.length <= 10) return `(${nums.slice(0, 2)}) ${nums.slice(2, 6)}-${nums.slice(6)}`;
  return `(${nums.slice(0, 2)}) ${nums.slice(2, 7)}-${nums.slice(7)}`;
}
