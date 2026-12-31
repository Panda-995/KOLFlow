import { ReactNode } from 'react';
import DialogLayer from './DialogLayer';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  width?: string;
}

export default function Modal({ isOpen, onClose, title, children, width = 'max-w-md' }: ModalProps) {
  return (
    <DialogLayer open={isOpen} close={onClose} title={title}
      className={width + ' overflow-hidden max-h-[90dvh] flex flex-col'}>
      <div className="dialog-heading flex items-center justify-between px-4 md:px-6 py-4 border-b border-border flex-shrink-0">
        <h2 className="text-base md:text-lg font-bold text-panda-black">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭弹窗"
          className="dialog-close p-2 text-gray-600 hover:text-panda-black hover:bg-panda-black/10 rounded-lg transition-colors"
        >
          <X size={20} />
        </button>
      </div>
      <div className="dialog-fields p-4 md:p-6 overflow-y-auto overscroll-contain">
        {children}
      </div>
    </DialogLayer>
  );
}
