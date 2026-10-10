"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Papa from "papaparse";
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  FileUp,
  Loader2,
  Table,
  UploadCloud,
  X,
} from "lucide-react";
import { importCustomersAndVehicles, type ImportCustomerRow } from "@/actions/registry";
import { Modal } from "@/components/Modal";
import { Field, cn } from "@/components/ui";

export function ImportExcelModalButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn btn-secondary !rounded-full !px-4 !py-2 text-xs sm:text-sm font-semibold flex items-center gap-2 border-line bg-white shadow-2xs hover:bg-stone-50 transition-all"
        title="Migrar dados de planilhas do Excel"
      >
        <FileSpreadsheet className="size-4 text-emerald-600" />
        <span>Importar Excel / CSV</span>
      </button>

      {open && <ImportExcelModal open={open} onClose={() => setOpen(false)} />}
    </>
  );
}

export function ImportExcelModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const fileInputId = useId();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [fileName, setFileName] = useState("");
  const [parsedData, setParsedData] = useState<string[][]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [columnMap, setColumnMap] = useState({
    name: -1,
    phone: -1,
    plate: -1,
    vehicle: -1,
  });

  function handleFile(file: File) {
    setError(null);
    setSuccess(null);
    setFileName(file.name);

    Papa.parse<string[]>(file, {
      skipEmptyLines: true,
      encoding: "UTF-8",
      preview: 501,
      complete: (results) => {
        if (!results.data || results.data.length === 0) {
          setError("O arquivo selecionado está vazio.");
          return;
        }

        const rawRows = results.data;
        const firstRow = rawRows[0] || [];
        setHeaders(firstRow);
        setParsedData(rawRows.slice(1));
        if (rawRows.length > 500) {
          setError("Aviso: por segurança de memória do navegador, exibindo as primeiras 500 linhas para importação.");
        }

        // Auto-detecção inteligente de colunas
        const map = { name: -1, phone: -1, plate: -1, vehicle: -1 };
        firstRow.forEach((col, idx) => {
          const lower = String(col).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
          if (map.name === -1 && (lower.includes("nome") || lower.includes("cliente") || lower.includes("razao"))) {
            map.name = idx;
          } else if (
            map.phone === -1 &&
            (lower.includes("tel") || lower.includes("cel") || lower.includes("whats") || lower.includes("fone") || lower.includes("contato"))
          ) {
            map.phone = idx;
          } else if (map.plate === -1 && lower.includes("placa")) {
            map.plate = idx;
          } else if (
            map.vehicle === -1 &&
            (lower.includes("veic") || lower.includes("carro") || lower.includes("modelo") || lower.includes("auto"))
          ) {
            map.vehicle = idx;
          }
        });

        // Fallbacks se não encontrou cabeçalho explícito
        if (map.name === -1 && firstRow.length > 0) map.name = 0;
        if (map.phone === -1 && firstRow.length > 1) map.phone = 1;
        if (map.plate === -1 && firstRow.length > 2) map.plate = 2;
        if (map.vehicle === -1 && firstRow.length > 3) map.vehicle = 3;

        setColumnMap(map);
      },
      error: (err) => {
        setError(`Erro ao ler arquivo: ${err.message}`);
      },
    });
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  }

  function executeImport() {
    if (columnMap.name === -1) {
      setError("Selecione a coluna que contém o Nome do Cliente.");
      return;
    }

    const payload: ImportCustomerRow[] = parsedData
      .map((row) => {
        const name = row[columnMap.name]?.trim() || "";
        const phone = columnMap.phone >= 0 ? row[columnMap.phone]?.trim() : "";
        const plate = columnMap.plate >= 0 ? row[columnMap.plate]?.trim() : "";
        const vehicle = columnMap.vehicle >= 0 ? row[columnMap.vehicle]?.trim() : "";
        return { name, phone, plate, vehicle };
      })
      .filter((r) => r.name.length >= 2);

    if (payload.length === 0) {
      setError("Nenhum cliente com nome válido encontrado nas linhas selecionadas.");
      return;
    }

    setError(null);
    startTransition(async () => {
      const res = await importCustomersAndVehicles(payload);
      if (!res.ok) {
        setError(res.error);
        return;
      }

      setSuccess(`Sucesso! ${res.importedCount} clientes e ${res.vehiclesCount} veículos foram importados.`);
      setTimeout(() => {
        router.refresh();
        onClose();
      }, 1400);
    });
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Migrar Planilha do Excel / CSV"
      description="Importe rapidamente sua base de clientes e veículos do Excel em menos de 2 minutos."
      footer={
        parsedData.length > 0 ? (
          <>
            <button type="button" className="btn btn-secondary !rounded-full" onClick={onClose} disabled={pending}>
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-primary !rounded-full !px-5 font-bold"
              onClick={executeImport}
              disabled={pending || !!success}
            >
              {pending && <Loader2 className="size-4 animate-spin" />}
              Importar {parsedData.length} registros agora
            </button>
          </>
        ) : null
      }
    >
      <div className="space-y-4">
        {/* Feedback de Erro ou Sucesso */}
        {error && (
          <p className="flex items-center gap-2 rounded-2xl bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
            <AlertCircle className="size-4 shrink-0" />
            {error}
          </p>
        )}
        {success && (
          <p className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 ring-1 ring-emerald-200">
            <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
            {success}
          </p>
        )}

        {/* Zona de Drag & Drop */}
        {parsedData.length === 0 ? (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-stone-300 bg-stone-50/70 p-8 text-center hover:border-[#cbf348] hover:bg-[#cbf348]/5 transition-all"
          >
            <div className="grid size-14 place-items-center rounded-2xl bg-white shadow-xs text-stone-600 ring-1 ring-stone-200">
              <UploadCloud className="size-7 text-stone-500" />
            </div>
            <h4 className="mt-3 text-sm font-bold text-ink">Arraste seu arquivo do Excel (.csv ou .xlsx exportado)</h4>
            <p className="mt-1 text-xs text-muted max-w-sm">
              Suporta planilhas com colunas de Nome, Telefone/WhatsApp, Placa e Modelo do carro.
            </p>
            <label
              htmlFor={fileInputId}
              className="btn btn-primary !rounded-full !px-5 mt-4 text-xs font-bold cursor-pointer"
            >
              <FileUp className="size-4" />
              <span>Selecionar Arquivo no Computador</span>
            </label>
            <input
              id={fileInputId}
              type="file"
              accept=".csv,.txt,.tsv"
              className="sr-only"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) handleFile(e.target.files[0]);
              }}
            />
          </div>
        ) : (
          <div className="space-y-4">
            {/* Status do Arquivo Carregado */}
            <div className="flex items-center justify-between rounded-2xl bg-stone-100/80 px-4 py-2.5 text-xs">
              <div className="flex items-center gap-2 font-semibold text-ink">
                <FileSpreadsheet className="size-4 text-emerald-600" />
                <span className="truncate max-w-[200px] sm:max-w-xs">{fileName}</span>
                <span className="text-muted">({parsedData.length} linhas detectadas)</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setParsedData([]);
                  setHeaders([]);
                  setFileName("");
                }}
                className="text-stone-500 hover:text-rose-600 transition-colors"
                title="Trocar arquivo"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Mapeamento de Colunas */}
            <div className="rounded-2xl border border-line bg-white p-4">
              <p className="text-xs font-bold text-ink mb-3 flex items-center gap-2">
                <Table className="size-4 text-stone-400" />
                Confirme o mapeamento das colunas da sua planilha:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Coluna: Nome do Cliente *">
                  <select
                    className="input !text-xs !py-2"
                    value={columnMap.name}
                    onChange={(e) => setColumnMap((p) => ({ ...p, name: Number(e.target.value) }))}
                  >
                    <option value={-1}>Ignorar / Não mapeado</option>
                    {headers.map((h, i) => (
                      <option key={i} value={i}>
                        Coluna {i + 1}: {h || `(sem título)`}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Coluna: Telefone / WhatsApp">
                  <select
                    className="input !text-xs !py-2"
                    value={columnMap.phone}
                    onChange={(e) => setColumnMap((p) => ({ ...p, phone: Number(e.target.value) }))}
                  >
                    <option value={-1}>Ignorar / Não mapeado</option>
                    {headers.map((h, i) => (
                      <option key={i} value={i}>
                        Coluna {i + 1}: {h || `(sem título)`}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Coluna: Placa do Carro">
                  <select
                    className="input !text-xs !py-2"
                    value={columnMap.plate}
                    onChange={(e) => setColumnMap((p) => ({ ...p, plate: Number(e.target.value) }))}
                  >
                    <option value={-1}>Ignorar / Não mapeado</option>
                    {headers.map((h, i) => (
                      <option key={i} value={i}>
                        Coluna {i + 1}: {h || `(sem título)`}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Coluna: Modelo / Veículo">
                  <select
                    className="input !text-xs !py-2"
                    value={columnMap.vehicle}
                    onChange={(e) => setColumnMap((p) => ({ ...p, vehicle: Number(e.target.value) }))}
                  >
                    <option value={-1}>Ignorar / Não mapeado</option>
                    {headers.map((h, i) => (
                      <option key={i} value={i}>
                        Coluna {i + 1}: {h || `(sem título)`}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            </div>

            {/* Pré-visualização das Primeiras Linhas */}
            <div className="rounded-2xl border border-line bg-stone-50/50 p-3 overflow-hidden">
              <p className="text-[11px] font-bold text-muted uppercase tracking-wider mb-2">
                Pré-visualização (primeiras {Math.min(parsedData.length, 3)} linhas):
              </p>
              <div className="overflow-x-auto text-xs">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-line text-muted font-semibold">
                      <th className="pb-1.5 pr-2">Cliente</th>
                      <th className="pb-1.5 pr-2">Telefone</th>
                      <th className="pb-1.5 pr-2">Placa</th>
                      <th className="pb-1.5">Veículo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/60">
                    {parsedData.slice(0, 3).map((row, idx) => (
                      <tr key={idx} className="text-ink">
                        <td className="py-1.5 pr-2 font-medium">
                          {columnMap.name >= 0 ? row[columnMap.name] || "—" : "—"}
                        </td>
                        <td className="py-1.5 pr-2 text-muted">
                          {columnMap.phone >= 0 ? row[columnMap.phone] || "—" : "—"}
                        </td>
                        <td className="py-1.5 pr-2 font-mono text-[11px] font-bold">
                          {columnMap.plate >= 0 ? row[columnMap.plate] || "—" : "—"}
                        </td>
                        <td className="py-1.5 text-muted">
                          {columnMap.vehicle >= 0 ? row[columnMap.vehicle] || "—" : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
