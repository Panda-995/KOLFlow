import { getOrderProducts, hasOrderProducts } from '../../lib/orderProducts';
import { memo, useEffect, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { Edit2, Trash2, ChevronDown, CalendarDays } from 'lucide-react';
import { Order, OrderStatus } from '../../types';
import { ORDER_STATUS_MAP, ORDER_TYPE_MAP } from '../../constants/orders';

const statusMap = ORDER_STATUS_MAP;
const typeMap = ORDER_TYPE_MAP;

interface OrderCardProps {
  order: Order;
  onDelete: () => void;
  onStatusChange: (status: OrderStatus) => void;
  onEdit: () => void;
  onView: () => void;
  statusChangeWarning?: string | null;
}

export default memo(function OrderCard({ order, onDelete, onStatusChange, onEdit, onView, statusChangeWarning }: OrderCardProps) {
  const statusInfo = statusMap[order.status] || statusMap.in_progress;
  const typeInfo = typeMap[order.type] || typeMap.paid;
  const [showStatusMenu, setShowStatusMenu] = useState(false);
  const statusMenuRef = useRef<HTMLDivElement | null>(null);
  const statusMenuTriggerRef = useRef<HTMLButtonElement | null>(null);

  // 交互统一：与全局弹窗一致——点击菜单外关闭、Esc 关闭
  useEffect(() => {
    if (!showStatusMenu) return;
    const onPointerDown = (event: MouseEvent) => {
      if (statusMenuRef.current && !statusMenuRef.current.contains(event.target as Node)) {
        setShowStatusMenu(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowStatusMenu(false);
        // 关闭后焦点回送触发器，键盘用户不丢位置
        statusMenuTriggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [showStatusMenu]);

  const products = getOrderProducts(order);
  const exchange = order.type === 'product_exchange';
  const amount = order.type === 'ecard' ? order.productValue : order.actualAmount;

  return (
    <article data-status={order.status} className={clsx('card order-card relative p-4 transition-shadow', showStatusMenu && 'z-20')}>
      <button type="button" aria-label={`查看商单 ${order.title}`} onClick={onView}
        className="absolute inset-0 rounded-2xl cursor-pointer" />
      <div className="relative pointer-events-none">
        <div className="flex gap-2 items-center justify-between mb-3">
          <span className="text-xs font-mono text-gray-500 truncate" title={order.orderNo}>
            {order.orderNo.length > 18 ? '#' + order.orderNo.slice(-10) : order.orderNo}
          </span>
          <div className="pointer-events-auto flex items-center gap-1 ml-auto shrink-0">
            <div className="relative" ref={statusMenuRef}>
              <button
                ref={statusMenuTriggerRef}
                type="button"
                onClick={() => setShowStatusMenu(!showStatusMenu)}
                aria-haspopup="menu"
                aria-expanded={showStatusMenu}
                aria-label={`修改商单状态，当前${statusInfo.label}`}
                className={clsx("status-badge flex items-center gap-2 text-xs border-transparent py-1.5 px-2", statusInfo.color)}
              >
                <span className="size-1.5 bg-current rounded-full" /> {statusInfo.label}
                <ChevronDown size={10} />
              </button>
              {showStatusMenu && (
                <div role="menu" aria-label="商单状态" className="absolute right-0 top-full mt-1 p-1 dropdown-panel z-10 min-w-[154px] max-w-[min(240px,70vw)] overflow-hidden">
                  {Object.entries(statusMap).map(([key, value]) => (
                    <button
                      key={key}
                      type="button"
                      role="menuitemradio"
                      aria-checked={order.status === key}
                      onClick={() => { onStatusChange(key as OrderStatus); setShowStatusMenu(false); }}
                      className={clsx(
                        "w-full px-3 py-2 text-left text-xs flex items-center gap-2 rounded-lg transition-colors",
                        order.status === key
                          ? "bg-panda-black text-panda-white font-bold"
                          : "hover:bg-panda-black/10"
                      )}
                    >
                      <span className="size-1.5 bg-current rounded-full" /> {value.label}
                    </button>
                  ))}
                  {statusChangeWarning && (
                    <p className="px-3 py-2 text-[10px] leading-relaxed text-warning bg-warning/5 border-t border-border/50">
                      {statusChangeWarning}
                    </p>
                  )}
                </div>
              )}
            </div>
            <div className="flex items-center">
              <button type="button" onClick={onEdit} aria-label={`编辑商单 ${order.title}`} className="p-2 text-gray-600 hover:text-panda-black hover:bg-gray-100 rounded-lg transition-colors" title="编辑">
                <Edit2 size={14} />
              </button>
              <button type="button" onClick={onDelete} aria-label={`删除商单 ${order.title}`} className="p-2 text-gray-500 hover:bg-red-50 hover:text-danger rounded-lg transition-colors" title="删除">
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="order-monogram" aria-hidden="true">{(order.brandName || order.title).slice(0, 1)}</span>
          <div className="min-w-0">
            <h3 className="font-semibold text-base truncate" title={order.title}>{order.title}</h3>
            <div className="mt-1 flex items-center gap-2 text-xs text-gray-500">
              <span className="truncate">{order.brandName || '未知品牌'}</span>
              <span aria-hidden>·</span><span className="shrink-0">{typeInfo.label}</span>
            </div>
          </div>
        </div>
        <dl className="flex flex-wrap items-center justify-between gap-3 my-4 text-xs text-gray-500">
          <div>
            <dt>{exchange ? '产品' : order.type === 'ecard' ? '面值' : '金额'}</dt>
            <dd className="mt-0.5 text-primary text-lg font-semibold [overflow-wrap:anywhere]">
              {exchange ? products.map(p => p.productName).join('、') || '-' : amount ? '¥' + amount.toLocaleString() : '—'}
            </dd>
          </div>
          {hasOrderProducts(order.type) && <div>
            <dt>产品价值（{products.length}件）</dt>
            <dd className="mt-1 text-primary text-sm font-semibold [overflow-wrap:anywhere]">¥{(order.productValue || 0).toLocaleString()}</dd>
          </div>}
        </dl>
        <div className="flex flex-wrap gap-2 items-center justify-between border-t border-border/80 pt-3 text-xs text-gray-600">
          <div className="flex flex-wrap gap-1">
            {order.platforms?.slice(0, 3).map(p => (
              <span key={p} className="bg-bg-secondary px-2 py-1 rounded-md [overflow-wrap:anywhere]">{p}</span>
            ))}
            {order.platforms?.length > 3 && <span>+{order.platforms.length - 3}</span>}
          </div>
          <span className="inline-flex items-center gap-1"><CalendarDays size={13} />交稿 {order.submitDate || '未设日期'}</span>
        </div>
      </div>
    </article>
  );
});