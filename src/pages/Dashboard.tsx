import { SegmentedControl } from '../components/common/ListControls';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../store/useStore';
import { ArrowUpRight, ChartNoAxesCombined, Package, CheckCircle2, Target, Edit3 } from 'lucide-react';
import { clsx } from 'clsx';
import { Link, useNavigate } from 'react-router-dom';
import { ORDER_STATUS_MAP } from '../constants/orders';
import { CompletionDial, OrderStack } from '../components/MetricArt';
import Horizon from '../components/Horizon';
import { actions } from '../components/navigation';
import Modal from '../components/Modal';
import { useToast } from '../components/Toast';
import { AreaChartComponent } from '../components/charts/MemoizedCharts';
import TodoItem from '../components/todos/TodoItem';
import { authFetch } from '../lib/api';
import { getSessionEpoch, isSessionCurrent } from '../store/cache';
import type { Order, Todo } from '../types';

type DashboardOverview = {
  monthlyIncome: number;
  lastMonthIncome: number;
  completedOrders: number;
  pendingOrders: number;
  completionRate: number;
  completionRateChange: number;
  newOrdersThisMonth: number;
  thisMonthOrderCount: number;
  monthlyStats: Array<{ name: string; monthIndex: number; income: number }>;
  recentOrders: Order[];
  recentTodos: Todo[];
};

