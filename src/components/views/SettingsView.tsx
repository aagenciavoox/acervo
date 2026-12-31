import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Database,
  Download,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { Bookcase, LibrarySettings, SchemaBackupMeta, ViewId } from '../../types/library';
import { LegacyContentsSummary } from '../../lib/explore';
import { StorageDiagnostics, formatBytesBR } from '../../lib/localDb';
import { BibliographicProvidersPanel } from '../settings/BibliographicProvidersPanel';

interface EntityCounts {
  authors: number;
  works: number;
  editions: number;
  copies: number;
  readingRecords: number;
}

interface SettingsViewProps {
  settings: LibrarySettings;
  bookcases: Bookcase[];
  schemaVersion: number;
  entityCounts: EntityCounts;
  schemaBackups: SchemaBackupMeta[];
  saveRevision: number;
  updatedAt: string;
  saveError?: string | null;
  storageDiagnostics?: StorageDiagnostics | null;
  onRefreshStorageDiagnostics?: () => void;
  onClearIsbnCache?: () => Promise<void> | void;
  legacyContentsSummary: LegacyContentsSummary;
  onUpdateSettings: (partial: Partial<LibrarySettings>) => void;
  onUpdateBookcase: (bookcase: Bookcase) => void;
  onExportJson: () => string;
  onExportCsv: () => string;
  onImportJson: (raw: string) => boolean;
  onGetBackupJson: (backupKey: string) => string | null;
  onResetSeed: () => void;
  onClearAll: () => void;
  onNavigate: (view: ViewId) => void;
}

function downloadFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function SettingsView({
  settings,
  bookcases,
  schemaVersion,
  entityCounts,
  schemaBackups,
  saveRevision,
  updatedAt,
  saveError,
  storageDiagnostics,
  onRefreshStorageDiagnostics,
  onClearIsbnCache,
  legacyContentsSummary,
  onUpdateSettings,
  onUpdateBookcase,
  onExportJson,
  onExportCsv,
  onImportJson,
  onGetBackupJson,
  onResetSeed,
  onClearAll,
  onNavigate,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    onRefreshStorageDiagnostics?.();
  }, [onRefreshStorageDiagnostics, saveRevision]);

  const totalShelves = bookcases.reduce((acc, bc) => acc + bc.shelves.length, 0);

  return (
    <div className="space-y-8 pb-12 max-w-4xl">
      <div>
        <h2 className="font-display text-[28px] font-semibold tracking-[-0.02em] text-[#121820] dark:text-[#e8edf3]">
          Configurações
        </h2>
        <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf] mt-0.5 tabular-nums">
          Salvo neste aparelho · Esquema v{schemaVersion} · Revisão #{saveRevision} · Última gravação:{' '}
          {new Date(updatedAt).toLocaleString('pt-BR')}
        </p>
      </div>

      {/* Preferências de interface */}
      <section className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-[15px] font-semibold text-[#121820] dark:text-[#e8edf3]">
            Aparência e navegação
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('perfil')}
            className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
          >
            Editar perfil e meta anual
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
          <div>
            <label
              htmlFor="settings-theme"
              className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1"
            >
              Tema da interface
            </label>
            <select
              id="settings-theme"
              value={settings.theme}
              onChange={(e) =>
                onUpdateSettings({ theme: e.target.value as 'light' | 'dark' })
              }
              className="w-full h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
            >
              <option value="light">Tema claro</option>
              <option value="dark">Tema escuro</option>
            </select>
          </div>
          <div>
            <label
              htmlFor="settings-sidebar"
              className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1"
            >
              Menu lateral no desktop
            </label>
            <select
              id="settings-sidebar"
              value={settings.sidebarCollapsed ? 'collapsed' : 'expanded'}
              onChange={(e) =>
                onUpdateSettings({ sidebarCollapsed: e.target.value === 'collapsed' })
              }
              className="w-full h-9 px-2.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
            >
              <option value="expanded">Expandido (com rótulos)</option>
              <option value="collapsed">Recolhido (somente ícones)</option>
            </select>
          </div>
        </div>
      </section>

      {/* Estrutura das estantes */}
      <section className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5 space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-[15px] font-semibold text-[#121820] dark:text-[#e8edf3]">
            Estrutura das estantes ({bookcases.length} estantes · {totalShelves} prateleiras)
          </h3>
        </div>
        <div className="divide-y divide-[#eef0f3] dark:divide-[#222b36]">
          {bookcases.map((bc) => (
            <div
              key={bc.id}
              className="py-2.5 flex flex-col sm:flex-row sm:items-center gap-3 text-[13px]"
            >
              <span className="font-mono-num text-[12px] font-semibold w-10 shrink-0 text-[#4e5968] dark:text-[#a7b1bf]">
                {bc.code}
              </span>
              <input
                type="text"
                aria-label={`Nome da estante ${bc.code}`}
                value={bc.name}
                onChange={(e) => onUpdateBookcase({ ...bc, name: e.target.value })}
                className="flex-1 h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
              />
              <input
                type="text"
                aria-label={`Ambiente da estante ${bc.code}`}
                value={bc.room}
                onChange={(e) => onUpdateBookcase({ ...bc, room: e.target.value })}
                className="sm:w-40 h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217]"
              />
              <span className="font-mono-num text-[12px] text-[#6e7887] dark:text-[#8b98a8] w-20 sm:text-right shrink-0">
                {bc.shelves.length} prat.
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Backup e manutenção */}
      <section className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5 space-y-4">
        <h3 className="text-[15px] font-semibold text-[#121820] dark:text-[#e8edf3]">
          Backup e dados
        </h3>

        <div className="p-3.5 rounded-[5px] border border-[#eef0f3] dark:border-[#222b36] bg-[#f7f8f9] dark:bg-[#0e1217] space-y-3 text-[12.5px]">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="font-semibold text-[#121820] dark:text-[#e8edf3]">
              Modelo de dados relacional (Esquema v{schemaVersion})
            </div>
            <span className="font-mono-num text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
              Autores · Obras · Edições · Exemplares · Leituras
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {[
              ['Autores', entityCounts.authors],
              ['Obras', entityCounts.works],
              ['Edições', entityCounts.editions],
              ['Exemplares', entityCounts.copies],
              ['Leituras', entityCounts.readingRecords],
            ].map(([label, value]) => (
              <div
                key={String(label)}
                className="px-3 py-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23]"
              >
                <div className="text-[11px] text-[#6e7887] dark:text-[#8b98a8]">{label}</div>
                <div className="font-mono-num text-[16px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                  {value}
                </div>
              </div>
            ))}
          </div>

          {schemaBackups.length > 0 && (
            <div className="pt-2 border-t border-[#e3e6ea] dark:border-[#26303d] space-y-1.5">
              <div className="text-[11.5px] font-semibold text-[#4e5968] dark:text-[#a7b1bf]">
                Backups automáticos pré-migração
              </div>
              {schemaBackups.map((bk) => (
                <div
                  key={bk.backupKey}
                  className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#4e5968] dark:text-[#a7b1bf]"
                >
                  <span className="tabular-nums">
                    v{bk.fromVersion} → v{bk.toVersion} ·{' '}
                    {new Date(bk.createdAt).toLocaleString('pt-BR')} ·{' '}
                    {bk.booksCount} livro(s) · {bk.authorsCount} autor(es)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const raw = onGetBackupJson(bk.backupKey);
                      if (!raw) return;
                      downloadFile(
                        raw,
                        `acervo-pre-migracao-v${bk.fromVersion}-${bk.createdAt.slice(0, 10)}.json`,
                        'application/json'
                      );
                    }}
                    className="text-[#1e5641] dark:text-[#6fd1a6] font-medium hover:underline"
                  >
                    Baixar snapshot
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-3.5 rounded-[5px] border border-[#eef0f3] dark:border-[#222b36] bg-[#f7f8f9] dark:bg-[#0e1217] space-y-3 text-[12.5px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-semibold text-[#121820] dark:text-[#e8edf3] inline-flex items-center gap-1.5">
              <Database className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6]" />
              Armazenamento local e capacidade
            </div>
            <div className="flex items-center gap-2">
              {onRefreshStorageDiagnostics && (
                <button
                  type="button"
                  onClick={onRefreshStorageDiagnostics}
                  className="text-[11.5px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:text-[#1e5641] dark:hover:text-[#6fd1a6] inline-flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  Atualizar
                </button>
              )}
              {onClearIsbnCache && (
                <button
                  type="button"
                  onClick={() => void onClearIsbnCache()}
                  className="text-[11.5px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline"
                >
                  Limpar cache de ISBN
                </button>
              )}
            </div>
          </div>

          {(saveError || storageDiagnostics?.lastWriteError) && (
            <div
              role="alert"
              className="flex items-start gap-2 px-3 py-2 rounded-[4px] border border-[#b47b1e]/40 bg-[#fef6e4] dark:bg-[#3d2d07]/60 text-[12px] text-[#7d520b] dark:text-[#f0c774]"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{saveError || storageDiagnostics?.lastWriteError}</span>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="px-3 py-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23]">
              <div className="text-[11px] text-[#6e7887] dark:text-[#8b98a8]">Motor ativo</div>
              <div className="text-[12.5px] font-semibold text-[#121820] dark:text-[#e8edf3] mt-0.5">
                {storageDiagnostics?.backend ?? 'IndexedDB + localStorage'}
              </div>
            </div>
            <div className="px-3 py-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23]">
              <div className="text-[11px] text-[#6e7887] dark:text-[#8b98a8]">Catálogo atual</div>
              <div className="font-mono-num text-[14px] font-semibold text-[#121820] dark:text-[#e8edf3] mt-0.5">
                {storageDiagnostics ? formatBytesBR(storageDiagnostics.stateBytes) : '—'}
              </div>
            </div>
            <div className="px-3 py-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23]">
              <div className="text-[11px] text-[#6e7887] dark:text-[#8b98a8]">
                Capas locais ({storageDiagnostics?.coversCount ?? 0})
              </div>
              <div className="font-mono-num text-[14px] font-semibold text-[#121820] dark:text-[#e8edf3] mt-0.5">
                {storageDiagnostics ? formatBytesBR(storageDiagnostics.coversBytes) : '—'}
              </div>
            </div>
            <div className="px-3 py-2 rounded-[4px] border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23]">
              <div className="text-[11px] text-[#6e7887] dark:text-[#8b98a8]">
                Cache ISBN ({storageDiagnostics?.isbnCacheCount ?? 0})
              </div>
              <div className="font-mono-num text-[14px] font-semibold text-[#121820] dark:text-[#e8edf3] mt-0.5">
                {storageDiagnostics ? formatBytesBR(storageDiagnostics.isbnCacheBytes) : '—'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#4e5968] dark:text-[#a7b1bf] tabular-nums">
            <span>
              Cota estimada do navegador:{' '}
              <strong className="font-mono-num text-[#121820] dark:text-[#e8edf3]">
                {storageDiagnostics?.browserUsageBytes != null &&
                storageDiagnostics?.browserQuotaBytes != null
                  ? `${formatBytesBR(storageDiagnostics.browserUsageBytes)} de ${formatBytesBR(
                      storageDiagnostics.browserQuotaBytes
                    )}`
                  : `localStorage: ${formatBytesBR(storageDiagnostics?.localStorageUsedBytes ?? 0)}`}
              </strong>
            </span>
            <span>
              Projeção para 5.000 exemplares com capas:{' '}
              <strong className="font-mono-num text-[#1e5641] dark:text-[#6fd1a6]">
                ~{formatBytesBR(storageDiagnostics?.estimated5000Bytes ?? 120 * 1024 * 1024)}
              </strong>{' '}
              (suportado via IndexedDB)
            </span>
          </div>
        </div>

        <div className="p-3.5 rounded-[5px] border border-[#eef0f3] dark:border-[#222b36] bg-[#f7f8f9] dark:bg-[#0e1217] text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] space-y-1">
          <div className="font-semibold text-[#121820] dark:text-[#e8edf3]">
            Registros preservados da antiga área de Conteúdos
          </div>
          <p className="tabular-nums">
            {legacyContentsSummary.archivedRecordsCount} registro(s) arquivado(s) ·{' '}
            {legacyContentsSummary.partnershipsCount} livro(s) de parceria/recebido ·{' '}
            {legacyContentsSummary.reviewsCount} com resenha ·{' '}
            {legacyContentsSummary.potentialCount} com potencial editorial. Todos são mantidos no armazenamento local e incluídos na exportação JSON.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() =>
              downloadFile(onExportJson(), `acervo-backup-${new Date().toISOString().slice(0, 10)}.json`, 'application/json')
            }
            className="h-9 px-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] inline-flex items-center gap-1.5 text-[13px] font-medium hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]"
          >
            <Download className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6]" />
            Exportar JSON
          </button>
          <button
            type="button"
            onClick={() =>
              downloadFile(onExportCsv(), `acervo-planilha-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8')
            }
            className="h-9 px-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] inline-flex items-center gap-1.5 text-[13px] font-medium hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]"
          >
            <Download className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6]" />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-9 px-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] inline-flex items-center gap-1.5 text-[13px] font-medium hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]"
          >
            <Upload className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6]" />
            Importar JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              file.text().then((text) => {
                onImportJson(text);
                if (fileInputRef.current) fileInputRef.current.value = '';
              });
            }}
          />
        </div>

        <div className="pt-4 border-t border-[#eef0f3] dark:border-[#222b36] flex flex-wrap gap-3">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="h-9 px-3.5 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] inline-flex items-center gap-1.5 text-[13px] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]"
            >
              <RotateCcw className="w-4 h-4" />
              Restaurar acervo de exemplo
            </button>
          ) : (
            <div className="flex items-center gap-2 text-[12.5px]">
              <span>Confirmar restauração?</span>
              <button
                type="button"
                onClick={() => {
                  onResetSeed();
                  setConfirmReset(false);
                }}
                className="h-8 px-3 rounded-[4px] bg-[#1e5641] text-white font-medium"
              >
                Restaurar
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="h-8 px-3 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441]"
              >
                Cancelar
              </button>
            </div>
          )}

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="h-9 px-3.5 rounded-[5px] border border-[#8b2635]/40 inline-flex items-center gap-1.5 text-[13px] text-[#8b2635] dark:text-[#f08b97] hover:bg-[#8b2635]/10"
            >
              <Trash2 className="w-4 h-4" />
              Limpar livros cadastrados
            </button>
          ) : (
            <div className="flex items-center gap-2 text-[12.5px]">
              <span className="text-[#8b2635]">Remover todos os livros?</span>
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setConfirmClear(false);
                }}
                className="h-8 px-3 rounded-[4px] bg-[#8b2635] text-white font-medium"
              >
                Confirmar
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="h-8 px-3 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441]"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>
      </section>
      {/* Consultas bibliográficas multi-API (saúde, credenciais no servidor, cotas e prioridade) */}
      <BibliographicProvidersPanel />
    </div>
  );
}
