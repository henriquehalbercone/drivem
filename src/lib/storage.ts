import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

/**
 * Mecora — Camada de Armazenamento de Arquivos via Cloudflare R2 (Compatível com AWS S3)
 *
 * Suporta:
 * - Fotos de vistorias / checklist de entrada do veículo
 * - Fotos de peças e avarias na Ordem de Serviço
 * - Assinatura digital do cliente capturada no canvas touch
 * - Logomarca personalizada da oficina para impressão de orçamentos e fichas A4
 * - Documentos, laudos e notas fiscais
 */

export interface StorageConfig {
  accountId?: string;
  accessKeyId?: string;
  secretAccessKey?: string;
  endpoint?: string;
  bucketName?: string;
  publicUrl?: string;
}

export function getStorageConfig(): StorageConfig {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY?.trim();
  const bucketName = process.env.CLOUDFLARE_R2_BUCKET_NAME?.trim() || "mecora-storage";
  const publicUrl = process.env.CLOUDFLARE_R2_PUBLIC_URL?.trim()?.replace(/\/$/, "");

  let endpoint = process.env.CLOUDFLARE_R2_ENDPOINT?.trim();
  if (!endpoint && accountId) {
    endpoint = `https://${accountId}.r2.cloudflarestorage.com`;
  }

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    endpoint,
    bucketName,
    publicUrl,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getNativeR2Bucket(): any {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const globalEnv = (globalThis as any)?.env || (globalThis as any);
  if (globalEnv?.STORAGE) return globalEnv.STORAGE;

  try {
    // Usa chamada dinâmica com variável para evitar erro no webpack convencional
    const mod = "cloudflare:workers";
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const req = typeof __non_webpack_require__ !== "undefined" ? __non_webpack_require__ : typeof require === "function" ? require : null;
    if (req) {
      const { env } = req(mod);
      if (env?.STORAGE) return env.STORAGE;
    }
  } catch {
    // Não em ambiente cloudflare:workers nativo
  }
  return null;
}

export function isCloudflareR2Configured(): boolean {
  if (getNativeR2Bucket()) return true;
  const config = getStorageConfig();
  return Boolean(config.accessKeyId && config.secretAccessKey && config.endpoint);
}

let cachedS3Client: S3Client | null = null;

export function getR2Client(): S3Client {
  if (cachedS3Client) {
    return cachedS3Client;
  }

  const config = getStorageConfig();

  if (!config.accessKeyId || !config.secretAccessKey || !config.endpoint) {
    throw new Error(
      "[mecora-storage] Credenciais do Cloudflare R2 não configuradas. Verifique CLOUDFLARE_R2_ACCESS_KEY_ID, CLOUDFLARE_R2_SECRET_ACCESS_KEY e CLOUDFLARE_R2_ENDPOINT.",
    );
  }

  cachedS3Client = new S3Client({
    region: "auto",
    endpoint: config.endpoint,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });

  return cachedS3Client;
}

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
 * Retorna a URL pública ou amigável para um arquivo armazenado no Cloudflare R2.
 */
export function getR2PublicUrl(key: string, bucketName?: string): string {
  const config = getStorageConfig();
  const cleanKey = key.replace(/^\//, "");

  if (config.publicUrl) {
    return `${config.publicUrl}/${cleanKey}`;
  }

  const bucket = bucketName || config.bucketName || "mecora-storage";
  if (config.endpoint) {
    return `${config.endpoint}/${bucket}/${cleanKey}`;
  }

  return `/${cleanKey}`;
}

/**
 * Realiza upload direto de um buffer / arquivo para o Cloudflare R2.
 */
export async function uploadToR2({
  key,
  body,
  contentType,
  bucketName,
  metadata,
}: UploadOptions): Promise<UploadResult> {
  const cleanKey = key.replace(/^\//, "");
  const config = getStorageConfig();
  const bucket = bucketName || config.bucketName || "mecora-storage";
  const nativeBucket = getNativeR2Bucket();

  if (nativeBucket) {
    const rawBody = typeof body === "string" ? Buffer.from(body) : body;
    await nativeBucket.put(cleanKey, rawBody, {
      httpMetadata: { contentType },
      customMetadata: metadata,
    });

    return {
      key: cleanKey,
      bucketName: bucket,
      url: getR2PublicUrl(cleanKey, bucket),
    };
  }

  const client = getR2Client();

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: cleanKey,
    Body: typeof body === "string" ? Buffer.from(body) : body,
    ContentType: contentType,
    Metadata: metadata,
  });

  await client.send(command);

  return {
    key: cleanKey,
    bucketName: bucket,
    url: getR2PublicUrl(cleanKey, bucket),
  };
}

/**
 * Realiza upload de dados em Base64 (ideal para assinaturas digitais capturadas via canvas touch).
 */
export async function uploadBase64ToR2(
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

  return uploadToR2({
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

/**
 * Gera URL pré-assinada (Presigned URL) para upload direto do frontend para o Cloudflare R2,
 * sem sobrecarregar a memória do servidor Next.js.
 */
export async function getPresignedUploadUrl(
  key: string,
  contentType: string,
  expiresInSeconds: number = 3600,
  bucketName?: string,
): Promise<{ uploadUrl: string; finalUrl: string; key: string }> {
  const client = getR2Client();
  const config = getStorageConfig();
  const bucket = bucketName || config.bucketName || "mecora-storage";

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: contentType,
  });

  const uploadUrl = await getSignedUrl(client, command, { expiresIn: expiresInSeconds });
  const finalUrl = getR2PublicUrl(key, bucket);

  return { uploadUrl, finalUrl, key };
}

/**
 * Gera URL pré-assinada para download privado de arquivo protegido.
 */
export async function getPresignedDownloadUrl(
  key: string,
  expiresInSeconds: number = 3600,
  bucketName?: string,
): Promise<string> {
  const client = getR2Client();
  const config = getStorageConfig();
  const bucket = bucketName || config.bucketName || "mecora-storage";

  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: key,
  });

  return getSignedUrl(client, command, { expiresIn: expiresInSeconds });
}

/**
 * Remove um arquivo do Cloudflare R2.
 */
export async function deleteFromR2(key: string, bucketName?: string): Promise<boolean> {
  const client = getR2Client();
  const config = getStorageConfig();
  const bucket = bucketName || config.bucketName || "mecora-storage";

  const command = new DeleteObjectCommand({
    Bucket: bucket,
    Key: key,
  });

  await client.send(command);
  return true;
}

/**
 * Verifica se um arquivo existe no bucket do Cloudflare R2.
 */
export async function fileExistsInR2(key: string, bucketName?: string): Promise<boolean> {
  try {
    const client = getR2Client();
    const config = getStorageConfig();
    const bucket = bucketName || config.bucketName || "mecora-storage";

    const command = new HeadObjectCommand({
      Bucket: bucket,
      Key: key,
    });

    await client.send(command);
    return true;
  } catch {
    return false;
  }
}
