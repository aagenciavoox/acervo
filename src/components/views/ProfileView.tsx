import { ArrowRight } from 'lucide-react';
import { Book, LibrarySettings, ViewId } from '../../types/library';
import { OWNER_AVATAR_URL } from '../../data/seed';
import { CollectionAnalytics, formatNumberBR } from '../../lib/analytics';

interface ProfileViewProps {
  settings: LibrarySettings;
  analytics: CollectionAnalytics;
  books: Book[];
  onUpdateSettings: (partial: Partial<LibrarySettings>) => void;
  onNavigate: (view: ViewId) => void;
}

export function ProfileView({
  settings,
  analytics,
  books,
  onUpdateSettings,
  onNavigate,
}: ProfileViewProps) {
  const currentYear = String(new Date().getFullYear());
  const finishedThisYear = books.filter(
    (b) => b.status === 'lido' && b.finishedAt?.startsWith(currentYear)
  ).length;
  const ratedBooks = books.filter((b) => typeof b.rating === 'number' && b.rating > 0);
  const averageRating =
    ratedBooks.length > 0
      ? (
          ratedBooks.reduce((sum, b) => sum + (b.rating ?? 0), 0) / ratedBooks.length
        ).toFixed(1)
      : '—';

  const goalPct =
    settings.yearlyReadingGoal > 0
      ? Math.min(100, Math.round((finishedThisYear / settings.yearlyReadingGoal) * 100))
      : 0;

  return (
    <div className="space-y-8 pb-12 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#e3e6ea] dark:border-[#26303d]">
        <div>
          <h2 className="font-display text-[28px] font-semibold tracking-[-0.02em] text-[#121820] dark:text-[#e8edf3]">
            Perfil
          </h2>
          <p className="text-[13.5px] text-[#4e5968] dark:text-[#a7b1bf] mt-0.5">
            Identidade da biblioteca pessoal, meta anual e resumo da jornada de leitura.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('configuracoes')}
          className="inline-flex items-center gap-1 text-[13px] font-medium text-[#1e5641] dark:text-[#6fd1a6] hover:underline whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          Configurações do sistema
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Identity card */}
      <section className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-6 space-y-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full overflow-hidden shrink-0 border border-[#e3e6ea] dark:border-[#26303d] bg-[#eaf2ee]">
            <img
              src={OWNER_AVATAR_URL}
              alt={settings.ownerName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-[20px] font-semibold text-[#121820] dark:text-[#e8edf3] truncate">
              {settings.ownerName || 'Leitor(a)'}
            </h3>
            <p className="text-[13px] text-[#6e7887] dark:text-[#8b98a8] truncate">
              {settings.ownerHandle || 'Biblioteca pessoal'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
          <div>
            <label
              htmlFor="profile-owner-name"
              className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1"
            >
              Nome exibido
            </label>
            <input
              id="profile-owner-name"
              type="text"
              value={settings.ownerName}
              onChange={(e) => onUpdateSettings({ ownerName: e.target.value })}
              className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus:ring-2 focus:ring-[#1e5641]/30"
            />
          </div>

          <div>
            <label
              htmlFor="profile-owner-handle"
              className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1"
            >
              Identificador ou e-mail
            </label>
            <input
              id="profile-owner-handle"
              type="text"
              value={settings.ownerHandle}
              onChange={(e) => onUpdateSettings({ ownerHandle: e.target.value })}
              className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus:ring-2 focus:ring-[#1e5641]/30"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="profile-owner-bio"
              className="block text-[12px] text-[#4e5968] dark:text-[#a7b1bf] mb-1"
            >
              Nota sobre seu acervo
            </label>
            <textarea
              id="profile-owner-bio"
              rows={2}
              value={settings.ownerBio ?? ''}
              onChange={(e) => onUpdateSettings({ ownerBio: e.target.value })}
              placeholder="Ex.: Curadoria de literatura brasileira contemporânea, ensaios e ficção especulativa."
              className="w-full px-3 py-2 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[#121820] dark:text-[#e8edf3] focus:outline-none focus:ring-2 focus:ring-[#1e5641]/30 resize-none"
            />
          </div>
        </div>
      </section>

      {/* Reading summary strip */}
      <section aria-label="Resumo do perfil">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-[#e3e6ea] dark:bg-[#26303d] border border-[#e3e6ea] dark:border-[#26303d] rounded-[6px] overflow-hidden">
          {[
            { label: 'Exemplares no acervo', value: formatNumberBR(analytics.overview.totalPhysicalCopies) },
            { label: 'Livros lidos', value: formatNumberBR(analytics.overview.readCopiesCount) },
            { label: 'Páginas lidas', value: formatNumberBR(analytics.overview.readPages) },
            { label: 'Avaliação média', value: averageRating.replace('.', ',') },
          ].map((stat) => (
            <div key={stat.label} className="p-4 bg-white dark:bg-[#151b23]">
              <div className="text-[12px] text-[#6e7887] dark:text-[#8b98a8]">{stat.label}</div>
              <div className="font-mono-num text-[22px] font-semibold text-[#121820] dark:text-[#e8edf3] mt-1">
                {stat.value}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Annual reading goal */}
      <section className="border border-[#e3e6ea] dark:border-[#26303d] bg-white dark:bg-[#151b23] rounded-[6px] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h3 className="text-[15px] font-semibold text-[#121820] dark:text-[#e8edf3]">
              Meta anual de leitura ({currentYear})
            </h3>
            <p className="text-[12.5px] text-[#6e7887] dark:text-[#8b98a8] mt-0.5 tabular-nums">
              {finishedThisYear} de {settings.yearlyReadingGoal} livros concluídos ({goalPct}%)
            </p>
          </div>

          <div className="w-full sm:w-40">
            <label
              htmlFor="profile-yearly-goal"
              className="block text-[11.5px] text-[#6e7887] dark:text-[#8b98a8] mb-1"
            >
              Livros por ano
            </label>
            <input
              id="profile-yearly-goal"
              type="number"
              min={1}
              max={500}
              value={settings.yearlyReadingGoal}
              onChange={(e) =>
                onUpdateSettings({
                  yearlyReadingGoal: Math.max(1, parseInt(e.target.value, 10) || 12),
                })
              }
              className="w-full h-9 px-3 rounded-[5px] border border-[#e3e6ea] dark:border-[#2a3441] bg-white dark:bg-[#0e1217] text-[#121820] dark:text-[#e8edf3] font-mono-num"
            />
          </div>
        </div>

        <div className="h-2.5 w-full rounded-[3px] bg-[#eef0f3] dark:bg-[#222b36] overflow-hidden">
          <div
            className="h-full bg-[#1e5641] dark:bg-[#3b9c76] transition-all duration-200"
            style={{ width: `${goalPct}%` }}
          />
        </div>
      </section>
    </div>
  );
}
