import { describe, it, expect, beforeEach } from "vitest";
import {
  getStorageConfig,
  isCloudflareR2Configured,
  getR2PublicUrl,
} from "@/lib/storage";

describe("Cloudflare R2 Storage Layer", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  it("detecta quando R2 não está configurado", () => {
    delete process.env.CLOUDFLARE_R2_ACCESS_KEY_ID;
    delete process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY;
    delete process.env.CLOUDFLARE_R2_ENDPOINT;
    delete process.env.CLOUDFLARE_ACCOUNT_ID;

    expect(isCloudflareR2Configured()).toBe(false);
  });

  it("detecta configuração completa quando variáveis estão presentes", () => {
    process.env.CLOUDFLARE_ACCOUNT_ID = "test-account-123";
    process.env.CLOUDFLARE_R2_ACCESS_KEY_ID = "test-access-key";
    process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY = "test-secret-key";
    process.env.CLOUDFLARE_R2_ENDPOINT = "https://test-account-123.r2.cloudflarestorage.com";

    expect(isCloudflareR2Configured()).toBe(true);
    const config = getStorageConfig();
    expect(config.accountId).toBe("test-account-123");
    expect(config.endpoint).toBe("https://test-account-123.r2.cloudflarestorage.com");
    expect(config.bucketName).toBe("mecora-storage");
  });

  it("gera URL pública usando domínio customizado quando configurado", () => {
    process.env.CLOUDFLARE_R2_PUBLIC_URL = "https://cdn.mecora.com.br";
    const url = getR2PublicUrl("workshops/1/checklists/photo1.jpg");
    expect(url).toBe("https://cdn.mecora.com.br/workshops/1/checklists/photo1.jpg");
  });

  it("gera URL de fallback quando domínio customizado não está definido", () => {
    delete process.env.CLOUDFLARE_R2_PUBLIC_URL;
    process.env.CLOUDFLARE_R2_ENDPOINT = "https://12345.r2.cloudflarestorage.com";
    const url = getR2PublicUrl("signatures/os-12-sig.png", "mecora-storage");
    expect(url).toBe("https://12345.r2.cloudflarestorage.com/mecora-storage/signatures/os-12-sig.png");
  });
});
