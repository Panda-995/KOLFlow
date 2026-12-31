import PageFeedback from '../components/common/PageFeedback';
import { useState, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EmptyChart, PlatformChart, TrendChart } from '../components/charts/AnalyticsCharts';
import { buildTrend, platformBreakdown } from '../lib/analytics';
import './analytics.css';
import { useStore } from '../store/useStore';
import { usePageLoad } from '../hooks/usePageLoad';
import { TrendingUp, TrendingDown, Package, CheckCircle, Megaphone, CalendarRange, X } from 'lucide-react';
import Select from '../components/common/Select';
import { isDateInReportPeriod, parseReportPeriod } from '../lib/reportPeriod';
import { sumMoney } from '../lib/money';

const getSettledDate = (payment: { settledDate?: string; date?: string }) => payment.settledDate || payment.date || '';

export default function Analytics() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [year, setYear] = useState(new Date().getFullYear().toString());
  const [month, setMonth] = useState('all');
  const [brandFilter, setBrandFilter] = useState('all');
  const { orders, payments, assets, paidPromotions, fetchOrders, fetchPayments, fetchAssets, fetchPaidPromotions } = useStore();
  const { state: loadState, retry: retryLoad } = usePageLoad(useCallback(
    () => Promise.all([fetchOrders(), fetchPayments(), fetchAssets(), fetchPaidPromotions()]),
    [fetchOrders, fetchPayments, fetchAssets, fetchPaidPromotions],
  ));
  const reportPeriod = useMemo(() => parseReportPeriod(searchParams), [searchParams]);

  const clearReportPeriod = () => {
    if (!reportPeriod) return;
    const next = new URLSearchParams(searchParams);
    next.delete('period');
    next.delete('start');
    next.delete('end');
    setSearchParams(next, { replace: true });
  };

  const handleYearChange = (value: string) => {
    clearReportPeriod();
    setYear(value);
  };

  const handleMonthChange = (value: string) => {
    clearReportPeriod();
    setMonth(value);
  };

  const orderById = useMemo(() => new Map(orders.map(order => [order.id, order])), [orders]);

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    orders.forEach(o => o.acceptDate && years.add(o.acceptDate.substring(0, 4)));
    payments.forEach(p => getSettledDate(p) && years.add(getSettledDate(p).substring(0, 4)));
    assets.forEach(a => a.soldDate && years.add(a.soldDate.substring(0, 4)));
    paidPromotions.forEach(p => p.createdAt && years.add(p.createdAt.substring(0, 4)));
    years.add(new Date().getFullYear().toString());
    return Array.from(years).sort().reverse();
  }, [orders, payments, assets, paidPromotions]);

  const brandNames = useMemo(() => {
    const names = new Set<string>();
    orders.forEach(o => o.brandName && names.add(o.brandName));
    assets.forEach(a => a.brandName && names.add(a.brandName));
    // 独立创建的账单（无关联商单）也要能按品牌筛选
    payments.forEach(p => p.brand && names.add(p.brand));
    return Array.from(names).sort();
  }, [orders, assets, payments]);

  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      const matchDate = reportPeriod
        ? isDateInReportPeriod(order.acceptDate, reportPeriod)
        : order.acceptDate?.startsWith(year)
          && (month === 'all' || order.acceptDate?.substring(5, 7) === month);
      const matchBrand = brandFilter === 'all' || order.brandName === brandFilter;
      return matchDate && matchBrand;
    });
  }, [orders, year, month, brandFilter, reportPeriod]);

  const filteredPayments = useMemo(() => {
    return payments.filter(payment => {
      const settledDate = getSettledDate(payment);
      const matchDate = reportPeriod
        ? isDateInReportPeriod(settledDate, reportPeriod)
        : settledDate.startsWith(year)
          && (month === 'all' || settledDate.substring(5, 7) === month);
      const matchBrand = brandFilter === 'all' || payment.brand === brandFilter;
      return matchDate && matchBrand && payment.type === 'settled';
    });
  }, [payments, year, month, brandFilter, reportPeriod]);

  const filteredAssets = useMemo(() => assets.filter(asset => {
    if (asset.saleStatus !== 'sold' || !asset.soldDate) return false;
    const matchDate = reportPeriod
      ? isDateInReportPeriod(asset.soldDate, reportPeriod)
      : asset.soldDate.startsWith(year)
        && (month === 'all' || asset.soldDate.substring(5, 7) === month);
    const matchBrand = brandFilter === 'all' || asset.brandName === brandFilter;
    return matchDate && matchBrand;
  }), [assets, year, month, brandFilter, reportPeriod]);

  const filteredPaidPromotions = useMemo(() => {
    return paidPromotions.filter(record => {
      const order = orderById.get(record.orderId);
      const recordDate = order?.acceptDate || record.createdAt?.substring(0, 10) || '';
      const matchDate = reportPeriod
        ? isDateInReportPeriod(recordDate, reportPeriod)
        : recordDate.startsWith(year)
          && (month === 'all' || recordDate.substring(5, 7) === month);
      const matchBrand = brandFilter === 'all' || order?.brandName === brandFilter;
      return matchDate && matchBrand;
    });
  }, [paidPromotions, orderById, year, month, brandFilter, reportPeriod]);

  const overviewStats = useMemo(() => {
    const paymentIncome = sumMoney(filteredPayments, p => p.amount);
    const assetIncome = sumMoney(filteredAssets, asset => asset.soldAmount);
    const totalIncome = paymentIncome + assetIncome;
    const paidPromotionTotal = sumMoney(filteredPaidPromotions, record => record.amount);
    const totalOrders = filteredOrders.length;
    const completedOrders = filteredOrders.filter(o => o.status === 'completed').length;
    const inProgressOrders = filteredOrders.filter(o => o.status === 'in_progress').length;
    const cancelledOrders = filteredOrders.filter(o => o.status === 'cancelled').length;
    // 平均客单价按"当期商单实际金额之和 / 当期商单数"计算，
    // 与商单数量同口径；到账金额跨月回款会失真，不再作为分母来源
    const orderAmountSum = sumMoney(filteredOrders, order => order.actualAmount);
    const avgOrderValue = totalOrders > 0 ? orderAmountSum / totalOrders : 0;
    const completionRate = totalOrders > 0 ? (completedOrders / totalOrders * 100).toFixed(1) : '0';

    let incomeGrowth: string | null = null;
    if (!reportPeriod) {
      const isFullYear = month === 'all';
      const currentMonthNum = isFullYear ? 12 : parseInt(month);
      const prevMonthNum = currentMonthNum === 1 ? 12 : currentMonthNum - 1;
      // 全年视图与上一年全年比较；1 月与上一年 12 月比较
      const prevYearValue = isFullYear || currentMonthNum === 1 ? (parseInt(year) - 1).toString() : year;
      const inPrevPeriod = (date: string) => (
        date.startsWith(prevYearValue)
        && (isFullYear || date.substring(5, 7) === prevMonthNum.toString().padStart(2, '0'))
      );
      const matchesBrand = (brand: string | null | undefined) => brandFilter === 'all' || brand === brandFilter;

      const prevPayments = payments.filter(p => {
        const settledDate = getSettledDate(p);
        if (p.type !== 'settled' || !settledDate) return false;
        return inPrevPeriod(settledDate) && matchesBrand(p.brand);
      });
      const prevPaymentIncome = sumMoney(prevPayments, payment => payment.amount);
      const prevAssetIncome = sumMoney(
        assets.filter(asset => {
          if (asset.saleStatus !== 'sold' || !asset.soldDate) return false;
          return inPrevPeriod(asset.soldDate) && matchesBrand(asset.brandName);
        }),
        asset => asset.soldAmount,
      );
      const prevIncome = prevPaymentIncome + prevAssetIncome;
      incomeGrowth = prevIncome > 0 ? ((totalIncome - prevIncome) / prevIncome * 100).toFixed(1) : null;
    }

    return { totalIncome, paidPromotionTotal, totalOrders, completedOrders, inProgressOrders, cancelledOrders, avgOrderValue, completionRate, incomeGrowth };
  }, [filteredOrders, filteredPayments, filteredAssets, filteredPaidPromotions, payments, assets, year, month, brandFilter, reportPeriod]);

  const platformData = useMemo(() => platformBreakdown(filteredOrders), [filteredOrders]);

  const statusData = [
    { name: '已完成', value: overviewStats.completedOrders, color: '#28a889' },
    { name: '进行中', value: overviewStats.inProgressOrders, color: '#5869d6' },
    { name: '已取消', value: overviewStats.cancelledOrders, color: '#a3acbd' },
  ];

  const trend = useMemo(() => buildTrend(year, month, reportPeriod, [
    ...filteredPayments.map(p => ({ date: getSettledDate(p), amount: p.amount })),
    ...filteredAssets.map(a => ({ date: a.soldDate!, amount: a.soldAmount })),
  ], filteredOrders, filteredPaidPromotions.map(p => ({
    date: orderById.get(p.orderId)?.acceptDate || p.createdAt?.slice(0, 10) || '', amount: p.amount,
  }))), [year, month, reportPeriod, filteredPayments, filteredAssets, filteredOrders, filteredPaidPromotions, orderById]);

  const brandRanking = useMemo(() => {
    const brandIncomeCents: Record<string, number> = Object.create(null);
    const addIncome = (brand: string | null | undefined, amount: number) => {
      if (!brand) return;
      brandIncomeCents[brand] = (brandIncomeCents[brand] || 0) + Math.round(amount * 100);
    };
    filteredPayments.forEach(payment => addIncome(payment.brand, payment.amount));
    filteredAssets.forEach(asset => {
      if (asset.soldAmount <= 0) return;
      addIncome(asset.brandName, asset.soldAmount);
    });
    return Object.entries(brandIncomeCents)
      .map(([name, cents]) => ({ name, income: cents / 100 }))
      .sort((a, b) => b.income - a.income)
      .slice(0, 5);
  }, [filteredPayments, filteredAssets]);

  if (loadState !== 'ready') {
    return <PageFeedback title="数据统计" state={loadState} loading="正在加载统计…" error="统计数据加载失败，请检查连接后重试。" onRetry={retryLoad} />;
  }

  const { totalIncome, totalOrders, incomeGrowth } = overviewStats;
  const filterKey = JSON.stringify([year, month, reportPeriod, brandFilter]);
  const GrowthIcon = Number(incomeGrowth) >= 0 ? TrendingUp : TrendingDown;
  return (
    <div key="content" className="analytics animate-in">
      <div className="report-toolbar">
        <h1 className="text-xl md:text-2xl font-semibold tracking-tight text-panda-black">数据统计</h1>
        <div className="report-filters">
          {!reportPeriod && <>
            <Select
              value={year}
              onChange={handleYearChange}
              className="min-w-0"
              aria-label="统计年份"
              options={availableYears.map(y => ({ value: y, label: `${y}年` }))}
            />
            <Select
              value={month}
              onChange={handleMonthChange}
              className="min-w-0"
              aria-label="统计月份"
              options={[{ value: 'all', label: '全年' }, ...Array.from({ length: 12 }, (_, i) => ({ value: (i + 1).toString().padStart(2, '0'), label: `${i + 1}月` }))]}
            />
          </>}
          <Select
            value={brandFilter}
            onChange={setBrandFilter}
            className="min-w-0"
            aria-label="统计品牌"
            options={[{ value: 'all', label: '全部品牌' }, ...brandNames.map(name => ({ value: name, label: name }))]}
          />
        </div>
      </div>

      {reportPeriod && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-info/20 bg-info/10 px-4 py-3">
          <div className="flex items-center gap-3 text-sm text-panda-black">
            <CalendarRange size={18} className="text-info flex-shrink-0" />
            <div>
              <span className="font-bold">{reportPeriod.type === 'weekly' ? '周报周期' : '月报周期'}</span>
              <span className="ml-2 text-gray-600">{reportPeriod.start} 至 {reportPeriod.end}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={clearReportPeriod}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3 text-sm font-medium text-panda-black rounded-lg border border-panda-black/30 bg-bg-primary hover:bg-bg-tertiary transition-colors"
          >
            <X size={15} />
            退出周期筛选
          </button>
        </div>
      )}

      <div className="report-summary">
        <section className="report-income">
          <svg className="income-waves" aria-hidden="true" viewBox="0 0 300 140" preserveAspectRatio="none">
            {Array.from({ length: 24 }, (_, i) => (
              <path key={i} d={`M0 156 C145 ${145 - i * 4} 210 ${-90 + i * 9} 310 ${32 + i * 5}`} />
            ))}
          </svg>
          <h2>总收入</h2>
          <strong key={filterKey}>¥{totalIncome.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
          {incomeGrowth === null ? <span>{reportPeriod ? '所选周期内' : month === 'all' ? '上年无收入' : '上月无收入'}</span> :
            <span><GrowthIcon size={15} />{incomeGrowth}% {month === 'all' ? '较上年' : '较上月'}</span>}
        </section>
        <dl className="card-pixel report-kpis">
          <div>
            <dt><Package size={16} />商单总数</dt>
            <dd key={filterKey}>{totalOrders}</dd>
            <dd>{overviewStats.completedOrders} 已完成</dd>
          </div>
          <div>
            <dt><TrendingUp size={16} />平均客单价</dt>
            <dd key={filterKey}>¥{Math.round(overviewStats.avgOrderValue).toLocaleString()}</dd>
            <dd>按商单金额计算</dd>
          </div>
          <div>
            <dt><Megaphone size={16} />付费推广</dt>
            <dd key={filterKey}>¥{overviewStats.paidPromotionTotal.toLocaleString()}</dd>
            <dd>推广费用总计</dd>
          </div>
          <div>
            <dt><CheckCircle size={16} />完成率</dt>
            <dd key={filterKey}>{overviewStats.completionRate}%</dd>
            <dd>进行中 {overviewStats.inProgressOrders} 单</dd>
          </div>
        </dl>
      </div>
      <div className="report-grid">
        <TrendChart data={trend} title={reportPeriod ? '周期概览' : month === 'all' ? '月度趋势' : '每日趋势'} />
        <PlatformChart key={filterKey} data={platformData} />

        <section className="card-pixel report-panel ranking">
          <div className="report-heading">
            <h2>品牌收入排行</h2>
            {brandFilter === 'all' ? <span>TOP 5</span> :
              <button type="button" onClick={() => setBrandFilter('all')}>全部品牌 <X size={14} /></button>}
          </div>
          {brandRanking.length ? <ol>
            {brandRanking.map(({ name, income }, i) => (
              <li key={name}>
                <button type="button" title={'按品牌筛选 ' + name}
                  onClick={() => setBrandFilter(brandFilter === name ? 'all' : name)} aria-pressed={brandFilter === name}>
                  <span>0{i + 1}</span><span className="truncate">{name}</span>
                  <span className="report-track"><i style={{ transform: `scaleX(${brandRanking[0].income > 0 ? Math.max(0, income / brandRanking[0].income) : 0})` }} /></span>
                  <b>¥{income.toLocaleString()}</b>
                  <span className="sr-only">按品牌筛选</span>
                </button>
              </li>
            ))}
          </ol> : <EmptyChart label="暂无品牌数据" />}
        </section>

        <section className="card-pixel report-panel statuses">
          <div className="report-heading"><h2>订单状态分布</h2><span>共 {totalOrders} 单</span></div>
          {totalOrders ? <>
            <div className="status-strip" key={filterKey} aria-hidden="true">
              {statusData.filter(item => item.value).map(item => (
                <i key={item.name} style={{ background: item.color, flex: item.value }} />
              ))}
            </div>
            {statusData.map(item => <div key={item.name} className="status-detail">
              <i style={{ background: item.color }} />{item.name}<b>{item.value} 单</b>
              <span>{+(item.value / totalOrders * 100).toFixed(1)}%</span>
            </div>)}
          </> : <EmptyChart label="暂无订单数据" />}
        </section>
      </div>
    </div>
  );
}
