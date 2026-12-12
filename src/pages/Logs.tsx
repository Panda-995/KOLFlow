import { usePageLoad } from '../hooks/usePageLoad';
import { useState } from 'react';
import { useStore } from '../store/useStore';
import { Clock, User, Package, Edit2, Trash2, MessageSquare, AlertCircle, Trash } from 'lucide-react';
import { parseDatabaseDate } from '../lib/dateFilter';
import Modal from '../components/Modal';

const actionIcons: Record<string, React.ReactNode> = {
  create: <Package size={14} className="text-success" />,
  update_status: <Edit2 size={14} className="text-warning" />,
  delete: <Trash2 size={14} className="text-danger" />,
  comment: <MessageSquare size={14} className="text-accent" />,
  login: <User size={14} className="text-accent" />
};

const actionLabels: Record<string, string> = {
  create: '创建',
  update_status: '状态更新',
  delete: '删除',
  comment: '评论',
  login: '登录'
};

const entityTypeLabels: Record<string, string> = {
  order: '商单',
  brand: '品牌',
  todo: '待办',
  payment: '账单'
};

export default function Logs() {
  const { activityLogs, fetchActivityLogs, fetchMoreActivityLogs, clearActivityLogs, activityLogsHasMore, activityLogsTotal } = useStore();
  const [showClearModal, setShowClearModal] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const { state, retry } = usePageLoad(fetchActivityLogs);

  const handleLoadMore = async () => {
    setIsLoadingMore(true);
    try {
      await fetchMoreActivityLogs();
    } catch {
      // store 已提示错误
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handleClearLogs = async () => {
    await clearActivityLogs();
    setShowClearModal(false);
  };

  const formatDate = (dateStr: string) => {
    const date = parseDatabaseDate(dateStr) ?? new Date(dateStr);
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (state === 'loading') return <p role="status" className="card-pixel p-6">正在加载操作日志…</p>;
  if (state === 'error') return (
    <div role="alert" className="card-pixel p-6">
      操作日志加载失败，请检查连接后重试。
      <button type="button" className="ml-2 underline" onClick={() => void retry()}>重试</button>
    </div>
  );

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-panda-black">操作日志</h1>
          <p className="text-gray-500 text-sm mt-1">记录系统中的关键操作，便于审计追踪</p>
        </div>
        {activityLogs.length > 0 && (
          <button
            onClick={() => setShowClearModal(true)}
            className="btn-secondary text-danger hover:bg-danger/10 text-sm flex items-center gap-2"
          >
            <Trash size={16} />
            清空日志
          </button>
        )}
      </div>

      <div className="card-pixel overflow-hidden bg-panda-white">
        {activityLogs.length > 0 ? (
          <div className="divide-y divide-border/50">
            {activityLogs.map((log) => (
              <div key={log.id} className="p-4 hover:bg-panda-black/5 transition-colors">
                <div className="flex items-start gap-4">
                  <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                    {actionIcons[log.action] || <AlertCircle size={14} className="text-gray-500" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-panda-black">
                        {actionLabels[log.action] || log.action}
                      </span>
                      <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                        {entityTypeLabels[log.entityType] || log.entityType}
                      </span>
                    </div>
                    {log.details && (
                      <p className="text-sm text-gray-500 mt-1">{log.details}</p>
                    )}
                    <div className="flex items-center gap-1 text-xs text-gray-500 mt-2">
                      <Clock size={12} />
                      <span>{formatDate(log.createdAt)}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-16 flex flex-col items-center justify-center text-gray-600">
            <div className="text-4xl mb-2 opacity-50">🐼</div>
            <p>暂无操作日志</p>
            <p className="text-xs mt-1">系统会自动记录关键操作</p>
          </div>
        )}
        {activityLogsHasMore && (
          <div className="p-4 border-t border-border/50 flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={handleLoadMore}
              disabled={isLoadingMore}
              className="btn-secondary text-sm disabled:opacity-50"
            >
              {isLoadingMore ? '加载中...' : '加载更多'}
            </button>
            <span className="text-xs text-gray-500">
              已显示 {activityLogs.length} / {activityLogsTotal} 条
            </span>
          </div>
        )}
      </div>

      <Modal isOpen={showClearModal} onClose={() => setShowClearModal(false)} title="确认清空">
        <div className="space-y-4">
          <p className="text-gray-600">确定要清空所有操作日志吗？此操作不可恢复。</p>
          <div className="flex justify-end gap-3">
            <button
              onClick={() => setShowClearModal(false)}
              className="btn-secondary"
            >
              取消
            </button>
            <button
              onClick={handleClearLogs}
              className="btn-danger"
            >
              确认清空
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}