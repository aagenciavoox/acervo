import { CollectionAnalytics, formatNumberBR, formatPercentBR } from '../../lib/analytics';
import { HorizontalBarList, MiniDonut, VerticalColumnChart } from '../Charts';

interface StatsViewProps {
  analytics: CollectionAnalytics;
}

export function StatsView({ analytics }: StatsViewProps) {
  const { diversity, literaryProfile, acquisitions, overview } = analytics;

  if (overview.totalPhysicalCopies === 0) {
    return (
      <div className="space-y-6 pb-12">
        <div>
          <h2 className="font-display text-[28px] font-semibold tracking-[-0.02em] text-[#121820] dark:text-[#e8edf3]">
            Estatísticas
          </h2>
          <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf] mt-0.5 tabular-nums">
            Indicadores calculados automaticamente a partir dos livros cadastrados.
          </p>
        </div>
        <section
          aria-label="Sem dados para estatísticas"
          className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-8 text-center space-y-2"
        >
          <h3 className="font-display text-[20px] font-semibold text-[#121820] dark:text-[#e8edf3]">
            Ainda não há exemplares suficientes
          </h3>
          <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf] max-w-md mx-auto">
            Assim que você cadastrar livros pelo leitor USB, em massa ou manualmente, os gráficos de diversidade, perfil literário e aquisições serão preenchidos automaticamente.
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-10 pb-12">
      <div>
        <h2 className="font-display text-[28px] font-semibold tracking-[-0.02em] text-[#121820] dark:text-[#e8edf3]">
          Estatísticas
        </h2>
        <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf] mt-0.5 tabular-nums">
          Análise aprofundada de diversidade, perfil literário e ritmo de aquisições sobre{' '}
          {formatNumberBR(overview.totalPhysicalCopies)} exemplares.
        </p>
      </div>

      {/* Diversidade */}
      <section className="space-y-4">
        <h3 className="font-display text-[20px] font-semibold text-[#121820] dark:text-[#e8edf3]">
          Diversidade do acervo
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5 space-y-5">
            <MiniDonut
              value={diversity.ownedVsReadAuthors.readCount}
              max={diversity.ownedVsReadAuthors.ownedCount}
              label="Autores possuídos vs. lidos"
              sublabel={`${diversity.ownedVsReadAuthors.readCount} lidos · ${diversity.ownedVsReadAuthors.unreadOnlyCount} ainda não lidos`}
            />
            <div className="pt-4 border-t border-[#eef0f3] dark:border-[#222b36] flex justify-between text-[13px]">
              <span className="text-[#4e5968] dark:text-[#a7b1bf]">Dados ainda desconhecidos</span>
              <span className="font-mono-num font-semibold text-[#b47b1e] dark:text-[#e0a749]">
                {formatPercentBR(diversity.unknownInfoPct)}
              </span>
            </div>
          </div>

          <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5">
            <div className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3] mb-3">
              Gênero dos autores
            </div>
            <HorizontalBarList items={diversity.gender} color="#1e5641" />
          </div>

          <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5">
            <div className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3] mb-3">
              Identidade étnico-racial
            </div>
            <HorizontalBarList items={diversity.ethnicIdentity} color="#5e4b8b" />
          </div>

          <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5">
            <div className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3] mb-3">
              Nacionalidades
            </div>
            <HorizontalBarList items={diversity.nationalities} color="#2e5a88" maxItems={10} />
          </div>

          <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5">
            <div className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3] mb-3">
              Continentes
            </div>
            <HorizontalBarList items={diversity.continents} color="#b47b1e" />
          </div>

          <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5">
            <div className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3] mb-3">
              Idiomas originais
            </div>
            <HorizontalBarList items={diversity.originalLanguages} color="#8b2635" />
          </div>
        </div>
      </section>

      {/* Perfil literário */}
      <section className="space-y-4">
        <h3 className="font-display text-[20px] font-semibold text-[#121820] dark:text-[#e8edf3]">
          Perfil literário
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5">
            <div className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3] mb-3">
              Gêneros
            </div>
            <HorizontalBarList items={literaryProfile.genres} color="#1e5641" maxItems={10} />
          </div>
          <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5">
            <div className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3] mb-3">
              Subgêneros
            </div>
            <HorizontalBarList items={literaryProfile.subgenres} color="#2e5a88" maxItems={10} />
          </div>
          <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5">
            <div className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3] mb-3">
              Editoras mais presentes
            </div>
            <HorizontalBarList items={literaryProfile.publishers} color="#5e4b8b" maxItems={10} />
          </div>
          <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5">
            <div className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3] mb-3">
              Temáticas predominantes
            </div>
            <HorizontalBarList items={literaryProfile.themes} color="#b47b1e" maxItems={10} />
          </div>
          <div className="md:col-span-2 border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5">
            <div className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3] mb-2">
              Distribuição por década de publicação
            </div>
            <VerticalColumnChart
              data={literaryProfile.decades.map((d) => ({
                key: d.key,
                label: d.label,
                count: d.count,
              }))}
              color="#2e5a88"
              height={180}
            />
          </div>
        </div>
      </section>

      {/* Aquisições por mês e ano */}
      <section className="space-y-4">
        <h3 className="font-display text-[20px] font-semibold text-[#121820] dark:text-[#e8edf3]">
          Aquisições por mês e ano
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5">
            <div className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3] mb-3">
              Por ano
            </div>
            <VerticalColumnChart
              data={acquisitions.byYear.map((y) => ({
                key: y.year,
                label: y.year,
                count: y.count,
              }))}
              color="#1e5641"
              height={160}
            />
          </div>
          <div className="lg:col-span-2 border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-5">
            <div className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3] mb-3">
              Últimos 12 meses
            </div>
            <VerticalColumnChart
              data={acquisitions.byMonth.map((m) => ({
                key: m.monthKey,
                label: m.label,
                count: m.count,
              }))}
              color="#1e5641"
              height={160}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
