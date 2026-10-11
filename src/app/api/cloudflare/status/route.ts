import { NextResponse } from "next/server";
import { getStorageConfig, isCloudflareR2Configured, getR2Client } from "@/lib/storage";
import { ListBucketsCommand } from "@aws-sdk/client-s3";

export async function GET() {
  const config = getStorageConfig();
  const configured = isCloudflareR2Configured();

  if (!configured) {
    return NextResponse.json({
      status: "unconfigured",
      message: "Credenciais do Cloudflare R2 não estão preenchidas no .env.local",
      details: {
        accountIdPresent: Boolean(config.accountId),
        accessKeyPresent: Boolean(config.accessKeyId),
        secretKeyPresent: Boolean(config.secretAccessKey),
        endpoint: config.endpoint || null,
        bucketName: config.bucketName,
        publicUrl: config.publicUrl || null,
      },
    });
  }

  const startTime = Date.now();
  try {
    const client = getR2Client();
    // Teste de conectividade real via API compatível com S3
    await client.send(new ListBucketsCommand({}));
    const latencyMs = Date.now() - startTime;

    return NextResponse.json({
      status: "connected",
      message: "Conexão com Cloudflare R2 estabelecida com sucesso!",
      latencyMs,
      details: {
        endpoint: config.endpoint,
        bucketName: config.bucketName,
        publicUrl: config.publicUrl || null,
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        message: "Falha ao autenticar com o Cloudflare R2.",
        error: error instanceof Error ? error.message : "Erro desconhecido",
        details: {
          endpoint: config.endpoint,
          bucketName: config.bucketName,
        },
      },
      { status: 502 },
    );
  }
}
