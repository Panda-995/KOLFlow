import { formatLocalDate, parseLocalDate } from './dateFilter';
import { fromCents, toCents } from './money';
import type { ReportPeriod } from './reportPeriod';

export type TrendPoint = { name: string; 收入: number; 商单数: number; 推广费: number };

// 输入已经过日期、品牌筛选。按本地日历建桶，周报跨月、跨年时仍按顺序显示。
export function buildTrend(year: string, month: string, period: ReportPeriod | null,
  income: { date: string; amount: number }[], orders: { acceptDate?: string }[],
  promotions: { date: string; amount: number }[],
): TrendPoint[] {
  const start = period?.start ?? year + '-' + (month === 'all' ? '01' : month) + '-01';
  const end = period?.end ?? formatLocalDate(new Date(+year, month === 'all' ? 12 : +month, 0));
  const date = parseLocalDate(start);
  if (!date || !parseLocalDate(end)) return [];
  // 链接允许自由指定日期。超长范围按月或按年汇总，避免按天生成巨量空点。
  const span = (Date.parse(end) - Date.parse(start)) / 86400000;
  const unit = span <= 62 ? 10 : span <= 1096 ? 7 : 4;
  const buckets = new Map<string, TrendPoint>();
  const key = (value: string) => value.slice(0, unit);
  while (formatLocalDate(date) <= end) {
    const iso = formatLocalDate(date);
    const name = unit === 10 ? iso.slice(5).replace('-', '/')
      : unit === 7 && start.slice(0, 4) === end.slice(0, 4) ? (date.getMonth() + 1) + '月' : key(iso);
    buckets.set(key(iso), { name, 收入: 0, 商单数: 0, 推广费: 0 });
    if (unit === 10) date.setDate(date.getDate() + 1);
    else if (unit === 7) date.setMonth(date.getMonth() + 1, 1);
    else date.setFullYear(date.getFullYear() + 1, 0, 1);
    if (date.getFullYear() > 9999) break;
  }
  for (const entry of income) {
    const point = buckets.get(key(entry.date));
    if (point) point.收入 += toCents(entry.amount);
  }
  for (const order of orders) {
    const point = buckets.get(key(order.acceptDate ?? ''));
    if (point) point.商单数++;
  }
  for (const entry of promotions) {
    const point = buckets.get(key(entry.date));
    if (point) point.推广费 += toCents(entry.amount);
  }
  return Array.from(buckets.values(), p => ({ ...p, 收入: fromCents(p.收入), 推广费: fromCents(p.推广费) }));
}

export function platformBreakdown(orders: { platforms: string[] }[]) {
  const counts = new Map<string, number>();
  for (const order of orders) {
    for (const name of new Set(order.platforms)) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  const items = Array.from(counts, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  if (items.length <= 6) return items;
  return [...items.slice(0, 5), { name: '其余平台', value: items.slice(5).reduce((sum, p) => sum + p.value, 0) }];
}
