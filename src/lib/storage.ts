/**
 * Drivem — Camada de Armazenamento de Arquivos via Supabase Storage
 *
 * Suporta:
 * - Fotos de vistorias / checklist de entrada do veículo
 * - Fotos de peças e avarias na Ordem de Serviço
 * - Assinatura digital do cliente capturada no canvas touch
 * - Logomarca personalizada da oficina para impressão de orçamentos e fichas A4
 * - Documentos, laudos e notas fiscais
 */

export interface StorageConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  bucketName: string;
  publicUrl: string;
}

const DEFAULT_SUPABASE_URL = "https://utnmxvloibblnjmpcerj.supabase.co";
const DEFAULT_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV0bm14dmxvaWJibG5qbXBjZXJqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE4MzMzODcsImV4cCI6MjEwNzQwOTM4N30.PHtHAWgH1Z3WMyQN3Sh_sGIkYuHJB-KPeAqFiDgW-Os";
const DEFAULT_BUCKET = "drivem-storage";

export function getStorageConfig(): StorageConfig {
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    process.env.SUPABASE_URL?.trim() ||
    DEFAULT_SUPABASE_URL;

  const supabaseAnonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    process.env.SUPABASE_ANON_KEY?.trim() ||
    DEFAULT_ANON_KEY;

  const bucketName =
    process.env.SUPABASE_STORAGE_BUCKET?.trim() ||
    process.env.CLOUDFLARE_R2_BUCKET_NAME?.trim() ||
    DEFAULT_BUCKET;

  const publicUrl = `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/${bucketName}`;

  return {
    supabaseUrl: supabaseUrl.replace(/\/$/, ""),
    supabaseAnonKey,
    bucketName,
    publicUrl,
  };
}

export function isStorageConfigured(): boolean {
  const config = getStorageConfig();
  return Boolean(config.supabaseUrl && config.supabaseAnonKey);
}

// Alias de retrocompatibilidade
export const isCloudflareR2Configured = isStorageConfigured;

export interface UploadOptions {
  key: string;
  body: Buffer | Uint8Array | string;
  contentType: string;
  bucketName?: string;
  metadata?: Record<string, string>;
  isPublic?: boolean;
}

export interface UploadResult {
  key: string;
  url: string;
  bucketName: string;
}

/**
 * Retorna a URL pública para um arquivo armazenado no Supabase Storage.
 */
export function getStoragePublicUrl(key: string, bucketName?: string): string {
  const config = getStorageConfig();
  const cleanKey = key.replace(/^\//, "");
  const bucket = bucketName || config.bucketName;
  return `${config.supabaseUrl}/storage/v1/object/public/${bucket}/${cleanKey}`;
}

// Alias de retrocompatibilidade
export const getR2PublicUrl = getStoragePublicUrl;

/**
 * Realiza upload direto de um buffer / arquivo para o Supabase Storage.
 */
export async function uploadToStorage({
  key,
  body,
  contentType,
  bucketName,
}: UploadOptions): Promise<UploadResult> {
  const cleanKey = key.replace(/^\//, "");
  const config = getStorageConfig();
  const bucket = bucketName || config.bucketName;

  const rawBody =
    typeof body === "string"
      ? Buffer.from(body)
      : body instanceof Buffer
        ? body
        : Buffer.from(body);

  const endpoint = `${config.supabaseUrl}/storage/v1/object/${bucket}/${cleanKey}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.supabaseAnonKey}`,
      apikey: config.supabaseAnonKey,
      "Content-Type": contentType || "application/octet-stream",
      "x-upsert": "true",
    },
    body: rawBody,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `[drivem-storage] Falha no upload para o Supabase Storage (${response.status}): ${errorText}`,
    );
  }

  const publicUrl = getStoragePublicUrl(cleanKey, bucket);

  return {
    key: cleanKey,
    bucketName: bucket,
    url: publicUrl,
  };
}

// Alias de retrocompatibilidade
export const uploadToR2 = uploadToStorage;

/**
 * Realiza upload de dados em Base64 (ideal para assinaturas digitais capturadas via canvas touch).
 */
export async function uploadBase64ToStorage(
  key: string,
  base64DataUrlOrRaw: string,
  category: string = "signatures",
  bucketName?: string,
): Promise<UploadResult> {
  let contentType = "image/png";
  let rawBase64 = base64DataUrlOrRaw;

  const match = base64DataUrlOrRaw.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,(.+)$/);
  if (match) {
    contentType = match[1];
    rawBase64 = match[2];
  }

  const buffer = Buffer.from(rawBase64, "base64");

  return uploadToStorage({
    key,
    body: buffer,
    contentType,
    bucketName,
    metadata: {
      category,
      uploadedAt: new Date().toISOString(),
    },
  });
}

// Alias de retrocompatibilidade
export const uploadBase64ToR2 = uploadBase64ToStorage;

/**
 * Gera URL pré-assinada (Presigned URL) para upload.
 */
export async function getPresignedUploadUrl(
  key: string,
  contentType: string,
  _expiresInSeconds: number = 3600,
  bucketName?: string,
): Promise<{ uploadUrl: string; finalUrl: string; key: string }> {
  const config = getStorageConfig();
  const cleanKey = key.replace(/^\//, "");
  const bucket = bucketName || config.bucketName;

  const uploadUrl = `${config.supabaseUrl}/storage/v1/object/${bucket}/${cleanKey}`;
  const finalUrl = getStoragePublicUrl(cleanKey, bucket);

  return { uploadUrl, finalUrl, key: cleanKey };
}

/**
 * Remove um arquivo do Supabase Storage.
 */
export async function deleteFromStorage(key: string, bucketName?: string): Promise<boolean> {
  const config = getStorageConfig();
  const cleanKey = key.replace(/^\//, "");
  const bucket = bucketName || config.bucketName;

  const endpoint = `${config.supabaseUrl}/storage/v1/object/${bucket}/${cleanKey}`;

  const response = await fetch(endpoint, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${config.supabaseAnonKey}`,
      apikey: config.supabaseAnonKey,
    },
  });

  return response.ok;
}

// Alias de retrocompatibilidade
export const deleteFromR2 = deleteFromStorage;

/**
 * Verifica se um arquivo existe no bucket do Supabase Storage.
 */
export async function fileExistsInStorage(key: string, bucketName?: string): Promise<boolean> {
  try {
    const config = getStorageConfig();
    const cleanKey = key.replace(/^\//, "");
    const bucket = bucketName || config.bucketName;
    const url = `${config.supabaseUrl}/storage/v1/object/public/${bucket}/${cleanKey}`;

    const res = await fetch(url, { method: "HEAD" });
    return res.ok;
  } catch {
    return false;
  }
}

// Alias de retrocompatibilidade
export const fileExistsInR2 = fileExistsInStorage;
