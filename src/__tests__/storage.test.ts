import { describe, it, expect, beforeEach } from "vitest";
import {
  getStorageConfig,
  isStorageConfigured,
  getStoragePublicUrl,
} from "@/lib/storage";

describe("Drivem Storage Layer (Supabase Storage)", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  it("detecta configuração padrão do Supabase Storage", () => {
    expect(isStorageConfigured()).toBe(true);
  });

  it("gera URL pública padrão para um arquivo", () => {
    const url = getStoragePublicUrl("workshops/1/checklists/photo1.jpg");
    expect(url).toContain("drivem-storage/workshops/1/checklists/photo1.jpg");
    expect(url).toContain("supabase.co/storage/v1/object/public");
  });

  it("respeita bucket customizado se fornecido", () => {
    const url = getStoragePublicUrl("signatures/os-12-sig.png", "custom-bucket");
    expect(url).toContain("custom-bucket/signatures/os-12-sig.png");
  });
});