export default function Dashboard() {
  const toggleTodo = useStore(state => state.toggleTodo);
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [loadError, setLoadError] = useState(false);
  const request = useRef(0);
  const loadOverview = useCallback(async (feedback?: Promise<void>) => {
    const id = ++request.current;
    const epoch = getSessionEpoch();
    const now = new Date();
    try {
      const response = await authFetch(`/api/dashboard?year=${now.getFullYear()}&month=${now.getMonth() + 1}`);
      if (!response.ok) throw new Error('仪表盘加载失败');
      const data = await response.json() as DashboardOverview;
      if (feedback) await feedback;
      if (id !== request.current || !isSessionCurrent(epoch)) return;
      setOverview(data);
      setLoadError(false);
    } catch {
      if (id === request.current && isSessionCurrent(epoch)) setLoadError(true);
    }
  }, []);
  useEffect(() => { void loadOverview(); }, [loadOverview]);

  const monthlyTargetKey = `monthlyTarget:${localStorage.getItem('userId') ?? ''}`;
  const [monthlyTarget, setMonthlyTarget] = useState(() => {
    const saved = Number(localStorage.getItem(monthlyTargetKey));
    return Number.isFinite(saved) && saved > 0 ? saved : 10000;
  });
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [goalInput, setGoalInput] = useState(monthlyTarget.toString());

  const handleSaveGoal = () => {
    const newGoal = Number(goalInput);
    if (Number.isFinite(newGoal) && newGoal > 0) {
      setMonthlyTarget(newGoal);
      localStorage.setItem(monthlyTargetKey, newGoal.toString());
      setIsGoalModalOpen(false);
      showToast('月度目标已更新');
    } else {
      showToast('请输入有效的目标金额', 'error');
    }
  };

  const monthlyIncome = overview?.monthlyIncome ?? 0;
  const lastMonthIncome = overview?.lastMonthIncome ?? 0;
  const completedOrders = overview?.completedOrders ?? 0;
  const pendingOrders = overview?.pendingOrders ?? 0;
  const completionRate = overview?.completionRate ?? 0;
  const newOrdersThisMonth = overview?.newOrdersThisMonth ?? 0;
  const completionRateChange = overview?.completionRateChange ?? 0;
  const thisMonthOrderCount = overview?.thisMonthOrderCount ?? 0;
  const orders = overview?.recentOrders ?? [];
  const todos = overview?.recentTodos ?? [];
  const [cumulative, setCumulative] = useState(false);
  const data = useMemo(() => {
    const points = overview?.monthlyStats ?? [];
    if (!cumulative) return points;
    let cents = 0;
    return points.map(point => {
      cents += Math.round(point.income * 100);
      return { ...point, income: cents / 100 };
    });
  }, [overview?.monthlyStats, cumulative]);
  const incomeChange = lastMonthIncome === 0
    ? null
    : ((monthlyIncome - lastMonthIncome) / lastMonthIncome) * 100;
  const targetProgress = monthlyIncome >= monthlyTarget ? 100 : Math.max(0, Math.floor((monthlyIncome / monthlyTarget) * 100));
  const handleToggleTodo = async (id: string, markDone: () => Promise<void>) => {
    try {
      await toggleTodo(id);
    } catch {
      return; // The store has already shown the retry message.
    }
    await loadOverview(markDone());
  };


  if (loadError && !overview) {
    return <div role="alert" className="card-pixel p-6">仪表盘加载失败。<button className="ml-3 underline" onClick={() => void loadOverview()}>重试</button></div>;
  }
  if (!overview) {
    return <div role="status" className="card-pixel p-6">正在加载业务概览…</div>;
  }

  return (
    <div className="overview space-y-4 xl:space-y-5 animate-in fade-in">
      <div className="flex max-lg:flex-col lg:items-center justify-between gap-3">
        <div className="flex items-baseline gap-4 flex-wrap">
          <h1 className="font-bold">仪表盘</h1>
          <span className="text-sm text-gray-500">{new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' })}</span>
        </div>
        <div className="quick-actions">
          {actions.slice(1, 4).map(action => (
            <button type="button" key={action.path} onClick={() => navigate(action.path)}>
              <action.icon size={17} />{action.name}
            </button>
          ))}
        </div>
      </div>
      {loadError && <div role="alert" className="text-sm text-danger">概览未能刷新，当前显示上次的数据。
        <button className="underline p-1" onClick={() => void loadOverview()}>重试</button>
      </div>}
      <div className="metrics">
        <button type="button" title="设置月度目标"
          onClick={() => { setGoalInput(monthlyTarget.toString()); setIsGoalModalOpen(true); }}
          className="income text-left relative overflow-hidden rounded-2xl text-white">
          <Horizon />
          <span className="relative flex flex-col items-start">
            <span className="flex items-center gap-2 text-sm font-medium">本月收入 <Edit3 size={13} /></span>
            <strong className="metric-number">
              <span className="text-xl mr-1">¥</span>{monthlyIncome.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </strong>
            <span className="text-xs text-white/85">{incomeChange === null ? '上月无收入' :
              '较上月 ' + (incomeChange > 0 ? '+' : '') + incomeChange.toFixed(1) + '%'}</span>
            <span className="goal-track"><span style={{ transform: 'scaleX(' + targetProgress / 100 + ')' }} /></span>
            <span className="flex items-center flex-wrap gap-2 text-xs">
              <span className="[overflow-wrap:anywhere]">月度目标 ¥{monthlyTarget.toLocaleString('zh-CN')}</span>
              <span className="font-semibold">{targetProgress}%</span>
            </span>
          </span>
          <span className="sr-only">设置月度目标</span>
        </button>
        <Link to="/orders" className="card metric pending-metric">
          <span className="flex items-center gap-2"><Package size={17} />进行中商单</span>
          <div className="metric-body">
            <strong className="metric-number">{pendingOrders}</strong>
            <OrderStack />
          </div>
          <span className="metric-note">本月新增 {newOrdersThisMonth} 单</span>
          <ArrowUpRight className="metric-link" size={18} />
        </Link>
        <Link to="/analytics" className="card metric completion-metric">
          <span className="flex items-center gap-2"><CheckCircle2 size={17} />本月完成率</span>
          <div className="metric-body">
            <strong className="metric-number">{completionRate}%</strong>
            <CompletionDial percent={completionRate} />
          </div>
          <span className="metric-note">本月 {thisMonthOrderCount} 单 · 累计完成 {completedOrders}</span>
          <ArrowUpRight className="metric-link" size={18} />
          {completionRateChange !== 0 && <span className="text-xs text-gray-500 mt-1">
            较上月 {completionRateChange > 0 && '+'}{completionRateChange} 个百分点
          </span>}
        </Link>
      </div>
      <div className="dashboard-grid">
        <section className="card min-w-0 p-4 xl:p-6">
          <div className="panel-heading">
            <div>
              <h2>收入趋势</h2>
              <span className="text-xs text-gray-500">{new Date().getFullYear()} 年 · 实收金额（元）</span>
            </div>
            <SegmentedControl label="收入统计方式" value={cumulative ? 'sum' : 'month'}
              onChange={value => setCumulative(value === 'sum')}
              options={[{ value: 'month', label: '月度' }, { value: 'sum', label: '累计' }]} />
          </div>
          {data.some(point => point.income > 0) ? (
            <AreaChartComponent data={data} dataKey="income" dataName={cumulative ? '累计实收' : '当月实收'} strokeColor="var(--color-accent)" height={224} />
          ) : (
            <div className="empty-panel">
              <ChartNoAxesCombined size={32} strokeWidth={1.5} />
              <p>暂无收入数据</p>
              <span className="text-xs text-gray-500">结算账单或出售资产后，这里会显示月度收入。</span>
            </div>
          )}
        </section>
        <section className="card min-w-0 p-4 xl:p-6">
          <div className="panel-heading">
            <h2>近期待办</h2>
            <Link to="/todos">查看全部 <ArrowUpRight size={14} /></Link>
          </div>
          <div className="max-h-60 overflow-auto divide-y divide-border/70">
            {todos.length === 0 ? (
              <div className="empty-panel">
                <CheckCircle2 size={32} strokeWidth={1.5} />
                <p>暂无待办事项</p>
                <Link to="/todos?tab=calendar" className="inline-flex min-h-8 items-center px-2 text-xs underline underline-offset-4">查看日历</Link>
              </div>
            ) : todos.slice(0, 6).map(todo => (
              <TodoItem key={todo.id} todo={todo} disabled={loadError} onToggle={markDone => handleToggleTodo(todo.id, markDone)} />
            ))}
          </div>
        </section>
        <section className="card p-4 xl:p-6 min-w-0 col-span-full">
          <div className="panel-heading">
            <h2>最近商单</h2>
            <Link to="/orders">查看全部 <ArrowUpRight size={14} /></Link>
          </div>
          {orders.length === 0 ? <p className="py-8 text-center text-gray-600 text-sm">暂无商单记录</p> : (
            <table className="recent-table">
              <thead>
                <tr>
                  <th>商单 / 品牌</th><th>平台</th><th>接单日期</th><th>金额</th><th>状态</th><th>操作</th>
                </tr>
              </thead>
              <tbody>
                {orders.map(order => (
                  <tr key={order.id}>
                    <td className="recent-title">
                      <div className="truncate font-semibold">{order.title}</div>
                      <div className="text-xs text-gray-500 truncate mt-1">{order.brandName || '未知品牌'}</div>
                    </td>
                    <td className="text-xs text-gray-600 truncate">{order.platforms.join('、') || '—'}</td>
                    <td className="text-xs text-gray-600">{order.acceptDate || '—'}</td>
                    <td className="font-semibold [overflow-wrap:anywhere]">¥{order.actualAmount.toLocaleString()}</td>
                    <td>
                      <span className={'status-badge border-transparent ' + ORDER_STATUS_MAP[order.status]?.color}>
                        {ORDER_STATUS_MAP[order.status]?.label ?? '待处理'}
                      </span>
                    </td>
                    <td>
                      <button className="recent-open" aria-label={`查看商单：${order.title}`}
                        onClick={() => navigate(`/orders?id=${order.id}`)}>
                        <ArrowUpRight size={17} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>

      {/* 月度目标设置弹窗 */}
      <Modal isOpen={isGoalModalOpen} onClose={() => setIsGoalModalOpen(false)} title="设置月度目标">
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-4 bg-accent/5 rounded-xl border border-accent/20">
            <Target className="text-accent" size={24} />
            <div>
              <p className="font-medium text-panda-black">设置您的月度收入目标</p>
              <p className="text-xs text-gray-500 mt-0.5">达成目标后进度条将显示100%</p>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="monthly-target" className="text-sm font-medium text-gray-700">目标金额 (¥)</label>
            <input
              id="monthly-target"
              type="number"
              onKeyDown={event => { if (event.key === 'Enter') handleSaveGoal(); }}
              value={goalInput}
              onChange={(e) => setGoalInput(e.target.value)}
              className="w-full form-control text-lg font-mono"
              placeholder="输入目标金额"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[5000, 10000, 20000, 50000].map((amount) => (
              <button
                key={amount}
                onClick={() => setGoalInput(amount.toString())}
                className={clsx(
                  "py-2 rounded-lg text-sm font-medium transition-all",
                  Number(goalInput) === amount
                    ? "bg-accent text-[#1a1a1a]"
                    : "bg-gray-100 text-gray-600 hover:bg-panda-black/15"
                )}
              >
                ¥{amount.toLocaleString()}
              </button>
            ))}
          </div>

          <div className="pt-4 flex justify-end gap-3">
            <button
              onClick={() => setIsGoalModalOpen(false)}
              className="px-4 py-2 text-gray-600 hover:bg-panda-black/10 rounded-xl transition-colors text-sm"
            >
              取消
            </button>
            <button
              onClick={handleSaveGoal}
              className="btn-primary py-2 px-6"
            >
              保存目标
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
