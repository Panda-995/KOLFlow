import { useState } from 'react';
import DialogLayer from './DialogLayer';
import { AlertTriangle } from 'lucide-react';
import { clsx } from 'clsx';

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'danger' | 'warning' | 'info';
}

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = '确认删除',
  cancelText = '取消',
  type = 'danger'
}: ConfirmDialogProps) {
  const [isConfirming, setIsConfirming] = useState(false);
  const typeStyles = {
    danger: {
      icon: 'text-danger bg-danger/10',
      button: 'bg-danger hover:bg-danger/90 text-white'
    },
    warning: {
      icon: 'text-warning bg-warning/10',
      button: 'bg-warning hover:bg-warning/90 text-white'
    },
    info: {
      icon: 'text-info bg-info/10',
      button: 'bg-info hover:bg-info/90 text-white'
    }
  };

  const style = typeStyles[type];

  const handleConfirm = async () => {
    if (isConfirming) return;

    setIsConfirming(true);
    try {
      await onConfirm();
      onClose();
    } catch (error) {
      console.error('Confirm action failed:', error);
    } finally {
      setIsConfirming(false);
    }
  };

  return (
    <DialogLayer open={isOpen} close={onClose} title={title} kind="confirm" busy={isConfirming}
      className="max-w-sm max-h-[90dvh] overflow-auto">
      <div className="p-4 md:p-6">
        <div className="flex items-start gap-3 md:gap-4 mb-4">
          <div className={clsx('confirm-symbol w-10 h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center flex-shrink-0', style.icon)}>
            <AlertTriangle size={20} className="md:w-6 md:h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-base md:text-lg font-bold text-panda-black">{title}</h3>
            <p className="text-sm text-gray-500 mt-2 leading-relaxed break-words">{message}</p>
          </div>
        </div>

        <div className="flex justify-end gap-2 md:gap-3 mt-4 md:mt-6">
          <button
            type="button"
            onClick={onClose}
            disabled={isConfirming}
            className="btn-secondary px-3 md:px-4 py-2 text-xs md:text-sm"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isConfirming}
            className={clsx('px-3 md:px-4 py-2 text-xs md:text-sm font-medium rounded-xl border transition-colors disabled:opacity-60 disabled:cursor-not-allowed', style.button)}
          >
            {isConfirming ? '处理中...' : confirmText}
          </button>
        </div>
      </div>
    </DialogLayer>
  );
}
