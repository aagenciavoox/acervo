import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Database,
  FileJson,
  FileSpreadsheet,
  GitBranch,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import {
  ImportRecordBucket,
  SimulatedImportItem,
  formatImportBucketLabel,
} from '../../data/settingsArcoPreview';

interface DataMaintenanceSectionProps {
  sampleImportItems: SimulatedImportItem[];
  onOpenLegacySettings: () => void;
}

type ImportStep = 'idle' | 'resumo' | 'revisao';

const BUCKET_ORDER: ImportRecordBucket[] = ['novo', 'repetido', 'incompativel', 'pendente'];

function getBucketTone(bucket: ImportRecordBucket): string {
  switch (bucket) {
    case 'novo':
      return 'text-[#1e5641] dark:text-[#6fd1a6]';
    case 'repetido':
      return 'text-[#2e5e7a] dark:text-[#82bddc]';
    case 'incompativel':
      return 'text-[#8b2635] dark:text-[#f09ca7]';
    case 'pendente':
      return 'text-[#8c5e28] dark:text-[#e6b376]';
  }
}

export function DataMaintenanceSection({
  sampleImportItems,
  onOpenLegacySettings,
}: DataMaintenanceSectionProps) {
  const [importStep, setImportStep] = useState<ImportStep>('idle');
  const [bucketFilter, setBucketFilter] = useState<'todos' | ImportRecordBucket>('todos');
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);
  const [selectedExportInfo, setSelectedExportInfo] = useState<string | null>(null);
  const [cancelNotice, setCancelNotice] = useState<string | null>(null);

  const countByBucket = (bucket: ImportRecordBucket) =>
    sampleImportItems.filter((item) => item.bucket === bucket).length;

  const visibleItems =
    bucketFilter === 'todos'
      ? sampleImportItems
      : sampleImportItems.filter((item) => item.bucket === bucketFilter);

  const handleCancelImport = () => {
    setImportStep('idle');
    setBucketFilter('todos');
    setExpandedItemId(null);
    setCancelNotice(
      'Simulação de importação cancelada. Você voltou a Dados sem ler arquivos nem gravar alterações.'
    );
  };

  if (importStep !== 'idle') {
    return (
      <div className="space-y-5">
        <div className="pb-4 border-b border-[#e3e6ea] dark:border-[#26303d]">
          <div className="text-[11.5px] font-medium text-[#6e7887] dark:text-[#8b98a8]">
            Simulação em memória · nenhum arquivo real é lido
          </div>
          <h3 className="font-display text-[22px] font-semibold tracking-[-0.015em] text-[#121820] dark:text-[#e8edf3]">
            {importStep === 'resumo'
              ? 'Resumo da importação de exemplo'
              : 'Revisão final da importação simulada'}
          </h3>
        </div>

        {/* Summary counts */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {BUCKET_ORDER.map((bucket) => {
            const active = bucketFilter === bucket;
            return (
              <button
                key={bucket}
                type="button"
                aria-pressed={active}
                onClick={() => setBucketFilter(active ? 'todos' : bucket)}
                className={`text-left px-3.5 py-2.5 rounded-[5px] border transition-colors ${
                  active
                    ? 'border-[#1e5641] dark:border-[#6fd1a6] bg-[#eaf2ee]/65 dark:bg-[#1e5641]/20'
                    : 'border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] hover:bg-[#f7f8f9] dark:hover:bg-[#1a222c]'
                }`}
              >
                <div className={`text-[12px] font-medium ${getBucketTone(bucket)}`}>
                  {formatImportBucketLabel(bucket)}
                </div>
                <div className="font-mono-num text-[22px] font-semibold text-[#121820] dark:text-[#e8edf3] mt-0.5">
                  {countByBucket(bucket)}
                </div>
              </button>
            );
          })}
        </div>

        {importStep === 'resumo' ? (
          <>
            <div className="flex items-center justify-between gap-2 text-[12.5px] text-[#6e7887] dark:text-[#8b98a8]">
              <span>
                Mostrando <strong className="font-mono-num text-[#121820] dark:text-[#e8edf3]">{visibleItems.length}</strong> de {sampleImportItems.length} registros fictícios. Clique em um item para inspecionar os detalhes.
              </span>
              {bucketFilter !== 'todos' && (
                <button
                  type="button"
                  onClick={() => setBucketFilter('todos')}
                  className="text-[#1e5641] dark:text-[#6fd1a6] font-medium hover:underline"
                >
                  Mostrar todos
                </button>
              )}
            </div>

            <div className="border-y border-[#e3e6ea] dark:border-[#26303d] divide-y divide-[#eef0f3] dark:divide-[#222b36]">
              {visibleItems.map((item) => {
                const expanded = expandedItemId === item.id;
                return (
                  <div key={item.id} className="py-3">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                          <span className={`text-[12px] font-semibold ${getBucketTone(item.bucket)}`}>
                            {formatImportBucketLabel(item.bucket)}
                          </span>
                          <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                            {item.recordType}
                          </span>
                          <span className="font-semibold text-[13.5px] text-[#121820] dark:text-[#e8edf3]">
                            {item.title}
                          </span>
                        </div>
                        <div className="font-mono-num text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
                          {item.identifier} · origem: {item.sourceLabel}
                        </div>
                        <p className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf]">
                          {item.reason}
                        </p>
                      </div>

                      <button
                        type="button"
                        aria-expanded={expanded}
                        onClick={() => setExpandedItemId(expanded ? null : item.id)}
                        className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee] dark:hover:bg-[#1e5641]/25 shrink-0 self-start"
                      >
                        {expanded ? 'Ocultar detalhes' : 'Detalhes'}
                      </button>
                    </div>

                    {expanded && (
                      <div className="mt-3 p-3 rounded-[5px] border border-[#eef0f3] dark:border-[#222b36] bg-[#f7f8f9] dark:bg-[#0e1217] space-y-2 text-[12.5px]">
                        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {item.details.map((d) => (
                            <div key={d.label}>
                              <dt className="text-[11px] text-[#6e7887] dark:text-[#8b98a8]">
                                {d.label}
                              </dt>
                              <dd className="font-medium text-[#121820] dark:text-[#e8edf3]">
                                {d.value}
                              </dd>
                            </div>
                          ))}
                        </dl>
                        <div className="pt-2 border-t border-[#e3e6ea] dark:border-[#26303d] text-[12px] text-[#4e5968] dark:text-[#a7b1bf]">
                          <strong>Ação simulada:</strong> {item.actionSummary}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={handleCancelImport}
                className="h-10 sm:h-9 px-3.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] text-[13px] font-medium text-[#4e5968] dark:text-[#a7b1bf]"
              >
                Cancelar e voltar a Dados
              </button>
              <button
                type="button"
                onClick={() => setImportStep('revisao')}
                className="h-10 sm:h-9 px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[13px] font-medium inline-flex items-center gap-1.5"
              >
                Avançar para revisão
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </>
        ) : (
          <div className="space-y-5">
            <div className="p-4 rounded-[6px] border border-[#e3e6ea] dark:border-[#26303d] bg-[#f7f8f9] dark:bg-[#11161d] space-y-2 text-[13px] text-[#4e5968] dark:text-[#a7b1bf]">
              <p className="font-semibold text-[#121820] dark:text-[#e8edf3]">
                O que aconteceria em uma importação real (apenas simulação):
              </p>
              <ul className="space-y-1 list-disc list-inside">
                <li>
                  <strong>{countByBucket('novo')} registro(s) novo(s)</strong> seriam adicionados sem sobrescrever itens existentes.
                </li>
                <li>
                  <strong>{countByBucket('repetido')} registro(s) repetido(s)</strong> exigiriam escolha manual entre pular, manter ambos ou atualizar campos vazios.
                </li>
                <li>
                  <strong>{countByBucket('incompativel')} registro(s) incompatível(is)</strong> seriam isolados por erro estrutural.
                </li>
                <li>
                  <strong>{countByBucket('pendente')} registro(s) pendente(s)</strong> iriam para a fila de revisão antes da catalogação.
                </li>
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#e3e6ea] dark:border-[#26303d]">
              <button
                type="button"
                onClick={() => setImportStep('resumo')}
                className="h-10 sm:h-9 px-3.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] text-[13px] font-medium text-[#4e5968] dark:text-[#a7b1bf] inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Voltar ao resumo
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCancelImport}
                  className="h-10 sm:h-9 px-4 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] text-[13px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f2f4f7] dark:hover:bg-[#1c2430]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled
                  title="Gravação desabilitada nesta prévia visual"
                  className="h-10 sm:h-9 px-4 rounded-[5px] bg-[#1e5641] text-white text-[13px] font-medium opacity-45 cursor-not-allowed"
                >
                  Aplicar (indisponível na prévia)
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#e3e6ea] dark:border-[#26303d]">
        <h3 className="font-display text-[22px] font-semibold tracking-[-0.015em] text-[#121820] dark:text-[#e8edf3]">
          Dados, importação e exportação
        </h3>
        <p className="text-[13px] text-[#4e5968] dark:text-[#a7b1bf] mt-0.5 max-w-2xl">
          Prévia em simulação dos formatos de cópia de segurança e restauração. Nenhum arquivo real é lido ou substituído aqui.
        </p>
      </div>

      {cancelNotice && (
        <div
          role="status"
          aria-live="polite"
          className="px-3.5 py-2.5 rounded-[5px] border border-[#1e5641]/25 bg-[#eaf2ee]/70 dark:bg-[#1e5641]/20 text-[12.5px] text-[#121820] dark:text-[#e8edf3] flex items-center justify-between gap-2"
        >
          <span>{cancelNotice}</span>
          <button
            type="button"
            onClick={() => setCancelNotice(null)}
            aria-label="Fechar aviso"
            className="text-[#6e7887]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Export / backup options explanation */}
      <section className="space-y-3">
        <h4 className="text-[14px] font-semibold text-[#121820] dark:text-[#e8edf3]">
          O que cada cópia incluiria
        </h4>

        <div className="border-y border-[#e3e6ea] dark:border-[#26303d] divide-y divide-[#eef0f3] dark:divide-[#222b36]">
          {[
            {
              id: 'json',
              icon: FileJson,
              title: 'Cópia completa em JSON',
              subtitle: 'Backup estrutural integral para restauração',
              includes:
                'Inclui obras, edições, exemplares, estantes, leituras, preferências, tags pessoais e referências do ARCO preservando relacionamentos.',
            },
            {
              id: 'csv',
              icon: FileSpreadsheet,
              title: 'Tabelas em CSV',
              subtitle: 'Planilhas abertas para consulta e análise',
              includes:
                'Inclui arquivos separados para catálogo de obras, exemplares com localização física, histórico de leituras e tags pessoais.',
            },
            {
              id: 'arco',
              icon: GitBranch,
              title: 'Tabelas de referência do ARCO',
              subtitle: 'Vocabulário controlado independente do catálogo',
              includes:
                'Inclui dimensões, códigos textuais, hierarquia de categorias superiores, sinônimos, critérios de inclusão/exclusão, versões e situações.',
            },
          ].map((opt) => {
            const Icon = opt.icon;
            const expanded = selectedExportInfo === opt.id;
            return (
              <div key={opt.id} className="py-3.5 flex flex-col sm:flex-row sm:items-start gap-3">
                <Icon className="w-4 h-4 mt-1 text-[#1e5641] dark:text-[#6fd1a6] shrink-0" />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-semibold text-[13.5px] text-[#121820] dark:text-[#e8edf3]">
                      {opt.title}
                    </span>
                    <span className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">
                      {opt.subtitle}
                    </span>
                  </div>
                  <p className="text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf] leading-relaxed">
                    {opt.includes}
                  </p>
                  {expanded && (
                    <div className="text-[12px] text-[#1e5641] dark:text-[#6fd1a6] pt-0.5">
                      Simulação apenas: use “Abrir funções atuais preservadas” abaixo se precisar baixar um backup real do catálogo existente.
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedExportInfo(expanded ? null : opt.id)}
                  className="h-9 sm:h-8 px-3 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] text-[12.5px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f2f4f7] dark:hover:bg-[#1c2430] whitespace-nowrap shrink-0 self-start"
                >
                  Simular prévia
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Import simulation launcher */}
      <section className="pt-2 space-y-3">
        <h4 className="text-[14px] font-semibold text-[#121820] dark:text-[#e8edf3]">
          Simulação de restauração / importação
        </h4>
        <div className="p-4 rounded-[6px] border border-[#e3e6ea] dark:border-[#26303d] bg-[#f7f8f9] dark:bg-[#11161d] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[13.5px] font-medium text-[#121820] dark:text-[#e8edf3]">
              Pacote de exemplo (6 registros fictícios)
            </div>
            <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8]">
              Mostra novos, repetidos, incompatíveis e pendentes com detalhes e etapa de revisão antes de confirmar ou cancelar.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setCancelNotice(null);
              setImportStep('resumo');
            }}
            className="h-10 sm:h-9 px-4 rounded-[5px] bg-[#1e5641] hover:bg-[#164231] dark:bg-[#2b7a5b] dark:hover:bg-[#35916d] text-white text-[13px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Upload className="w-4 h-4" />
            Abrir importação de exemplo
          </button>
        </div>
      </section>

      {/* Separate preserved access to existing functions */}
      <section className="pt-5 border-t border-[#e3e6ea] dark:border-[#26303d] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-[12.5px] text-[#4e5968] dark:text-[#a7b1bf]">
          <ShieldCheck className="w-4 h-4 mt-0.5 text-[#1e5641] dark:text-[#6fd1a6] shrink-0" />
          <div>
            <div className="font-semibold text-[#121820] dark:text-[#e8edf3]">
              Funções atuais preservadas separadamente
            </div>
            <p>
              Backup/exportação real, restauração local e edição de estantes continuam intactos e sem alteração por esta prévia.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenLegacySettings}
          className="h-10 sm:h-9 px-3.5 rounded-[5px] border border-[#d6dbe2] dark:border-[#2e3a48] text-[13px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:bg-[#eaf2ee] dark:hover:bg-[#1e5641]/25 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Database className="w-3.5 h-3.5" />
          Abrir funções atuais preservadas
        </button>
      </section>
    </div>
  );
}
