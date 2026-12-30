import React, { useMemo, useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  BarChart3,
  TrendingDown,
  TrendingUp,
  Minus,
  ChevronDown,
  Calendar,
  Filter,
  X,
  ArrowDownRight,
  ArrowUpRight,
} from 'lucide-react';

export type HistoryGranularity = 'week' | 'month' | 'year';

export interface HistoryAnalyticsItem {
  id: string;
  date: string;
  completedAt: number;
  totalPaid: number;
  plannedBudget?: number;
  itemCount: number;
}

export interface PeriodBucket {
  key: string;
  shortLabel: string;
  fullLabel: string;
  year: number;
  sortTime: number;
  totalPaid: number;
  totalBudget: number;
  hasBudget: boolean;
  tripCount: number;
  itemCount: number;
  diffFromPrev: number | null;
  pctFromPrev: number | null;
  recordIds: string[];
}

interface HistorySpendingChartProps {
  items: HistoryAnalyticsItem[];
  selectedPeriodKey: string | null;
  granularity: HistoryGranularity;
  onGranularityChange: (next: HistoryGranularity) => void;
  onSelectPeriod: (bucket: PeriodBucket | null) => void;
}

const MONTH_SHORT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const MONTH_FULL = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

function formatBRL(val: number): string {
  return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatCompactBRL(val: number): string {
  if (val >= 10000) {
    return `R$${(val / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}k`;
  }
  if (val >= 1000) {
    return `R$${(val / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}k`;
  }
  return `R$${Math.round(val)}`;
}

function formatPct(pct: number): string {
  return `${Math.abs(pct).toLocaleString('pt-BR', {
    minimumFractionDigits: Math.abs(pct) < 10 ? 1 : 0,
    maximumFractionDigits: 1,
  })}%`;
}

export function parseRecordDate(dateStr?: string, completedAt?: number): Date {
  if (dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) {
    const [y, m, d] = dateStr.trim().split('-').map(Number);
    const local = new Date(y, m - 1, d, 12, 0, 0);
    if (!isNaN(local.getTime())) return local;
  }
  if (completedAt && !isNaN(completedAt)) {
    return new Date(completedAt);
  }
  return new Date();
}

function getMondayStart(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0);
  const day = d.getDay(); // 0 = Sun, 1 = Mon, ...
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function getPeriodKeyForItem(
  dateStr: string | undefined,
  completedAt: number | undefined,
  granularity: HistoryGranularity
): string {
  const dt = parseRecordDate(dateStr, completedAt);
  const year = dt.getFullYear();
  if (granularity === 'year') {
    return String(year);
  }
  if (granularity === 'month') {
    return `${year}-${pad2(dt.getMonth() + 1)}`;
  }
  const mon = getMondayStart(dt);
  return `W-${mon.getFullYear()}-${pad2(mon.getMonth() + 1)}-${pad2(mon.getDate())}`;
}

function buildBuckets(
  items: HistoryAnalyticsItem[],
  granularity: HistoryGranularity,
  yearFilter: number | 'all'
): PeriodBucket[] {
  const map = new Map<string, Omit<PeriodBucket, 'diffFromPrev' | 'pctFromPrev'>>();

  items.forEach(item => {
    const dt = parseRecordDate(item.date, item.completedAt);
    const itemYear = dt.getFullYear();
    if (granularity !== 'year' && yearFilter !== 'all' && itemYear !== yearFilter) {
      return;
    }

    let key = '';
    let shortLabel = '';
    let fullLabel = '';
    let sortTime = 0;

    if (granularity === 'year') {
      key = String(itemYear);
      shortLabel = String(itemYear);
      fullLabel = `Ano de ${itemYear}`;
      sortTime = new Date(itemYear, 0, 1).getTime();
    } else if (granularity === 'month') {
      const m = dt.getMonth();
      key = `${itemYear}-${pad2(m + 1)}`;
      shortLabel = yearFilter === 'all' ? `${MONTH_SHORT[m]}/${String(itemYear).slice(-2)}` : MONTH_SHORT[m];
      fullLabel = `${MONTH_FULL[m]} de ${itemYear}`;
      sortTime = new Date(itemYear, m, 1).getTime();
    } else {
      const mon = getMondayStart(dt);
      const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6, 12, 0, 0);
      key = `W-${mon.getFullYear()}-${pad2(mon.getMonth() + 1)}-${pad2(mon.getDate())}`;
      shortLabel = `${pad2(mon.getDate())}/${pad2(mon.getMonth() + 1)}`;
      fullLabel = `Sem. ${pad2(mon.getDate())}/${pad2(mon.getMonth() + 1)} – ${pad2(sun.getDate())}/${pad2(sun.getMonth() + 1)}/${sun.getFullYear()}`;
      sortTime = mon.getTime();
    }

    const existing = map.get(key);
    if (existing) {
      existing.totalPaid += item.totalPaid;
      if (item.plannedBudget && item.plannedBudget > 0) {
        existing.totalBudget += item.plannedBudget;
        existing.hasBudget = true;
      }
      existing.tripCount += 1;
      existing.itemCount += item.itemCount;
      existing.recordIds.push(item.id);
    } else {
      map.set(key, {
        key,
        shortLabel,
        fullLabel,
        year: granularity === 'week' ? getMondayStart(dt).getFullYear() : itemYear,
        sortTime,
        totalPaid: item.totalPaid,
        totalBudget: item.plannedBudget && item.plannedBudget > 0 ? item.plannedBudget : 0,
        hasBudget: Boolean(item.plannedBudget && item.plannedBudget > 0),
        tripCount: 1,
        itemCount: item.itemCount,
        recordIds: [item.id],
      });
    }
  });

  // Sort chronologically (oldest -> newest) so period-over-period variation is accurate
  const sorted = Array.from(map.values()).sort((a, b) => a.sortTime - b.sortTime);
  return sorted.map((bucket, idx) => {
    if (idx === 0) {
      return { ...bucket, diffFromPrev: null, pctFromPrev: null };
    }
    const prev = sorted[idx - 1];
    const diff = bucket.totalPaid - prev.totalPaid;
    const pct = prev.totalPaid > 0 ? (diff / prev.totalPaid) * 100 : null;
    return {
      ...bucket,
      diffFromPrev: diff,
      pctFromPrev: pct,
    };
  });
}

