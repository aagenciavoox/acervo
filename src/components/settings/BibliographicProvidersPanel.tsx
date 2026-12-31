import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Lock,
  RefreshCw,
  Server,
  ShieldCheck,
} from 'lucide-react';
import {
  fetchBibliographicProviderStatus,
  changeOwnerAccess,
  ProvidersApiResponse,
  updateBibliographicProviderConfig,
} from '../../lib/bibliographic/client';
import {
  BibliographicProviderId,
  ProviderHealthState,
  ProviderStatusSummary,
} from '../../lib/bibliographic/types';

const HEALTH_BADGE: Record<
  ProviderHealthState,
  { label: string; cls: string }
> = {
  healthy: {
    label: 'Saudável',
    cls: 'border-[#1e5641]/30 bg-[#edf5f1] text-[#1e5641] dark:bg-[#142c22] dark:text-[#6fd1a6]',
  },
  degraded: {
    label: 'Instável',
    cls: 'border-[#e5d2aa] bg-[#fcf7ec] text-[#8a6213] dark:bg-[#261f12] dark:text-[#e3be6d]',
  },
  rate_limited: {
    label: 'Limite (429)',
    cls: 'border-[#e5d2aa] bg-[#fcf7ec] text-[#8a6213] dark:bg-[#261f12] dark:text-[#e3be6d]',
  },
  unavailable: {
    label: 'Indisponível',
    cls: 'border-[#e5c2c7] bg-[#fdf3f4] text-[#8b2635] dark:bg-[#2a171b] dark:text-[#f08b97]',
  },
  disabled: {
    label: 'Desativado',
    cls: 'border-[#dce2e8] bg-[#f7f8f9] text-[#4e5968] dark:border-[#2a3441] dark:bg-[#19202a] dark:text-[#a7b1bf]',
  },
  unconfigured: {
    label: 'Sem credencial',
    cls: 'border-[#dce2e8] bg-[#f7f8f9] text-[#4e5968] dark:border-[#2a3441] dark:bg-[#19202a] dark:text-[#a7b1bf]',
  },
};

