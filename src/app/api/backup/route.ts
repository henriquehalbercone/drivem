import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  workshops,
  workshopSettings,
  customers,
  vehicles,
  workOrders,
  workOrderItems,
  quotes,
  quoteItems,
  catalogItems,
  mechanics,
  payments,
  workOrderTimeEntries,
} from "@/db/schema";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

function escapeCsvCell(val: string | number | null | undefined): string {
  if (val === null || val === undefined) return "";
  let s = String(val).replace(/"/g, '""');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s}"`;
}

export async function GET(request: Request) {
  const session = await getSession(request.headers);
  if (!session?.workshop) {
    return new Response(JSON.stringify({ error: "Não autorizado" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const workshopId = session.workshop.id;
  const url = new URL(request.url);
  const type = url.searchParams.get("type") || "json";
  const dateStr = new Date().toISOString().split("T")[0];

  // 1. Coleta dos dados base da oficina
  const [wConfigRows, wInfoRows, custList, catList, mechList] = await Promise.all([
    db.select().from(workshopSettings).where(eq(workshopSettings.workshopId, workshopId)).limit(1),
    db.select().from(workshops).where(eq(workshops.id, workshopId)).limit(1),
    db.select().from(customers).where(eq(customers.workshopId, workshopId)),
    db.select().from(catalogItems).where(eq(catalogItems.workshopId, workshopId)),
    db.select().from(mechanics).where(eq(mechanics.workshopId, workshopId)),
  ]);

  const wConfig = wConfigRows[0] || null;
  const wInfo = wInfoRows[0] || null;

  const customerIds = custList.map((c) => c.id);
  const vehList =
    customerIds.length > 0
      ? await db.select().from(vehicles).where(inArray(vehicles.customerId, customerIds))
      : [];

  const [ordersList, quotesList] = await Promise.all([
    db.select().from(workOrders).where(eq(workOrders.workshopId, workshopId)),
    db.select().from(quotes).where(eq(quotes.workshopId, workshopId)),
  ]);

  const orderIds = ordersList.map((o) => o.id);
  const [orderItemsList, paymentList, timeList] = await Promise.all([
    orderIds.length > 0
      ? db.select().from(workOrderItems).where(inArray(workOrderItems.workOrderId, orderIds))
      : [],
    orderIds.length > 0
      ? db.select().from(payments).where(inArray(payments.workOrderId, orderIds))
      : [],
    orderIds.length > 0
      ? db.select().from(workOrderTimeEntries).where(inArray(workOrderTimeEntries.workOrderId, orderIds))
      : [],
  ]);

  const quoteIds = quotesList.map((q) => q.id);
  const quoteItemsList =
    quoteIds.length > 0
      ? await db.select().from(quoteItems).where(inArray(quoteItems.quoteId, quoteIds))
      : [];

  const workshopName = wConfig?.name || wInfo?.name || "Minha Oficina";
  const safeWorkshopSlug = workshopName
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 30);

  // -------------------------------------------------------------
  // CASO 1: CSV DE CLIENTES & VEÍCULOS
  // -------------------------------------------------------------
  if (type === "customers_csv") {
    const headers = [
      "ID_Cliente",
      "Nome",
      "Telefone_WhatsApp",
      "Email",
      "CPF_CNPJ",
      "Observacoes",
      "Veiculos_Cadastrados",
      "Data_Cadastro",
    ];

    const rows = custList.map((c) => {
      const myVehicles = vehList
        .filter((v) => v.customerId === c.id)
        .map((v) => `${v.model} (${v.plate})`)
        .join(" | ");

      return [
        escapeCsvCell(c.id),
        escapeCsvCell(c.name),
        escapeCsvCell(c.phone),
        escapeCsvCell(c.email),
        escapeCsvCell(c.document),
        escapeCsvCell(c.notes),
        escapeCsvCell(myVehicles),
        escapeCsvCell(c.createdAt ? new Date(c.createdAt).toLocaleDateString("pt-BR") : ""),
      ].join(";");
    });

    const csvContent = "\uFEFF" + [headers.join(";"), ...rows].join("\r\n");
    return new Response(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="drivem-clientes-${safeWorkshopSlug}-${dateStr}.csv"`,
      },
    });
  }

  // -------------------------------------------------------------
  // CASO 2: CSV DE ORDENS DE SERVIÇO
  // -------------------------------------------------------------
  if (type === "orders_csv") {
    const headers = [
      "Numero_OS",
      "Data_Abertura",
      "Cliente",
      "Telefone_Cliente",
      "Veiculo",
      "Placa",
      "Status",
      "Mecanico_Responsavel",
      "Total_Pecas_Centavos",
      "Total_Servicos_Centavos",
      "Valor_Bruto_Centavos",
      "Desconto_Centavos",
      "Valor_Final_Centavos",
      "Total_Final_Reais",
      "Data_Prometida",
      "Data_Entrega",
    ];

    const rows = ordersList.map((o) => {
      const c = custList.find((item) => item.id === o.customerId);
      const v = vehList.find((item) => item.id === o.vehicleId);
      const m = mechList.find((item) => item.id === o.mechanicId);
      const items = orderItemsList.filter((it) => it.workOrderId === o.id);

      const partsTotal = items
        .filter((it) => it.type === "peca")
        .reduce((sum, it) => sum + Math.round(it.quantity * it.unitPrice), 0);
      const servicesTotal = items
        .filter((it) => it.type === "servico")
        .reduce((sum, it) => sum + Math.round(it.quantity * it.unitPrice), 0);
      const subtotal = partsTotal + servicesTotal;
      const finalAmount = Math.max(0, subtotal - (o.discount || 0));

      return [
        escapeCsvCell(`OS-${String(o.id).padStart(4, "0")}`),
        escapeCsvCell(o.openedAt ? new Date(o.openedAt).toLocaleDateString("pt-BR") : ""),
        escapeCsvCell(c?.name || "Consumidor"),
        escapeCsvCell(c?.phone || ""),
        escapeCsvCell(v ? `${v.brand} ${v.model}` : ""),
        escapeCsvCell(v?.plate || ""),
        escapeCsvCell(o.status.toUpperCase()),
        escapeCsvCell(m?.name || "Não atribuído"),
        escapeCsvCell(partsTotal),
        escapeCsvCell(servicesTotal),
        escapeCsvCell(subtotal),
        escapeCsvCell(o.discount || 0),
        escapeCsvCell(finalAmount),
        escapeCsvCell((finalAmount / 100).toFixed(2).replace(".", ",")),
        escapeCsvCell(o.promisedAt ? new Date(o.promisedAt).toLocaleDateString("pt-BR") : ""),
        escapeCsvCell(o.deliveredAt ? new Date(o.deliveredAt).toLocaleDateString("pt-BR") : ""),
      ].join(";");
    });

    const csvContent = "\uFEFF" + [headers.join(";"), ...rows].join("\r\n");
    return new Response(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="drivem-ordens-de-servico-${safeWorkshopSlug}-${dateStr}.csv"`,
      },
    });
  }

  // -------------------------------------------------------------
  // CASO 3: CSV DE CATÁLOGO (PEÇAS E SERVIÇOS)
  // -------------------------------------------------------------
  if (type === "catalog_csv") {
    const headers = [
      "ID",
      "Tipo",
      "Codigo_SKU",
      "Descricao_Item",
      "Unidade",
      "Preco_Venda_Centavos",
      "Preco_Venda_Reais",
      "Custo_Unitario_Centavos",
      "Custo_Unitario_Reais",
      "Estoque_Atual",
      "Estoque_Minimo",
      "Ativo",
    ];

    const rows = catList.map((item) => [
      escapeCsvCell(item.id),
      escapeCsvCell(item.type === "peca" ? "Peça" : "Serviço"),
      escapeCsvCell(item.sku || ""),
      escapeCsvCell(item.name),
      escapeCsvCell(item.unit || "un"),
      escapeCsvCell(item.price),
      escapeCsvCell((item.price / 100).toFixed(2).replace(".", ",")),
      escapeCsvCell(item.cost),
      escapeCsvCell((item.cost / 100).toFixed(2).replace(".", ",")),
      escapeCsvCell(item.stock),
      escapeCsvCell(item.minStock),
      escapeCsvCell(item.active ? "Sim" : "Não"),
    ].join(";"));

    const csvContent = "\uFEFF" + [headers.join(";"), ...rows].join("\r\n");
    return new Response(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="drivem-catalogo-${safeWorkshopSlug}-${dateStr}.csv"`,
      },
    });
  }

  // -------------------------------------------------------------
  // CASO PADRÃO: BACKUP INTEGRAL JSON (PORTABILIDADE TOTAL & RESTAURAÇÃO)
  // -------------------------------------------------------------
  const fullBackupPayload = {
    exportMetadata: {
      platform: "Drivem — Gestão Inteligente para Oficinas",
      version: "1.0",
      generatedAt: new Date().toISOString(),
      workshopId,
      workshopName,
      antiLockInGuarantee:
        "Este arquivo contém a totalidade dos dados operacionais e cadastrais da sua oficina. Os dados pertencem exclusivamente a você e podem ser importados ou auditados livremente sem restrições contratuais.",
      statistics: {
        totalCustomers: custList.length,
        totalVehicles: vehList.length,
        totalWorkOrders: ordersList.length,
        totalOrderItems: orderItemsList.length,
        totalQuotes: quotesList.length,
        totalCatalogItems: catList.length,
        totalMechanics: mechList.length,
        totalPayments: paymentList.length,
        totalTimeEntries: timeList.length,
      },
    },
    workshop: {
      info: wInfo,
      settings: wConfig,
    },
    customers: custList,
    vehicles: vehList,
    workOrders: ordersList,
    workOrderItems: orderItemsList,
    quotes: quotesList,
    quoteItems: quoteItemsList,
    catalog: catList,
    mechanics: mechList,
    payments: paymentList,
    timeEntries: timeList,
  };

  const jsonStr = JSON.stringify(fullBackupPayload, null, 2);
  return new Response(jsonStr, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="drivem-backup-completo-${safeWorkshopSlug}-${dateStr}.json"`,
    },
  });
}
