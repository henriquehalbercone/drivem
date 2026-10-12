// Executado uma vez na inicialização do servidor: popula o banco com dados de
// demonstração caso ainda esteja vazio, para a primeira visita já abrir pronta.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  try {
    const { ensureSeed } = await import("@/db/seed");
    await ensureSeed();
  } catch (err) {
    // Se as tabelas ainda não existirem, o layout tenta novamente na primeira requisição.
    console.error("[drivem] seed inicial adiado:", err instanceof Error ? err.message : err);
  }
}
