import { memo, useState } from 'react';
import { Check, LoaderCircle } from 'lucide-react';
import { formatLocalDate } from '../../lib/dateFilter';
import { Todo } from '../../types';
import { TODO_PRIORITY_CONFIG } from '../../constants/orders';

interface TodoItemProps {
  todo: Todo;
  disabled?: boolean;
  onToggle: (markDone: () => Promise<void>) => Promise<void>;
}

export default memo(function TodoItem({ todo, onToggle, disabled }: TodoItemProps) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const today = formatLocalDate();
  const overdue = todo.dueDate && todo.dueDate < today;
  const priority = TODO_PRIORITY_CONFIG[todo.priority] || TODO_PRIORITY_CONFIG.medium;
  return (
    <button type="button" aria-pressed={done || todo.completed} disabled={disabled || busy || done}
      onClick={async event => {
        const row = event.currentTarget;
        setBusy(true);
        try {
          await onToggle(async () => {
            setDone(true);
            if (!row.isConnected || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
            const exit = row.animate([
              { opacity: 1, transform: 'none', offset: .6 },
              { opacity: 0, transform: 'scale(.94)' },
            ], { duration: 520, easing: 'ease-in' });
            await exit.finished.catch(() => undefined);
          });
        } finally { setBusy(false); }
      }}
      className="agenda-task group w-full flex items-center gap-3 py-3 px-1 text-left hover:bg-gray-50 focus-visible:-outline-offset-2">
      <span className="task-check size-5 grid place-items-center shrink-0 rounded-full border border-gray-400 group-hover:border-panda-black transition-colors">
        {busy && !done ? <LoaderCircle size={14} className="animate-spin" /> : <Check size={13} className="opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity" />}
      </span>
      <span className="flex-1 min-w-0">
        <span className="task-label block text-sm font-medium truncate" title={todo.content}>{todo.content}</span>
        <span className={overdue ? 'text-xs text-danger' : 'text-xs text-gray-500'}>
          {overdue ? '已逾期 · ' : ''}{todo.dueDate === today ? '今天到期' : todo.dueDate || '未设日期'}
        </span>
      </span>
      <span className={'text-xs px-1.5 py-0.5 rounded-md ' + priority.bg + ' ' + priority.text}>{priority.label}优先级</span>
    </button>
  );
});
