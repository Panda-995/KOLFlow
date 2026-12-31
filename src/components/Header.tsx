import { Bell, LogOut, X, Menu, Plus, AlertTriangle, Clock, CheckCheck } from 'lucide-react';
import DialogLayer from './DialogLayer';
import QuickJump from './QuickJump';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { useStore } from '../store/useStore';
import { clsx } from 'clsx';
import { authFetch } from '../lib/api';
import { getCompletedReportPeriod } from '../lib/reportSchedule';
import { formatLocalDate } from '../lib/dateFilter';
import { getSessionEpoch, isSessionCurrent } from '../store/cache';
import type { Order, Payment } from '../types';
import {
  buildBusinessNotifications,
  parseReportPayload,
  type BusinessNotification,
  type ReportPayload,
} from '../lib/notifications';

interface HeaderProps {
  onMenuClick: () => void;
}

export default function Header({ onMenuClick }: HeaderProps) {
  const [showNotifications, setShowNotifications] = useState<false | 'desktop' | 'mobile'>(false);
  const [report, setReport] = useState<ReportPayload | null>(null);
  const [reportError, setReportError] = useState(false);
  const [candidates, setCandidates] = useState<{ orders: Order[]; payments: Payment[] }>({ orders: [], payments: [] });
  const [candidateError, setCandidateError] = useState(false);
  const bell = useRef<HTMLButtonElement>(null);
  const notificationRef = useRef<HTMLDivElement>(null);
  const reportRequestId = useRef(0);
  const candidateRequestId = useRef(0);
  const { logout, orders, payments, assets, paidPromotions, settings, dismissedNotifications, dismissNotification, clearNotifications } = useStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const loadCandidates = useCallback(async () => {
    const requestId = ++candidateRequestId.current;
    const epoch = getSessionEpoch();
    try {
      const response = await authFetch(`/api/dashboard/notification-candidates?today=${formatLocalDate()}`);
      if (!response.ok) throw new Error('提醒加载失败');
      const data = await response.json() as { orders: Order[]; payments: Payment[] };
      if (requestId === candidateRequestId.current && isSessionCurrent(epoch)) {
        setCandidates(data);
        setCandidateError(false);
      }
    } catch (error) {
      console.error('提醒加载失败:', error instanceof Error ? error.message : error);
      if (requestId === candidateRequestId.current && isSessionCurrent(epoch)) setCandidateError(true);
    }
  }, []);
  useEffect(() => { void loadCandidates(); }, [loadCandidates, orders, payments]);
  useEffect(() => {
    const refresh = () => { void loadCandidates(); };
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, [loadCandidates]);

  const loadReport = useCallback(async () => {
    const requestId = ++reportRequestId.current;
    if (!settings?.weeklyReport) {
      setReport(null);
      setReportError(false);
      return;
    }
    const frequency = settings.reportFrequency === 'monthly' ? 'monthly' : 'weekly';
    setReportError(false);
    try {
      const response = await authFetch(`/api/report/${frequency}`);
      if (!response.ok) throw new Error(`报告生成失败 (${response.status})`);
      const payload = parseReportPayload(await response.json());
      if (!payload) throw new Error('报告数据格式无效');
      if (reportRequestId.current === requestId) setReport(payload);
    } catch (error) {
      console.error('周期报告加载失败:', error instanceof Error ? error.message : error);
      if (reportRequestId.current === requestId) {
        setReport(null);
        setReportError(true);
      }
    }
  }, [settings?.reportFrequency, settings?.weeklyReport]);

  useEffect(() => {
    if (!settings?.weeklyReport) {
      reportRequestId.current += 1;
      setReport(null);
      setReportError(false);
      return;
    }
    const timer = window.setTimeout(() => { void loadReport(); }, 100);
    return () => {
      window.clearTimeout(timer);
      reportRequestId.current += 1;
    };
  }, [assets, loadReport, orders, paidPromotions, payments, settings?.weeklyReport]);

  useEffect(() => {
    if (!settings?.weeklyReport) return;
    const frequency = settings.reportFrequency === 'monthly' ? 'monthly' : 'weekly';
    let periodStart = getCompletedReportPeriod(frequency).start;
    const checkPeriod = () => {
      const nextStart = getCompletedReportPeriod(frequency).start;
      if (nextStart !== periodStart) {
        periodStart = nextStart;
        void loadReport();
      }
    };
    const timer = window.setInterval(checkPeriod, 60_000);
    window.addEventListener('focus', checkPeriod);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', checkPeriod);
    };
  }, [loadReport, settings?.reportFrequency, settings?.weeklyReport]);

  const notifications = useMemo(() => {
    const items = buildBusinessNotifications({
      now: new Date(),
      orders: candidates.orders,
      payments: candidates.payments,
      settings,
      dismissedIds: dismissedNotifications,
      reportSummary: report?.summary,
      reportPeriod: report?.period,
      reportError,
    });
    if (candidateError && !dismissedNotifications.includes('notification-load-error')) {
      items.unshift({
        id: 'notification-load-error',
        title: '业务提醒加载失败',
        message: '到期商单与逾期账单提醒可能不完整，点击重试',
        type: 'warning',
        link: '/dashboard',
        action: 'retry-candidates',
      });
    }
    return items;
  }, [candidates, candidateError, settings, dismissedNotifications, report, reportError]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    }
    if (!showNotifications) return;
    const desktop = window.matchMedia('(min-width: 768px)');
    const close = () => setShowNotifications(false);
    desktop.addEventListener('change', close);
    if (showNotifications === 'mobile') return () => desktop.removeEventListener('change', close);
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setShowNotifications(false);
      bell.current?.focus();
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      desktop.removeEventListener('change', close);
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [showNotifications]);

  const handleNotificationClick = (notification: BusinessNotification) => {
    if (notification.action === 'retry-candidates') {
      void loadCandidates();
      return;
    }
    if (notification.action === 'retry-report') {
      void loadReport();
      return;
    }
    setShowNotifications(false);
    navigate(notification.link);
  };

  const handleNotificationToggle = () => {
    const opening = !showNotifications;
    setShowNotifications(opening && (window.matchMedia('(min-width: 768px)').matches ? 'desktop' : 'mobile'));
    if (opening) void loadCandidates();
    if (opening && settings?.weeklyReport) void loadReport();
  };

  const handleClearNotifications = () => {
    clearNotifications(notifications.map(notif => notif.id));
  };

  return (
    <header className="h-14 md:h-16 bg-bg-primary border-b border-border flex items-center justify-between px-3 md:px-5 xl:px-8 sticky top-0 z-30">
      <div className="flex items-center gap-1 md:gap-3">
        {/* Mobile menu button */}
        <button
          type="button"
          aria-label="打开导航菜单"
          onClick={onMenuClick}
          className="p-1.5 md:p-2 text-gray-500 hover:text-panda-black transition-colors rounded-lg hover:bg-bg-tertiary md:hidden"
        >
          <Menu size={20} />
        </button>
        
        {/* Mobile brand */}
        <div className="font-bold text-base tracking-tight md:hidden">
          <span className="text-panda-black">KOL</span>
          <span className="text-gray-500">Flow</span>
        </div>
        <QuickJump />
      </div>

      <div className="flex items-center gap-1 md:gap-4">
        <div className="relative" ref={notificationRef}>
          <button
            ref={bell}
            aria-expanded={!!showNotifications}
            onClick={handleNotificationToggle}
            className="relative p-2 text-gray-500 hover:text-panda-black transition-colors rounded-full hover:bg-bg-tertiary"
          >
            <Bell size={20} />
            <span className="sr-only">通知中心，{notifications.length} 条未读</span>
            {notifications.length > 0 && (
              <span aria-hidden="true" className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-danger text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1">
                {notifications.length > 9 ? '9+' : notifications.length}
              </span>
            )}
          </button>

          {/* Desktop dropdown */}
          <div className="hidden md:block">
            {showNotifications === 'desktop' && (
              <div
                className="absolute right-0 mt-2 w-80 dropdown-panel overflow-hidden z-[100] animate-in fade-in slide-in-from-top-2"
                onMouseDown={e => e.stopPropagation()}
              >
                <div className="p-3 border-b border-border/50 bg-gray-50/50 flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold text-panda-black">通知中心</h3>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-500">{notifications.length} 条未读</span>
                    {notifications.length > 0 && (
                      <button
                        onClick={handleClearNotifications}
                        className="p-1.5 text-gray-600 hover:text-panda-black hover:bg-panda-black/10 rounded-lg transition-colors"
                        title="一键清除通知"
                      >
                        <CheckCheck size={14} />
                      </button>
                    )}
                  </div>
                </div>
                <div className="max-h-96 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="p-8 text-center text-sm text-gray-500 flex flex-col items-center">
                      <div className="text-4xl mb-2 opacity-50">🎉</div>
                      暂无新通知
                    </div>
                  ) : (
                    <div className="divide-y divide-border/50">
                      {notifications.map(notif => (
                        <div key={notif.id} className="p-4 hover:bg-panda-black/5 transition-colors relative group">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              dismissNotification(notif.id);
                            }}
                            aria-label="忽略该通知"
                            className="absolute top-4 right-4 text-gray-600 hover:text-gray-600 max-md:opacity-100 opacity-0 group-hover:opacity-100 hover-visible transition-opacity"
                          >
                            <X size={14} />
                          </button>
                          <button type="button"
                            className="w-full text-left cursor-pointer pr-6"
                            onClick={() => handleNotificationClick(notif)}
                          >
                            <span className="flex items-center gap-2 mb-1">
                              <span className={clsx(
                                "w-2 h-2 rounded-full",
                                notif.type === 'danger' ? "bg-danger" : notif.type === 'warning' ? "bg-warning" : "bg-info"
                              )}></span>
                              <span className="text-sm font-medium text-panda-black">{notif.title}</span>
                            </span>
                            <span className="block text-xs text-gray-600 leading-relaxed pl-4">
                              {notif.message}
                            </span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Mobile: just show + button, Desktop: show full button */}
        {pathname === '/' ? (
          <button type="button" aria-label="新建商单" onClick={() => navigate('/orders?new=1')} className="btn-primary py-2 px-3 md:px-4">
            <Plus size={16} /><span className="hidden md:inline">新建商单</span>
          </button>
        ) : (
          <Link to="/orders?new=1" aria-label="新建商单" className="btn-primary py-2 px-3 md:px-4">
            <Plus size={16} /><span className="hidden md:inline">新建商单</span>
          </Link>
        )}

        <button
          type="button"
          aria-label="退出登录"
          onClick={() => logout()}
          className="p-2 text-gray-600 hover:text-danger hover:bg-danger/10 rounded-xl transition-colors"
          title="退出登录"
        >
          <LogOut size={20} />
        </button>
      </div>

      <DialogLayer kind="sheet" title="通知中心" open={showNotifications === 'mobile'}
        close={() => setShowNotifications(false)} className="max-h-[86dvh] overflow-auto">
        {/* Handle bar */}
        <div className="flex justify-center pt-3 pb-2">
          <div className="w-10 h-1 bg-gray-300 rounded-full"></div>
        </div>

        {/* Header */}
        <div className="px-4 pb-3 border-b border-border/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell size={20} className="text-panda-black" />
            <h3 className="text-base font-bold text-panda-black">通知中心</h3>
          </div>
          <div className="flex items-center gap-1">
            {notifications.length > 0 && (
              <button
                onClick={handleClearNotifications}
                className="p-2 text-gray-600 hover:text-panda-black hover:bg-panda-black/10 rounded-full transition-colors"
                title="一键清除通知"
              >
                <CheckCheck size={18} />
              </button>
            )}
            <button
              aria-label="关闭通知中心"
              onClick={() => setShowNotifications(false)}
              className="p-2 text-gray-600 hover:text-panda-black hover:bg-panda-black/10 rounded-full transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="overflow-y-auto overscroll-contain max-h-[60dvh] pb-6">
          {notifications.length === 0 ? (
            <div className="py-12 text-center text-sm text-gray-500 flex flex-col items-center">
              <CheckCheck aria-hidden="true" className="mb-3 text-success" size={34} strokeWidth={1.5} />
              <p className="font-medium">暂无新通知</p>
              <p className="text-xs text-gray-500 mt-1">所有消息都已查看</p>
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {notifications.map(notif => (
                <div
                  key={notif.id}
                  className="p-4 active:bg-gray-50 transition-colors"
                >
                  <button type="button"
                    className="w-full text-left cursor-pointer"
                    onClick={() => handleNotificationClick(notif)}
                  >
                    <span className="flex items-start gap-3">
                      <span className={clsx(
                        "w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0",
                        notif.type === 'danger' ? "bg-danger/10" : notif.type === 'warning' ? "bg-warning/10" : "bg-info/10"
                      )}>
                        {notif.type === 'danger' ? (
                          <AlertTriangle size={20} className="text-danger" />
                        ) : notif.type === 'info' ? (
                          <CheckCheck size={20} className="text-info" />
                        ) : (
                          <Clock size={20} className="text-warning" />
                        )}
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="text-sm font-bold text-panda-black mb-1">{notif.title}</span>
                        <span className="block text-xs text-gray-600 leading-relaxed">
                          {notif.message}
                        </span>
                      </span>
                    </span>
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      dismissNotification(notif.id);
                    }}
                    className="mt-2 ml-[52px] min-h-8 text-xs text-gray-500 hover:text-danger transition-colors flex items-center gap-1"
                  >
                    <X size={12} />
                    忽略此通知
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogLayer>
    </header>
  );
}