const GRANULARITY_OPTIONS: { id: HistoryGranularity; label: string; unitLabel: string }[] = [
  { id: 'week', label: 'Por Semana', unitLabel: 'semana' },
  { id: 'month', label: 'Por Mês', unitLabel: 'mês' },
  { id: 'year', label: 'Por Ano', unitLabel: 'ano' },
];

export const HistorySpendingChart: React.FC<HistorySpendingChartProps> = ({
  items,
  selectedPeriodKey,
  granularity,
  onGranularityChange,
  onSelectPeriod,
}) => {
  const [yearFilter, setYearFilter] = useState<number | 'all'>('all');
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [showAllRows, setShowAllRows] = useState(false);
  const chartScrollRef = useRef<HTMLDivElement>(null);

  const availableYears = useMemo(() => {
    const years = new Set<number>();
    items.forEach(item => {
      years.add(parseRecordDate(item.date, item.completedAt).getFullYear());
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [items]);

  // Reset year filter if selected year no longer exists
  useEffect(() => {
    if (yearFilter !== 'all' && !availableYears.includes(yearFilter)) {
      setYearFilter('all');
    }
  }, [availableYears, yearFilter]);

  const buckets = useMemo(
    () => buildBuckets(items, granularity, yearFilter),
    [items, granularity, yearFilter]
  );

  // Scroll chart to the most recent periods automatically on granularity/year change
  useEffect(() => {
    const el = chartScrollRef.current;
    if (el) {
      el.scrollLeft = el.scrollWidth;
    }
  }, [granularity, yearFilter, buckets.length]);

  if (items.length === 0) return null;

  const activeGranularityMeta =
    GRANULARITY_OPTIONS.find(o => o.id === granularity) || GRANULARITY_OPTIONS[1];

  const maxSpend = buckets.reduce((m, b) => Math.max(m, b.totalPaid), 0);
  const totalInView = buckets.reduce((sum, b) => sum + b.totalPaid, 0);
  const averageSpend = buckets.length > 0 ? totalInView / buckets.length : 0;
  const highestBucket = buckets.reduce<PeriodBucket | null>(
    (best, b) => (!best || b.totalPaid > best.totalPaid ? b : best),
    null
  );
  const lowestBucket = buckets.reduce<PeriodBucket | null>(
    (best, b) => (!best || b.totalPaid < best.totalPaid ? b : best),
    null
  );
  const latestBucket = buckets.length > 0 ? buckets[buckets.length - 1] : null;
  const focusBucket =
    buckets.find(b => b.key === hoveredKey) ||
    buckets.find(b => b.key === selectedPeriodKey) ||
    latestBucket;

  const rowsDescending = [...buckets].reverse();
  const visibleRows = showAllRows ? rowsDescending : rowsDescending.slice(0, 6);
  const avgLinePercent = maxSpend > 0 ? Math.min(100, (averageSpend / maxSpend) * 100) : 0;

  return (
    <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-4 sm:p-6 shadow-xs space-y-5">
      {/* Top Controls Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-[#16A36A]/15 text-[#16A36A] flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-extrabold text-sm sm:text-base text-gray-900 dark:text-white leading-tight">
              Variação de Gastos
            </h3>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">
              Compare quanto você gastou {activeGranularityMeta.label.toLowerCase()} e toque em uma barra para filtrar
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Year filter dropdown when multiple years exist and granularity is week/month */}
          {granularity !== 'year' && availableYears.length > 1 && (
            <div className="relative">
              <Calendar className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={yearFilter}
                onChange={e => {
                  const v = e.target.value;
                  setYearFilter(v === 'all' ? 'all' : Number(v));
                  onSelectPeriod(null);
                }}
                aria-label="Filtrar por ano"
                className="pl-8 pr-7 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-xs font-bold text-gray-700 dark:text-gray-200 focus:outline-hidden focus:ring-2 focus:ring-[#16A36A]/40 appearance-none cursor-pointer"
              >
                <option value="all">Todos os anos</option>
                {availableYears.map(y => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          )}

          {/* Granularity Segmented Switcher */}
          <div className="inline-flex p-1 rounded-2xl bg-gray-100 dark:bg-gray-800/80 border border-gray-200/60 dark:border-gray-700/60">
            {GRANULARITY_OPTIONS.map(opt => {
              const isActive = granularity === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onGranularityChange(opt.id);
                    onSelectPeriod(null);
                    setHoveredKey(null);
                  }}
                  className={`relative px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition cursor-pointer ${
                    isActive
                      ? 'text-white'
                      : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="history-granularity-pill"
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-[#16A36A] shadow-xs"
                    />
                  )}
                  <span className="relative z-10 whitespace-nowrap">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {/* Latest Period & Variation */}
        <div className="p-3.5 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-[#16A36A]/20">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 block truncate">
            Último ({latestBucket?.shortLabel || '—'})
          </span>
          <span className="text-base sm:text-lg font-black text-gray-900 dark:text-white block mt-0.5 leading-tight">
            {latestBucket ? formatBRL(latestBucket.totalPaid) : 'R$ 0,00'}
          </span>
          {latestBucket && latestBucket.diffFromPrev !== null ? (
            <span
              className={`inline-flex items-center gap-0.5 text-[11px] font-extrabold mt-1 ${
                latestBucket.diffFromPrev < -0.01
                  ? 'text-[#16A36A]'
                  : latestBucket.diffFromPrev > 0.01
                  ? 'text-[#E05252]'
                  : 'text-gray-500'
              }`}
            >
              {latestBucket.diffFromPrev < -0.01 ? (
                <>
                  <TrendingDown className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {latestBucket.pctFromPrev !== null ? `-${formatPct(latestBucket.pctFromPrev)}` : ''}{' '}
                    ({formatBRL(Math.abs(latestBucket.diffFromPrev))} a menos)
                  </span>
                </>
              ) : latestBucket.diffFromPrev > 0.01 ? (
                <>
                  <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {latestBucket.pctFromPrev !== null ? `+${formatPct(latestBucket.pctFromPrev)}` : ''}{' '}
                    (+{formatBRL(latestBucket.diffFromPrev)})
                  </span>
                </>
              ) : (
                <>
                  <Minus className="w-3 h-3 shrink-0" />
                  <span>Igual ao anterior</span>
                </>
              )}
            </span>
          ) : (
            <span className="text-[11px] text-gray-400 block mt-1">
              1º período registrado
            </span>
          )}
        </div>

        {/* Average per Period */}
        <div className="p-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/45 border border-gray-100 dark:border-gray-800">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 block">
            Média / {activeGranularityMeta.unitLabel}
          </span>
          <span className="text-base sm:text-lg font-black text-gray-900 dark:text-white block mt-0.5 leading-tight">
            {formatBRL(averageSpend)}
          </span>
          <span className="text-[11px] text-gray-400 block mt-1">
            em {buckets.length} {buckets.length === 1 ? 'período' : 'períodos'}
          </span>
        </div>

        {/* Highest Spend */}
        <div className="p-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/45 border border-gray-100 dark:border-gray-800">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 block">
            Maior Gasto
          </span>
          <span className="text-base sm:text-lg font-black text-[#E05252] block mt-0.5 leading-tight">
            {highestBucket ? formatBRL(highestBucket.totalPaid) : 'R$ 0,00'}
          </span>
          <span className="text-[11px] text-gray-500 dark:text-gray-400 block mt-1 truncate">
            {highestBucket?.fullLabel || '—'}
          </span>
        </div>

        {/* Lowest Spend */}
        <div className="p-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/45 border border-gray-100 dark:border-gray-800">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 block">
            Menor Gasto
          </span>
          <span className="text-base sm:text-lg font-black text-[#16A36A] block mt-0.5 leading-tight">
            {lowestBucket ? formatBRL(lowestBucket.totalPaid) : 'R$ 0,00'}
          </span>
          <span className="text-[11px] text-gray-500 dark:text-gray-400 block mt-1 truncate">
            {lowestBucket?.fullLabel || '—'}
          </span>
        </div>
      </div>

      {/* Focused Period Highlight Banner (updates on hover or bar tap) */}
      {focusBucket && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-gray-50 dark:bg-black/20 border border-gray-100 dark:border-gray-800 text-xs">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
            <span className="font-extrabold text-gray-900 dark:text-white">
              {focusBucket.fullLabel}:
            </span>
            <span className="font-black text-[#16A36A]">
              {formatBRL(focusBucket.totalPaid)}
            </span>
            <span className="text-gray-500 dark:text-gray-400">
              • {focusBucket.tripCount} {focusBucket.tripCount === 1 ? 'compra' : 'compras'}
            </span>
            {focusBucket.diffFromPrev !== null && (
              <span
                className={`inline-flex items-center gap-0.5 font-bold ${
                  focusBucket.diffFromPrev < -0.01
                    ? 'text-[#16A36A]'
                    : focusBucket.diffFromPrev > 0.01
                    ? 'text-[#E05252]'
                    : 'text-gray-500'
                }`}
              >
                {focusBucket.diffFromPrev < -0.01 ? (
                  <>
                    <ArrowDownRight className="w-3.5 h-3.5" />
                    <span>
                      {formatBRL(Math.abs(focusBucket.diffFromPrev))} a menos
                      {focusBucket.pctFromPrev !== null ? ` (-${formatPct(focusBucket.pctFromPrev)})` : ''}
                    </span>
                  </>
                ) : focusBucket.diffFromPrev > 0.01 ? (
                  <>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    <span>
                      +{formatBRL(focusBucket.diffFromPrev)}
                      {focusBucket.pctFromPrev !== null ? ` (+${formatPct(focusBucket.pctFromPrev)})` : ''}
                    </span>
                  </>
                ) : (
                  <span>= igual ao anterior</span>
                )}
              </span>
            )}
          </div>

          {selectedPeriodKey && (
            <button
              type="button"
              onClick={() => onSelectPeriod(null)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-gray-200/80 dark:bg-gray-800 text-gray-700 dark:text-gray-200 text-[11px] font-bold hover:bg-gray-300 dark:hover:bg-gray-700 transition cursor-pointer shrink-0"
            >
              <X className="w-3 h-3" />
              Limpar filtro
            </button>
          )}
        </div>
      )}

      {/* Interactive Bar Chart */}
      <div className="space-y-2">
        <div
          ref={chartScrollRef}
          className="overflow-x-auto pb-2 -mx-1 px-1"
        >
          <div
            className="relative h-52 sm:h-56 flex items-end gap-2 sm:gap-3 pt-7 pb-1 px-2 border-b border-gray-200 dark:border-gray-700/80"
            style={{
              minWidth: buckets.length > 6 ? `${buckets.length * 64}px` : '100%',
            }}
          >
            {/* Dashed Average Reference Line aligned with the bar track */}
            {buckets.length > 1 && maxSpend > 0 && (
              <div className="absolute inset-x-0 top-[46px] bottom-[26px] pointer-events-none z-0">
                <div
                  className="absolute left-0 right-0 border-t-2 border-dashed border-blue-400/60 dark:border-blue-400/45"
                  style={{ bottom: `${avgLinePercent}%` }}
                >
                  <span className="absolute -top-4 right-1 text-[9px] font-extrabold text-blue-600 dark:text-blue-400 bg-white/95 dark:bg-[#1D2521]/95 px-1.5 py-0.5 rounded-md">
                    Média {formatCompactBRL(averageSpend)}
                  </span>
                </div>
              </div>
            )}

            {buckets.map(bucket => {
              const heightPct = maxSpend > 0 ? Math.max(8, (bucket.totalPaid / maxSpend) * 100) : 8;
              const isSelected = selectedPeriodKey === bucket.key;
              const isHighest = highestBucket?.key === bucket.key && buckets.length > 1;
              const isAboveAvg = buckets.length > 1 && bucket.totalPaid > averageSpend * 1.02;

              return (
                <button
                  key={bucket.key}
                  type="button"
                  onMouseEnter={() => setHoveredKey(bucket.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  onFocus={() => setHoveredKey(bucket.key)}
                  onClick={() => onSelectPeriod(isSelected ? null : bucket)}
                  className="flex-1 min-w-[44px] h-full flex flex-col items-center justify-end gap-1.5 group cursor-pointer focus:outline-hidden relative z-10"
                  title={`${bucket.fullLabel}: ${formatBRL(bucket.totalPaid)}`}
                >
                  {/* Value above bar */}
                  <span
                    className={`text-[10px] font-extrabold leading-none transition-opacity whitespace-nowrap ${
                      isSelected || hoveredKey === bucket.key
                        ? 'text-gray-900 dark:text-white opacity-100 scale-105'
                        : 'text-gray-500 dark:text-gray-400 opacity-85 group-hover:opacity-100'
                    }`}
                  >
                    {formatCompactBRL(bucket.totalPaid)}
                  </span>

                  {/* Animated Bar */}
                  <div className="w-full max-w-[48px] flex-1 flex items-end">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${heightPct}%` }}
                      transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                      className={`w-full rounded-t-xl transition-all ${
                        isSelected
                          ? 'bg-[#16A36A] ring-2 ring-[#16A36A]/45 ring-offset-2 ring-offset-white dark:ring-offset-[#1D2521] shadow-md shadow-[#16A36A]/30'
                          : isHighest
                          ? 'bg-gradient-to-t from-[#E05252] to-rose-400 group-hover:brightness-105'
                          : isAboveAvg
                          ? 'bg-gradient-to-t from-amber-500 to-amber-400 group-hover:brightness-105'
                          : 'bg-gradient-to-t from-[#16A36A] to-emerald-400 group-hover:brightness-105'
                      }`}
                    />
                  </div>

                  {/* Period Label */}
                  <span
                    className={`text-[10px] sm:text-[11px] font-bold leading-none pt-1 whitespace-nowrap ${
                      isSelected
                        ? 'text-[#16A36A] font-black'
                        : 'text-gray-500 dark:text-gray-400 group-hover:text-gray-900 dark:group-hover:text-white'
                    }`}
                  >
                    {bucket.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Simple Color Legend */}
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[10px] font-semibold text-gray-500 dark:text-gray-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#16A36A]" />
            Na média ou abaixo
          </span>
          {buckets.length > 1 && (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" />
                Acima da média
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#E05252]" />
                Maior gasto
              </span>
            </>
          )}
        </div>
      </div>

      {/* Period-by-Period Variation Breakdown List */}
      <div className="pt-3 border-t border-gray-100 dark:border-gray-800 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-gray-700 dark:text-gray-200 flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-[#16A36A]" />
            Resumo {activeGranularityMeta.label.toLowerCase()} e variação
          </span>
          <span className="text-[10px] font-semibold text-gray-400">
            Toque para filtrar compras
          </span>
        </div>

        <div className="space-y-2">
          {visibleRows.map(bucket => {
            const isSelected = selectedPeriodKey === bucket.key;
            const widthPct = maxSpend > 0 ? Math.max(4, (bucket.totalPaid / maxSpend) * 100) : 0;
            const budgetDiff = bucket.hasBudget ? bucket.totalBudget - bucket.totalPaid : null;

            return (
              <button
                key={bucket.key}
                type="button"
                onClick={() => onSelectPeriod(isSelected ? null : bucket)}
                className={`w-full text-left p-3 rounded-2xl border transition cursor-pointer ${
                  isSelected
                    ? 'bg-[#16A36A]/10 border-[#16A36A]/50 shadow-xs'
                    : 'bg-gray-50/70 dark:bg-gray-800/35 border-gray-100 dark:border-gray-800 hover:border-[#16A36A]/35'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-xs sm:text-sm text-gray-900 dark:text-white">
                        {bucket.fullLabel}
                      </span>
                      <span className="text-[10px] font-semibold text-gray-400">
                        {bucket.tripCount} {bucket.tripCount === 1 ? 'compra' : 'compras'} • {bucket.itemCount} {bucket.itemCount === 1 ? 'item' : 'itens'}
                      </span>
                    </div>

                    {budgetDiff !== null && (
                      <span
                        className={`text-[10px] font-bold block mt-0.5 ${
                          budgetDiff >= 0 ? 'text-[#16A36A]' : 'text-[#E05252]'
                        }`}
                      >
                        {budgetDiff > 0
                          ? `Economizou ${formatBRL(budgetDiff)} vs orçamento`
                          : budgetDiff < 0
                          ? `Passou ${formatBRL(Math.abs(budgetDiff))} do orçamento`
                          : 'No orçamento exato'}
                      </span>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-black text-sm text-gray-900 dark:text-white block leading-tight">
                      {formatBRL(bucket.totalPaid)}
                    </span>

                    {bucket.diffFromPrev !== null ? (
                      <span
                        className={`inline-flex items-center gap-0.5 text-[10px] font-extrabold mt-0.5 ${
                          bucket.diffFromPrev < -0.01
                            ? 'text-[#16A36A]'
                            : bucket.diffFromPrev > 0.01
                            ? 'text-[#E05252]'
                            : 'text-gray-400'
                        }`}
                      >
                        {bucket.diffFromPrev < -0.01 ? (
                          <>
                            <ArrowDownRight className="w-3 h-3" />
                            <span>
                              -{formatBRL(Math.abs(bucket.diffFromPrev))}
                              {bucket.pctFromPrev !== null ? ` (-${formatPct(bucket.pctFromPrev)})` : ''}
                            </span>
                          </>
                        ) : bucket.diffFromPrev > 0.01 ? (
                          <>
                            <ArrowUpRight className="w-3 h-3" />
                            <span>
                              +{formatBRL(bucket.diffFromPrev)}
                              {bucket.pctFromPrev !== null ? ` (+${formatPct(bucket.pctFromPrev)})` : ''}
                            </span>
                          </>
                        ) : (
                          <span>= Estável</span>
                        )}
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold text-gray-400 block mt-0.5">
                        1º período
                      </span>
                    )}
                  </div>
                </div>

                {/* Proportional mini bar */}
                <div className="h-1.5 w-full rounded-full bg-gray-200/80 dark:bg-gray-700/60 overflow-hidden mt-2">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isSelected
                        ? 'bg-[#16A36A]'
                        : highestBucket?.key === bucket.key && buckets.length > 1
                        ? 'bg-[#E05252]'
                        : 'bg-[#16A36A]/80'
                    }`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {rowsDescending.length > 6 && (
          <button
            type="button"
            onClick={() => setShowAllRows(prev => !prev)}
            className="w-full py-2 text-xs font-bold text-[#16A36A] hover:underline cursor-pointer"
          >
            {showAllRows
              ? 'Mostrar apenas os últimos 6 períodos'
              : `Ver todos os ${rowsDescending.length} períodos`}
          </button>
        )}
      </div>
    </div>
  );
};
