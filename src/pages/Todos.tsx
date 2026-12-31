import { EmptyList, ListFooter, SearchField, SegmentedControl } from '../components/common/ListControls';
import { useProgressiveList } from '../hooks/useProgressiveList';
import { formatLocalDate } from '../lib/dateFilter';
import PageFeedback from '../components/common/PageFeedback';
import { useState, useMemo, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import Select from '../components/common/Select';
import { useStore } from '../store/useStore';
import {
  CheckCircle2,
  Clock,
  Plus,
  Trash2,
  Calendar as CalendarIcon,
  List as ListIcon,
  ChevronLeft,
  ChevronRight,
  Building2,
  AlertCircle,
  Filter,
  Package
} from 'lucide-react';
import { clsx } from 'clsx';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { useToast } from '../components/Toast';
import { useFormSessionGuard } from '../hooks/useFormSessionGuard';
import { usePageLoad } from '../hooks/usePageLoad';
import { format, addMonths, subMonths, startOfMonth, endOfMonth, startOfWeek, endOfWeek, isSameMonth, isSameDay, addDays, parseISO } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { Todo } from '../types';

type TodoPriority = 'low' | 'medium' | 'high';
type TodoStatusFilter = 'all' | 'active' | 'completed';

const PRIORITIES: Array<{ id: TodoPriority; label: string; color: string; bg: string }> = [
  { id: 'low', label: '低', color: 'text-info', bg: 'bg-info/10' },
  { id: 'medium', label: '中', color: 'text-warning', bg: 'bg-warning/10' },
  { id: 'high', label: '高', color: 'text-danger', bg: 'bg-danger/10' },
];

export default function Todos() {
  const { todos, toggleTodo, addTodo, deleteTodo, brands, fetchBrands, fetchTodos, fetchOrders, orders } = useStore();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');

  const [viewMode, setViewMode] = useState<'list' | 'calendar'>(() => {
    return tabParam === 'list' ? 'list' : 'calendar';
  });
  const [filter, setFilter] = useState<TodoStatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [isSummaryModalOpen, setIsSummaryModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { invalidateFormSession, captureFormSession, isFormSessionCurrent } = useFormSessionGuard();

  // 删除确认弹窗状态
  const [deleteConfirm, setDeleteConfirm] = useState<{ isOpen: boolean; todo: Todo | null }>({
    isOpen: false,
    todo: null
  });

  const [formData, setFormData] = useState({
    content: '',
    priority: 'medium' as TodoPriority,
    category: '',
    brandId: '',
    dueDate: format(new Date(), 'yyyy-MM-dd')
  });

  const { state: loadState, retry: retryLoad } = usePageLoad(useCallback(
    () => Promise.all([fetchBrands(), fetchTodos(), fetchOrders()]),
    [fetchBrands, fetchTodos, fetchOrders],
  ));

  const filteredTodos = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return todos.filter(todo => {
      const matchesStatus = filter === 'all' ? true : (filter === 'active' ? !todo.completed : todo.completed);
      const matchesCategory = categoryFilter === 'all' ? true : todo.category === categoryFilter;
      const matchesSearch = !query || todo.content.toLowerCase().includes(query);
      return matchesStatus && matchesCategory && matchesSearch;
    }).sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      const priorityMap = { high: 0, medium: 1, low: 2 };
      return priorityMap[a.priority] - priorityMap[b.priority];
    });
  }, [todos, filter, categoryFilter, searchQuery]);

  const tasksView = useProgressiveList(filteredTodos, undefined, JSON.stringify([searchQuery, filter, categoryFilter]));
  const completedCount = useMemo(() => todos.filter(t => t.completed).length, [todos]);

  const categories = useMemo(() => {
    return brands.map(b => b.name);
  }, [brands]);

  const resetForm = () => setFormData({
    content: '',
    priority: 'medium',
    category: '',
    brandId: '',
    dueDate: format(new Date(), 'yyyy-MM-dd')
  });

  // 关闭弹窗（取消/遮罩）：作废当前表单会话，使在途保存不会再改动弹窗状态
  const closeModal = () => {
    invalidateFormSession();
    setIsModalOpen(false);
    resetForm();
  };

  // 快捷键/深链：?new=1 直接打开新建待办表单
  useEffect(() => {
    if (searchParams.get('new')) {
      invalidateFormSession();
      setIsModalOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('new');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, invalidateFormSession]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    // 记录发起保存时的表单：返回后若弹窗已被关闭/换成另一张表单，不再改动弹窗状态
    const formSession = captureFormSession();
    setIsSubmitting(true);
    try {
      await addTodo(formData);
      if (!isFormSessionCurrent(formSession)) return;
      setIsModalOpen(false);
      resetForm();
    } catch (error) {
      showToast(error instanceof Error ? error.message : '创建失败', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBrandChange = (brandId: string) => {
    const brand = brands.find(b => b.id === brandId);
    setFormData({
      ...formData,
      brandId,
      category: brand ? brand.name : ''
    });
  };

  const handleDeleteTodo = (todo: Todo) => {
    setDeleteConfirm({ isOpen: true, todo });
  };

  const confirmDeleteTodo = async () => {
    if (deleteConfirm.todo) {
      await deleteTodo(deleteConfirm.todo.id);
    }
  };

  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

  // 每次数据变动只索引一次。接单、交稿在同一天时同一商单只出现一次。
  const schedule = useMemo(() => {
    const days = new Map<string, { todos: typeof todos; orders: typeof orders }>();
    const bucket = (date?: string) => {
      if (!date) return;
      const parsed = parseISO(date);
      if (Number.isNaN(parsed.getTime())) return;
      const key = formatLocalDate(parsed);
      if (!days.has(key)) days.set(key, { todos: [], orders: [] });
      return days.get(key);
    };
    for (const todo of todos) bucket(todo.dueDate)?.todos.push(todo);
    for (const order of orders) {
      const accept = bucket(order.acceptDate);
      const submit = bucket(order.submitDate);
      accept?.orders.push(order);
      if (submit !== accept) submit?.orders.push(order);
    }
    return days;
  }, [todos, orders]);
  const selectedDay = selectedDate ? schedule.get(formatLocalDate(selectedDate)) : undefined;

  const calendarData = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart, { weekStartsOn: 1 });
    const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });

    const days: { date: Date; isCurrentMonth: boolean; todos: typeof todos; orders: typeof orders }[] = [];
    let day = startDate;

    while (day <= endDate) {
      const cloneDay = day;
      const entries = schedule.get(formatLocalDate(day));

      days.push({
        date: cloneDay,
        isCurrentMonth: isSameMonth(cloneDay, monthStart),
        todos: entries?.todos ?? [],
        orders: entries?.orders ?? []
      });
      day = addDays(day, 1);
    }

    return days;
  }, [currentMonth, schedule]);

  const renderCalendar = useCallback(() => {
    const rows: React.ReactElement[] = [];
    let days: React.ReactElement[] = [];

    calendarData.forEach((dayData, index) => {
      const { date, isCurrentMonth, todos: dayTodos, orders: dayOrders } = dayData;
      const formattedDate = format(date, "d");
      const dayLabel = format(date, 'yyyy-MM-dd');
      const count = dayTodos.length + dayOrders.length;
      const openDay = () => {
        setSelectedDate(date);
        setIsSummaryModalOpen(true);
      };

      days.push(
        <div
          className={clsx(
            "min-w-0 lg:min-h-[100px] border-r border-b border-border/80 lg:p-2 flex flex-col gap-1 transition-all group relative bg-panda-white",
            isCurrentMonth ? "bg-panda-white" : "bg-gray-50/50 text-gray-600",
            isSameDay(date, new Date()) ? "bg-accent/10" : ""
          )}
          key={date.toString()}
        >
          <button type="button" className="lg:hidden min-h-14 w-full text-xs flex flex-col items-center justify-center gap-1"
            onClick={openDay}>
            <span className="sr-only">查看 {dayLabel} 日程，{count} 项</span>
            <span aria-hidden="true" className={clsx(isCurrentMonth ? 'font-bold' : 'text-gray-600', isSameDay(date, new Date()) && 'underline')}>{formattedDate}</span>
            <span aria-hidden="true" className="text-[10px] h-4 text-info">{count ? `${count}项` : null}</span>
          </button>
          <div className="hidden lg:flex justify-between items-center mb-1">
            <button type="button" aria-label={`${formattedDate} 日，查看 ${dayLabel} 日程，${count} 项`} onClick={openDay} className={clsx(
              "text-sm font-bold w-7 h-7 flex items-center justify-center rounded-full transition-colors",
              isSameDay(date, new Date()) ? "bg-panda-black text-panda-white" : "text-panda-black"
            )}>
              {formattedDate}
            </button>
            <button
              onClick={() => {
                invalidateFormSession();
                setFormData({ ...formData, dueDate: format(date, 'yyyy-MM-dd') });
                setIsModalOpen(true);
              }}
              aria-label={`在 ${dayLabel} 新建任务`}
              className="max-md:opacity-100 opacity-0 group-hover:opacity-100 hover-visible focus-visible:opacity-100 p-1.5 hover:bg-panda-black/10 rounded-md transition-all text-gray-600 hover:text-panda-black"
            >
              <Plus size={14} />
            </button>
          </div>
          <div className="hidden lg:block flex-1 space-y-1">
            {/* 显示商单 */}
            {dayOrders.slice(0, 2).map(order => {
              const isAccept = order.acceptDate && isSameDay(parseISO(order.acceptDate), date);
              return (
                <button type="button" onClick={openDay}
                  key={order.id}
                  className={clsx(
                    "w-full text-xs p-1 rounded-lg border-l-2 truncate flex items-center gap-1",
                    isAccept
                      ? "bg-success/10 text-success border-success"
                      : "bg-warning/10 text-warning border-warning"
                  )}
                  title={order.title}
                >
                  <Package size={10} />
                  <span className="truncate">{order.title}</span>
                </button>
              );
            })}
            {/* 显示待办 */}
            {dayTodos.slice(0, 3 - Math.min(dayOrders.length, 2)).map(todo => (
              <button type="button"
                key={todo.id}
                onClick={openDay}
                title={todo.content}
                className={clsx(
                  "w-full text-xs p-1 rounded cursor-pointer truncate transition-all border-l-2 flex items-center gap-1",
                  todo.completed ? "bg-gray-100 text-gray-600 line-through border-gray-300" :
                  todo.priority === 'high' ? "bg-danger/5 text-danger border-danger" :
                  todo.priority === 'medium' ? "bg-warning/5 text-warning border-warning" :
                  "bg-info/5 text-info border-info"
                )}
              >
                <span className="truncate">{todo.content}</span>
              </button>
            ))}
            {(dayTodos.length + dayOrders.length > 3) && (
              <button
                onClick={openDay}
                className="text-[10px] text-gray-500 hover:text-panda-black font-medium w-full text-left px-1"
              >
                还有 {dayTodos.length + dayOrders.length - 3} 项...
              </button>
            )}
          </div>
        </div>
      );

      if ((index + 1) % 7 === 0) {
        rows.push(
          <div className="grid grid-cols-7" key={`row-${index}`}>
            {days}
          </div>
        );
        days = [];
      }
    });

    return <div className="border border-border rounded-xl overflow-hidden">{rows}</div>;
  }, [calendarData, formData, invalidateFormSession]);

  if (loadState !== 'ready') {
    return <PageFeedback title="任务与日程" state={loadState} loading="正在加载待办…" error="待办数据加载失败，请检查连接后重试。" onRetry={retryLoad} />;
  }

  return (
    <div key="content" className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-6xl mx-auto pb-10">
      <div className="list-heading">
        <div>
          <h1 className="text-xl font-bold text-panda-black">任务与日程</h1>
          <p className="text-gray-500 text-xs mt-1">管理你的日常任务和商单进度</p>
        </div>
        <div className="flex items-center gap-3">
          <SegmentedControl label="任务视图" value={viewMode} onChange={setViewMode} options={[
            { value: 'calendar', label: <><CalendarIcon size={16} /> 日历</> },
            { value: 'list', label: <><ListIcon size={16} /> 列表</> },
          ]} />
          <button onClick={() => { invalidateFormSession(); setIsModalOpen(true); }} className="btn-primary flex items-center gap-2 text-sm">
            <Plus size={16} />
            <span>新建任务</span>
          </button>
        </div>
      </div>

      {/* 图例 */}
      <div className={clsx('gap-4 text-xs hidden', viewMode === 'calendar' && 'lg:flex')}>
        <div className="flex items-center gap-2 text-gray-600">
          <div className="w-3 h-3 rounded-full bg-success"></div>
          <span>接单日期</span>
        </div>
        <div className="flex items-center gap-2 text-gray-600">
          <div className="w-3 h-3 rounded-full bg-warning"></div>
          <span>交稿日期</span>
        </div>
        <div className="flex items-center gap-2 text-gray-600">
          <div className="w-3 h-3 rounded-full bg-info"></div>
          <span>待办事项</span>
        </div>
      </div>

      {viewMode === 'list' ? (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar Filters */}
          <div className="lg:col-span-1 space-y-6">
            <div className="card-sketch task-filters">
              <div>
                <h3 className="text-sm font-bold text-gray-600 uppercase tracking-wider mb-3">状态过滤</h3>
                <div className="space-y-1">
                  {([
                    { id: 'all', label: '全部任务', count: todos.length },
                    { id: 'active', label: '进行中', count: todos.length - completedCount },
                    { id: 'completed', label: '已完成', count: completedCount },
                  ] satisfies Array<{ id: TodoStatusFilter; label: string; count: number }>).map(item => (
                    <button
                      key={item.id}
                      aria-pressed={filter === item.id}
                      onClick={() => setFilter(item.id)}
                      className={clsx(
                        "w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition-all",
                        filter === item.id ? "bg-panda-black text-panda-white" : "text-gray-600 hover:bg-panda-black/10"
                      )}
                    >
                      <span>{item.label}</span>
                      <span className={clsx("px-2 py-0.5 rounded-full text-[10px]", filter === item.id ? "bg-panda-white/20" : "bg-gray-100")}>
                        {item.count}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-gray-600 uppercase tracking-wider mb-3">品牌分类</h3>
                <div className="space-y-1">
                  <button
                    aria-pressed={categoryFilter === 'all'}
                    onClick={() => setCategoryFilter('all')}
                    className={clsx(
                      "w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all",
                      categoryFilter === 'all' ? "bg-panda-black text-panda-white" : "text-gray-600 hover:bg-panda-black/10"
                    )}
                  >
                    <Filter size={16} />
                    <span>全部品牌</span>
                  </button>
                  {categories.map(cat => (
                    <button
                      key={cat}
                      aria-pressed={categoryFilter === cat}
                      onClick={() => setCategoryFilter(cat)}
                      className={clsx(
                        "w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all",
                        categoryFilter === cat ? "bg-panda-black text-panda-white" : "text-gray-600 hover:bg-panda-black/10"
                      )}
                    >
                      <Building2 size={16} className={categoryFilter === cat ? "text-panda-white" : "text-gray-600"} />
                      <span className="truncate">{cat}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Main List */}
          <div className="lg:col-span-3 space-y-4">
            <SearchField label="搜索任务" value={searchQuery} onChange={setSearchQuery} />

            <div className="space-y-3">
              {tasksView.visibleItems.map(todo => {
                const priority = PRIORITIES.find(p => p.id === todo.priority) || PRIORITIES[1];

                return (
                  <div
                    key={todo.id}
                    className={clsx(
                      "flex items-center gap-3 p-4 rounded-2xl border transition-colors group",
                      todo.completed ? "bg-gray-50 border-border" : "bg-panda-white border-border hover:border-panda-black/25"
                    )}
                  >
                    <button
                      onClick={() => void toggleTodo(todo.id).catch(() => {})}
                      aria-label={todo.completed ? `标记未完成 ${todo.content}` : `标记完成 ${todo.content}`}
                      className={clsx(
                        "w-6 h-6 rounded-lg border-2 flex items-center justify-center flex-shrink-0 transition-all",
                        todo.completed ? "bg-panda-black border-panda-black text-panda-white" : "border-gray-300 text-transparent hover:border-panda-black"
                      )}
                    >
                      <CheckCircle2 size={16} />
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className={clsx(
                          "font-semibold transition-all text-sm truncate",
                          todo.completed ? "line-through text-gray-600" : "text-panda-black"
                        )}>
                          {todo.content}
                        </p>
                        {todo.category && (
                          <span className="max-w-[44%] truncate p-1 rounded-md bg-gray-50 inline-block text-[11px] text-gray-500 font-bold border border-panda-black/10">
                            <Building2 className="inline mr-1" size={11} />
                            {todo.category}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 mt-1.5">
                        <span className={clsx(
                          "text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider",
                          priority.bg, priority.color
                        )}>
                          {priority.label}
                        </span>
                        <span className="text-xs text-gray-500 flex items-center gap-1 font-medium">
                          <Clock size={14} />
                          {todo.dueDate || '无截止日期'}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleDeleteTodo(todo)}
                      aria-label={`删除任务 ${todo.content}`}
                      className="p-2 text-gray-600 hover:text-danger hover:bg-danger/10 rounded-xl transition-all max-md:opacity-100 opacity-0 group-hover:opacity-100 hover-visible"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                );
              })}

              <ListFooter view={tasksView} />
              {filteredTodos.length === 0 && (
                <EmptyList title={todos.length ? '未找到任务' : '暂无任务'}>
                  {todos.length ? '请调整关键词或筛选条件' : '新建任务后可在日历中查看截止日期'}
                </EmptyList>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="card-sketch p-3 sm:p-6 bg-panda-white">
          <div className="mb-4 sm:mb-6">
            <div className="flex flex-wrap items-center gap-2 sm:gap-4 justify-between sm:justify-start whitespace-nowrap">
              <h2 className="text-base sm:text-lg font-bold text-panda-black">
                {format(currentMonth, 'yyyy年 MM月', { locale: zhCN })}
              </h2>
              <div className="segment-group shrink-0 gap-0 sm:gap-1">
                <button type="button" aria-label="上个月" onClick={prevMonth} className="p-1.5 hover:bg-panda-black/10 rounded-lg transition-all text-gray-600">
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <button onClick={() => setCurrentMonth(new Date())} className="px-2 sm:px-3 py-1 text-xs font-bold hover:bg-panda-black/10 rounded-lg transition-all text-gray-600">
                  今天
                </button>
                <button type="button" aria-label="下个月" onClick={nextMonth} className="p-1.5 hover:bg-panda-black/10 rounded-lg transition-all text-gray-600">
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-7 mb-2">
            {['一', '二', '三', '四', '五', '六', '日'].map(day => (
              <div key={day} className="text-center text-xs font-bold text-gray-600 py-2 uppercase tracking-widest">
                周{day}
              </div>
            ))}
          </div>

          {renderCalendar()}
        </div>
      )}

      {/* Create Modal */}
      <Modal isOpen={isModalOpen} onClose={closeModal} title="新建任务">
        <form onSubmit={handleSubmit} className="space-y-5 p-1">
          <div>
            <label htmlFor="todo-content" className="block text-sm font-bold text-gray-700 mb-2">任务内容</label>
            <textarea
              id="todo-content"
              required
              rows={3}
              value={formData.content}
              onChange={e => setFormData({...formData, content: e.target.value})}
              placeholder="输入任务描述..."
              className="w-full form-control resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="todo-brand" className="block text-sm font-bold text-gray-700 mb-2">关联品牌 (分类)</label>
              <div className="relative">
                <Building2 size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-600 pointer-events-none" />
                <Select
                  id="todo-brand"
                  value={formData.brandId}
                  onChange={handleBrandChange}
                  className="w-full pl-10"
                  aria-label="关联品牌"
                  options={[
                    { value: '', label: '不关联品牌 (个人任务)' },
                    ...brands.map(brand => ({ value: brand.id, label: brand.name })),
                  ]}
                />
              </div>
            </div>
            <div className="space-y-4">
              <div>
                <span id="todo-priority-label" className="block text-sm font-bold text-gray-700 mb-2">优先级</span>
                <div role="group" aria-labelledby="todo-priority-label" className="flex gap-2">
                  {PRIORITIES.map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setFormData({...formData, priority: p.id})}
                      className={clsx(
                        "flex-1 py-2 rounded-lg border-2 text-xs font-bold transition-all",
                        formData.priority === p.id
                          ? "border-panda-black bg-panda-black text-panda-white shadow-sm"
                          : "border-panda-black/20 hover:border-panda-black/50 hover:-translate-y-px"
                      )}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="todo-dueDate" className="block text-sm font-bold text-gray-700 mb-2">截止日期</label>
                <input
                  id="todo-dueDate"
                  type="date"
                  value={formData.dueDate}
                  onChange={e => setFormData({...formData, dueDate: e.target.value})}
                  className="w-full form-control"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-3">
            <button type="button" onClick={closeModal} className="btn-secondary px-6 py-2.5">取消</button>
            <button type="submit" disabled={isSubmitting} className="btn-sketch px-8 py-2.5 disabled:opacity-50">{isSubmitting ? '保存中...' : '保存任务'}</button>
          </div>
        </form>
      </Modal>

      {/* Summary Modal */}
      <Modal isOpen={isSummaryModalOpen} onClose={() => setIsSummaryModalOpen(false)} title={selectedDate ? format(selectedDate, 'yyyy年MM月dd日 日程', { locale: zhCN }) : ''}>
        <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2 no-scrollbar">
          {selectedDate && (
            <>
              {/* 显示商单 */}
              {selectedDay?.orders.map(order => {
                const isAccept = order.acceptDate && isSameDay(parseISO(order.acceptDate), selectedDate);
                return (
                  <div
                    key={order.id}
                    className={clsx(
                      "flex items-center gap-3 p-4 rounded-2xl border-2 transition-all",
                      isAccept ? "bg-success/5 border-success/30" : "bg-warning/5 border-warning/30"
                    )}
                  >
                    <div className={clsx(
                      "w-5 h-5 rounded-lg flex items-center justify-center flex-shrink-0",
                      isAccept ? "bg-success text-white" : "bg-warning text-white"
                    )}>
                      <Package size={12} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-panda-black [overflow-wrap:anywhere]">{order.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={clsx(
                          "text-[10px] px-2 py-0.5 rounded-full font-bold",
                          isAccept ? "bg-success/10 text-success" : "bg-warning/10 text-warning"
                        )}>
                          {isAccept ? '接单日期' : '交稿日期'}
                        </span>
                        <span className="text-[10px] text-gray-500">{order.brandName}</span>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* 显示待办 */}
              {selectedDay?.todos.map(todo => {
                const priority = PRIORITIES.find(p => p.id === todo.priority) || PRIORITIES[1];

                return (
                  <div
                    key={todo.id}
                    className={clsx(
                      "flex items-center gap-3 p-4 rounded-2xl border-2 transition-all",
                      todo.completed ? "bg-gray-50 border-transparent opacity-60" : "bg-panda-white border-panda-black/10"
                    )}
                  >
                    <button
                      onClick={() => void toggleTodo(todo.id).catch(() => {})}
                      aria-label={`${todo.completed ? '标记未完成' : '标记完成'} ${todo.content}`}
                      className={clsx(
                        "w-5 h-5 rounded-lg border-2 flex items-center justify-center flex-shrink-0 transition-all",
                        todo.completed ? "bg-panda-black border-panda-black text-panda-white" : "border-gray-300 text-transparent hover:border-panda-black"
                      )}
                    >
                      <CheckCircle2 size={14} />
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className={clsx(
                        "text-sm font-bold [overflow-wrap:anywhere] transition-all",
                        todo.completed ? "line-through text-gray-500" : "text-panda-black"
                      )}>
                        {todo.content}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        {todo.category && (
                          <span className="p-1 rounded-md bg-gray-50 flex items-center gap-1 text-[9px] text-gray-500 font-bold border border-panda-black/10">
                            <Building2 size={10} />
                            {todo.category}
                          </span>
                        )}
                        <span className={clsx(
                          "text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wider",
                          priority.bg, priority.color
                        )}>
                          {priority.label}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </>
          )}

          {selectedDate && !selectedDay && (
            <div className="py-12 flex flex-col items-center justify-center text-gray-600">
              <div className="w-16 h-16 border-2 border-dashed border-gray-300 rounded-full flex items-center justify-center mb-3">
                <AlertCircle size={32} className="text-gray-300" />
              </div>
              <p className="font-bold text-sm">当日无日程</p>
            </div>
          )}
        </div>
        <div className="pt-6 flex justify-end">
          <button className="btn-primary px-4 py-2" onClick={() => {
            if (!selectedDate) return;
            setIsSummaryModalOpen(false);
            invalidateFormSession();
            setFormData({ ...formData, dueDate: format(selectedDate, 'yyyy-MM-dd') });
            setIsModalOpen(true);
          }}>当天新建任务</button>
          <button onClick={() => setIsSummaryModalOpen(false)} className="btn-secondary px-6 py-2.5">关闭</button>
        </div>
      </Modal>

      {/* 删除确认弹窗 */}
      <ConfirmDialog
        isOpen={deleteConfirm.isOpen}
        onClose={() => setDeleteConfirm({ isOpen: false, todo: null })}
        onConfirm={confirmDeleteTodo}
        title="确认删除任务"
        message={`确定要删除任务「${deleteConfirm.todo?.content}」吗？此操作不可恢复。`}
        confirmText="确认删除"
      />
    </div>
  );
}
