import { useMemo, useRef, type ReactNode } from 'react';
import { ChevronDown, ListFilter, RotateCcw, Search, X } from 'lucide-react';
import { ALL_MONTHS, ALL_YEARS, monthOptions } from '../../lib/dateFilter';
import type { useProgressiveList } from '../../hooks/useProgressiveList';
import Select from './Select';

interface SearchProps {
  label: string;
  placeholder?: string;
  value: string;
  onChange: (query: string) => void;
}

export function SearchField({ label, placeholder, value, onChange }: SearchProps) {
  const input = useRef<HTMLInputElement>(null);
  const clear = () => {
    onChange('');
    input.current?.focus();
  };
  return (
    <div className="list-search">
      <Search size={16} aria-hidden="true" />
      <input ref={input} className="form-control" type="text" inputMode="search"
        aria-label={label} placeholder={placeholder ?? label} value={value}
        onChange={event => onChange(event.target.value)}
        onKeyDown={event => {
          if (event.key === 'Escape' && value && !event.nativeEvent.isComposing) {
            event.stopPropagation();
            clear();
          }
        }} />
      {value && <button type="button" aria-label="清空搜索" title="清空搜索" onClick={clear}><X size={15} /></button>}
    </div>
  );
}

interface SegmentProps<T extends string> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: readonly { value: T; label: ReactNode }[];
}

export function SegmentedControl<T extends string>({ label, value, options, onChange }: SegmentProps<T>) {
  return (
    <div role="group" aria-label={label} className="segment-group sliding-tabs">
      {options.map(item => (
        <button type="button" className="segment" key={item.value}
          aria-pressed={value === item.value} onClick={() => onChange(item.value)}>
          {item.label}
        </button>
      ))}
    </div>
  );
}

interface ListFiltersProps<T extends string> {
  search: SearchProps;
  brands: string[];
  brand: string;
  onBrand: (brand: string) => void;
  years: string[];
  year: string;
  onYear: (year: string) => void;
  month: string;
  onMonth: (month: string) => void;
  dateField: '接单' | '创建' | '资产创建';
  count: number;
  status?: SegmentProps<T> & { initial: T };
}

export function ListFilters<T extends string>({ search, brands, brand, onBrand, years, year, onYear,
  month, onMonth, dateField, status, count }: ListFiltersProps<T>) {
  const container = useRef<HTMLDivElement>(null);
  const brandOptions = useMemo(() => [{ value: 'all', label: '全部品牌' },
    ...brands.map(name => ({ value: name, label: name }))], [brands]);
  const active = search.value || brand !== 'all' || year !== ALL_YEARS || month !== ALL_MONTHS
    || (status && status.value !== status.initial);
  const reset = () => {
    search.onChange('');
    onBrand('all');
    onYear(ALL_YEARS);
    onMonth(ALL_MONTHS);
    status?.onChange(status.initial);
    container.current?.querySelector('input')?.focus();
  };

  return (
    <div className="list-controls" ref={container}>
      <div className="list-filter-row">
        <SearchField {...search} />
        <div className="list-selects">
          <Select value={brand} onChange={onBrand} aria-label="按品牌筛选" options={brandOptions} />
          <Select value={year} aria-label={'按' + dateField + '年份筛选'}
            onChange={value => {
              onYear(value);
              if (value === 'undated') onMonth(ALL_MONTHS);
            }}
            options={[{ value: ALL_YEARS, label: '全部年份' },
              ...(dateField === '接单' ? [{ value: 'undated', label: '未填日期' }] : []),
              ...years.map(y => ({ value: y, label: y + '年' }))]} />
          <Select value={month} onChange={onMonth} disabled={year === 'undated'}
            aria-label={'按' + dateField + '月份筛选'}
            options={[{ value: ALL_MONTHS, label: '全年' }, ...monthOptions]} />
        </div>
        {status && <SegmentedControl {...status} />}
        {!status && !active && <span className="list-count">{count} 件资产</span>}
      </div>
      {active && <div className="list-filter-summary">
        <span role="status">找到 <b>{count}</b> 条结果</span>
        <button type="button" onClick={reset}><RotateCcw size={13} />清除筛选</button>
      </div>}
    </div>
  );
}

export function ListFooter({ view }: { view: ReturnType<typeof useProgressiveList> }) {
  if (!view.windowed) return null;
  return (
    <div className="list-footer">
      <span role="status">已显示 {view.visibleCount} / {view.total} 条</span>
      {view.hasMore && <button type="button" onClick={view.loadMore} className="btn-secondary">
        加载更多 <ChevronDown size={15} />
      </button>}
    </div>
  );
}

export function EmptyList({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty-list">
      <ListFilter size={26} strokeWidth={1.6} aria-hidden="true" />
      <p>{title}</p>
      {children && <div>{children}</div>}
    </div>
  );
}