export function BibliographicProvidersPanel() {
  const [data, setData] = useState<ProvidersApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [accessError, setAccessError] = useState('');
  const [priorityTab, setPriorityTab] = useState<'br' | 'intl'>('br');

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchBibliographicProviderStatus();
      setData(res);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleOwnerAccess = async (code?: string) => {
    setSaving(true);
    setAccessError('');
    try {
      await changeOwnerAccess(code);
      window.dispatchEvent(new Event('acervo:locked'));
    } catch (e) {
      setAccessError(e instanceof Error ? e.message : 'Não foi possível liberar o acesso.');
    } finally { setSaving(false); }
  };

  const handleToggleProvider = async (provider: ProviderStatusSummary) => {
    if (!data) return;
    // Bookinfo cannot be enabled unless credentials + access confirmation are set on the server
    if (provider.id === 'bookinfo' && !provider.accessConfirmed) return;
    setSaving(true);
    try {
      const next = await updateBibliographicProviderConfig({
        enabledByProvider: {
          ...data.runtimeConfig.enabledByProvider,
          [provider.id]: !provider.enabled,
        },
      });
      setData(next);
    } finally {
      setSaving(false);
    }
  };

  const handleMovePriority = async (
    providerId: BibliographicProviderId,
    direction: 'up' | 'down'
  ) => {
    if (!data) return;
    const key = priorityTab === 'br' ? 'priorityOrderBr' : 'priorityOrderIntl';
    const current = [...data.runtimeConfig[key]];
    const idx = current.indexOf(providerId);
    if (idx < 0) return;
    const target = direction === 'up' ? idx - 1 : idx + 1;
    if (target < 0 || target >= current.length) return;
    [current[idx], current[target]] = [current[target], current[idx]];

    setSaving(true);
    try {
      const next = await updateBibliographicProviderConfig({
        [key]: current,
      });
      setData(next);
    } finally {
      setSaving(false);
    }
  };

  const handleResetBackoff = async () => {
    setSaving(true);
    try {
      const next = await updateBibliographicProviderConfig({ resetBackoff: true });
      setData(next);
    } finally {
      setSaving(false);
    }
  };

  const orderedProviders: ProviderStatusSummary[] = data
    ? (priorityTab === 'br'
        ? data.runtimeConfig.priorityOrderBr
        : data.runtimeConfig.priorityOrderIntl
      )
        .map((id) => data.providers.find((p) => p.id === id))
        .filter((p): p is ProviderStatusSummary => Boolean(p))
    : [];

  return (
    <section
      aria-label="Consultas bibliográficas multi-API"
      className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#eef0f3] dark:border-[#222b36]">
        <div>
          <h3 className="inline-flex items-center gap-2 text-[15px] font-semibold text-[#121820] dark:text-[#e8edf3]">
            <Server className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6]" />
            Consultas bibliográficas (Provedores, cotas e prioridade)
          </h3>
          <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5">
            Adaptadores independentes com mesclagem por campo, validação de capa e proteção contra divergência de edição.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={handleResetBackoff}
            className="h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]"
          >
            Reiniciar cooldown
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={refresh}
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] text-[12px] font-medium text-[#121820] dark:text-[#e8edf3] hover:bg-[#f4f5f7] dark:hover:bg-[#1c2430]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Atualizar saúde
          </button>
        </div>
      </div>

      {/* Política de segurança de credenciais */}
      <div className="p-3.5 rounded-[5px] border border-[#1e5641]/25 bg-[#f4faf7] dark:bg-[#13241d] flex flex-wrap items-start justify-between gap-3 text-[12px]">
        <div className="flex items-start gap-2 min-w-0">
          <ShieldCheck className="w-4 h-4 text-[#1e5641] dark:text-[#6fd1a6] shrink-0 mt-0.5" />
          <div className="text-[#234336] dark:text-[#b9e6d0]">
            <div className="font-semibold">
              Credenciais isoladas no servidor (nunca no navegador, código público ou logs)
            </div>
            <p className="mt-0.5 opacity-90">
              Configure tokens somente em variáveis de ambiente do servidor (<code className="font-mono-num">.env.local</code>):{' '}
              <code className="font-mono-num">GOOGLE_BOOKS_API_KEY</code>,{' '}
              <code className="font-mono-num">ISBNLAB_API_TOKEN</code> e, quando contratada e confirmada,{' '}
              <code className="font-mono-num">BOOKINFO_API_BASE_URL</code> /{' '}
              <code className="font-mono-num">BOOKINFO_API_TOKEN</code> /{' '}
              <code className="font-mono-num">BOOKINFO_ACCESS_CONFIRMED=true</code>.
            </p>
          </div>
        </div>
        <span className="font-mono-num text-[11px] px-2 py-1 rounded-[4px] border border-[#1e5641]/25 bg-white/80 dark:bg-[#0e1217] text-[#1e5641] dark:text-[#6fd1a6] shrink-0">
          {data?.serverProxyActive ? 'Proxy do servidor ativo' : 'Modo público local'}
        </span>
      </div>

      {data?.ownerAuthorized && (
        <div className="p-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#26303d] flex flex-wrap gap-2 items-center justify-between text-[13px]">
          <div className="flex items-center gap-2"><Lock className="w-4 h-4" /> Acesso privado ativo neste navegador.</div>
          <button type="button" disabled={saving} onClick={()=>handleOwnerAccess()} className="border rounded px-3 py-1">Bloquear Acervo</button>
          {accessError && <p role="alert" className="text-red-600 text-[12px]">{accessError}</p>}
        </div>
      )}

      {/* Seletor de ordem de prioridade (Edições Brasileiras vs Importadas) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] p-0.5 bg-[#f7f8f9] dark:bg-[#0e1217]">
          <button
            type="button"
            onClick={() => setPriorityTab('br')}
            className={`h-7 px-3 rounded-[4px] text-[12px] font-medium transition-colors ${
              priorityTab === 'br'
                ? 'bg-[#1e5641] text-white'
                : 'text-[#4e5968] dark:text-[#a7b1bf]'
            }`}
          >
            Ordem para edições brasileiras (978-85 / 978-65)
          </button>
          <button
            type="button"
            onClick={() => setPriorityTab('intl')}
            className={`h-7 px-3 rounded-[4px] text-[12px] font-medium transition-colors ${
              priorityTab === 'intl'
                ? 'bg-[#1e5641] text-white'
                : 'text-[#4e5968] dark:text-[#a7b1bf]'
            }`}
          >
            Ordem para importados
          </button>
        </div>
        <span className="text-[11.5px] text-[#6e7887] dark:text-[#8b98a8]">
          Use as setas para ajustar a prioridade de preenchimento por campo
        </span>
      </div>

      {/* Lista de provedores */}
      <ul className="divide-y divide-[#eef0f3] dark:divide-[#222b36] border border-[#eef0f3] dark:border-[#222b36] rounded-[5px]">
        {orderedProviders.map((provider, idx) => {
          const badge = HEALTH_BADGE[provider.health];
          const isBookinfoLocked = provider.id === 'bookinfo' && !provider.accessConfirmed;

          return (
            <li
              key={provider.id}
              data-provider-id={provider.id}
              className="p-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 bg-white dark:bg-[#151b23]"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-num text-[11.5px] font-semibold text-[#6e7887] dark:text-[#8b98a8]">
                    #{idx + 1}
                  </span>
                  <span className="text-[13.5px] font-semibold text-[#121820] dark:text-[#e8edf3]">
                    {provider.name}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] border text-[11px] font-medium ${badge.cls}`}
                  >
                    {provider.health === 'healthy' ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : provider.health === 'rate_limited' || provider.health === 'unavailable' ? (
                      <AlertTriangle className="w-3 h-3" />
                    ) : (
                      <Lock className="w-3 h-3" />
                    )}
                    {badge.label}
                  </span>
                  <span className="text-[11px] text-[#6e7887] dark:text-[#8b98a8]">
                    {provider.requiresCredentials
                      ? provider.credentialsConfigured
                        ? 'Credencial no servidor: configurada'
                        : 'Credencial no servidor: ausente'
                      : provider.credentialsConfigured
                        ? 'Chave opcional configurada'
                        : 'Acesso público'}
                  </span>
                </div>

                <p className="text-[12px] text-[#4e5968] dark:text-[#a7b1bf]">
                  {provider.description}
                </p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] font-mono-num">
                  <span>
                    Limite: {provider.quota.requestsPerSecond} req/s
                    {provider.quota.dailyLimit
                      ? ` · ${provider.quota.usedToday}/${provider.quota.dailyLimit} hoje`
                      : ` · ${provider.quota.usedToday} hoje`}
                  </span>
                  <span>
                    Chamadas: {provider.totalCalls} (ok {provider.successCalls} · 404 {provider.notFoundCalls} · 429 {provider.rateLimitedCalls})
                  </span>
                  <span>
                    Latência média: {provider.avgLatencyMs != null ? `${provider.avgLatencyMs} ms` : '—'}
                  </span>
                </div>

                {provider.lastError && (
                  <p className="text-[11.5px] text-[#8a6213] dark:text-[#e3be6d]">
                    Último aviso: {provider.lastError}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={saving || idx === 0}
                  onClick={() => handleMovePriority(provider.id, 'up')}
                  aria-label={`Subir prioridade de ${provider.name}`}
                  className="w-7 h-7 inline-flex items-center justify-center rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f4f5f7] disabled:opacity-35"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={saving || idx === orderedProviders.length - 1}
                  onClick={() => handleMovePriority(provider.id, 'down')}
                  aria-label={`Descer prioridade de ${provider.name}`}
                  className="w-7 h-7 inline-flex items-center justify-center rounded-[4px] border border-[#e3e6ea] dark:border-[#2a3441] text-[#4e5968] dark:text-[#a7b1bf] hover:bg-[#f4f5f7] disabled:opacity-35"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={saving || isBookinfoLocked}
                  onClick={() => handleToggleProvider(provider)}
                  title={
                    isBookinfoLocked
                      ? 'Configure BOOKINFO_API_BASE_URL, BOOKINFO_API_TOKEN e BOOKINFO_ACCESS_CONFIRMED=true no servidor para habilitar.'
                      : undefined
                  }
                  className={`h-7 px-2.5 rounded-[4px] text-[12px] font-medium border transition-colors ${
                    isBookinfoLocked
                      ? 'border-[#dce2e8] bg-[#f7f8f9] text-[#6e7887] dark:border-[#2a3441] dark:bg-[#19202a] cursor-not-allowed'
                      : provider.enabled
                        ? 'border-[#1e5641]/30 bg-[#edf5f1] text-[#1e5641] dark:bg-[#142c22] dark:text-[#6fd1a6]'
                        : 'border-[#e3e6ea] dark:border-[#2a3441] text-[#4e5968] dark:text-[#a7b1bf]'
                  }`}
                >
                  {isBookinfoLocked
                    ? 'Aguardando acesso'
                    : provider.enabled
                      ? 'Ativo'
                      : 'Desativado'}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
