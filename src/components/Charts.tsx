import { DistributionItem } from '../lib/analytics';
import { formatNumberBR, formatPercentBR } from '../lib/analytics';

interface HorizontalBarListProps {
  items: DistributionItem[];
  color?: string;
  maxItems?: number;
  emptyLabel?: string;
  onItemClick?: (item: DistributionItem) => void;
  showPercentage?: boolean;
}

export function HorizontalBarList({
  items,
  color = '#1e5641',
  maxItems = 8,
  emptyLabel = 'Sem dados suficientes.',
  onItemClick,
  showPercentage = true,
}: HorizontalBarListProps) {
  const visible = items.slice(0, maxItems);
  const maxCount = Math.max(1, ...visible.map((i) => i.count));

  if (!visible.length) {
    return <p className="text-[13px] text-[#6e7887] dark:text-[#7f8b9b] py-3">{emptyLabel}</p>;
  }

  return (
    <ul className="space-y-2.5">
      {visible.map((item) => {
        const widthPct = Math.max(2, (item.count / maxCount) * 100);
        const content = (
          <>
            <div className="flex items-baseline justify-between gap-3 mb-1">
              <span className="text-[13px] text-[#121820] dark:text-[#e8edf3] truncate font-medium">
                {item.label}
              </span>
              <span className="text-[12px] font-mono-num text-[#4e5968] dark:text-[#a7b1bf] whitespace-nowrap shrink-0">
                {formatNumberBR(item.count)}
                {showPercentage && (
                  <span className="text-[#6e7887] dark:text-[#7f8b9b] ml-1.5">
                    {formatPercentBR(item.percentage)}
                  </span>
                )}
              </span>
            </div>
            <div className="h-[6px] w-full bg-[#eef0f3] dark:bg-[#222b36] rounded-[2px] overflow-hidden">
              <div
                className="h-full rounded-[2px] transition-all duration-300"
                style={{ width: `${widthPct}%`, backgroundColor: color }}
              />
            </div>
          </>
        );

        return (
          <li key={item.key}>
            {onItemClick ? (
              <button
                type="button"
                onClick={() => onItemClick(item)}
                className="w-full text-left group rounded-[4px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5641]/40"
              >
                {content}
              </button>
            ) : (
              content
            )}
          </li>
        );
      })}
    </ul>
  );
}

interface VerticalColumnChartProps {
  data: Array<{ label: string; count: number; key?: string }>;
  color?: string;
  height?: number;
  emptyLabel?: string;
}

export function VerticalColumnChart({
  data,
  color = '#2e5a88',
  height = 148,
  emptyLabel = 'Sem registros no período.',
}: VerticalColumnChartProps) {
  if (!data.length) {
    return <p className="text-[13px] text-[#6e7887] dark:text-[#7f8b9b] py-6">{emptyLabel}</p>;
  }

  const maxCount = Math.max(1, ...data.map((d) => d.count));

  return (
    <div className="w-full max-w-full min-w-0 overflow-x-auto pb-1">
      <div
        className="flex items-end gap-1.5 sm:gap-2.5 pt-5"
        style={{ height: `${height}px`, minWidth: `${Math.min(data.length * 36, 520)}px` }}
        role="img"
        aria-label="Gráfico de distribuição em colunas"
      >
        {data.map((entry, idx) => {
          const pct = (entry.count / maxCount) * 100;
          return (
            <div
              key={entry.key ?? `${entry.label}-${idx}`}
              className="flex-1 min-w-[28px] flex flex-col items-center justify-end h-full group"
              title={`${entry.label}: ${entry.count}`}
            >
              <span className="text-[11px] font-mono-num text-[#4e5968] dark:text-[#a7b1bf] mb-1">
                {entry.count}
              </span>
              <div className="w-full max-w-[44px] flex-1 flex items-end">
                <div
                  className="w-full rounded-t-[2px] transition-opacity duration-150 group-hover:opacity-80"
                  style={{
                    height: `${Math.max(4, pct)}%`,
                    backgroundColor: color,
                  }}
                />
              </div>
              <span className="text-[10.5px] font-mono-num text-[#6e7887] dark:text-[#7f8b9b] mt-1.5 whitespace-nowrap">
                {entry.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface MiniDonutProps {
  value: number;
  max: number;
  label: string;
  sublabel?: string;
  color?: string;
  size?: number;
}

export function MiniDonut({
  value,
  max,
  label,
  sublabel,
  color = '#1e5641',
  size = 92,
}: MiniDonutProps) {
  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const offset = circumference * (1 - ratio);
  const pct = Math.round(ratio * 1000) / 10;

  return (
    <div className="flex items-center gap-4">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            className="text-[#eef0f3] dark:text-[#222b36]"
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="butt"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-[15px] font-mono-num font-semibold text-[#121820] dark:text-[#e8edf3]">
            {formatPercentBR(pct)}
          </span>
        </div>
      </div>
      <div className="min-w-0">
        <div className="text-[13px] font-semibold text-[#121820] dark:text-[#e8edf3]">{label}</div>
        {sublabel && (
          <div className="text-[12px] text-[#6e7887] dark:text-[#7f8b9b] mt-0.5 tabular-nums">
            {sublabel}
          </div>
        )}
      </div>
    </div>
  );
}
