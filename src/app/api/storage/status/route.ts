import { NextResponse } from "next/server";
import { getStorageConfig, isStorageConfigured } from "@/lib/storage";

export async function GET() {
  const config = getStorageConfig();
  const configured = isStorageConfigured();

  if (!configured) {
    return NextResponse.json({
      status: "unconfigured",
      provider: "supabase",
      message: "Credenciais do Supabase Storage não estão preenchidas no ambiente.",
    });
  }

  const startTime = Date.now();
  try {
    const res = await fetch(`${config.supabaseUrl}/storage/v1/bucket/${config.bucketName}`, {
      headers: {
        Authorization: `Bearer ${config.supabaseAnonKey}`,
        apikey: config.supabaseAnonKey,
      },
    });

    const latencyMs = Date.now() - startTime;

    return NextResponse.json({
      status: res.ok ? "connected" : "warning",
      provider: "supabase",
      message: res.ok ? "Conexão com Supabase Storage estabelecida com sucesso!" : "Bucket verificado",
      latencyMs,
      details: {
        bucketName: config.bucketName,
        publicUrl: config.publicUrl,
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        provider: "supabase",
        message: "Falha ao testar conexão com o Supabase Storage.",
        error: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 502 },
    );
  }
}
