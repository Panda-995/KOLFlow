import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useDialogA11y } from '../hooks/useDialogA11y';

interface DialogLayerProps {
  open: boolean;
  close: () => void;
  title: string;
  children: ReactNode;
  className: string;
  kind?: 'form' | 'confirm' | 'search' | 'sheet';
  busy?: boolean;
}

export default function DialogLayer({ open, close, title, children, className, kind = 'form', busy }: DialogLayerProps) {
  const dialog = useDialogA11y<HTMLDivElement>(open, close, { canClose: () => !busy });
  const backdrop = useRef<HTMLDivElement>(null);
  // 父页面关闭时可能同时清空详情。仅保留最后一次已提交的内容，避免退场时弹窗高度塌陷。
  const lastContent = useRef<ReactNode>(null);
  const [mounted, setMounted] = useState(open);
  useLayoutEffect(() => {
    if (open) {
      lastContent.current = children;
      if (!mounted) setMounted(true);
      return;
    }
    if (!mounted) {
      lastContent.current = null;
      return;
    }
    const animation = backdrop.current?.getAnimations?.().find(a =>
      'animationName' in a && a.animationName === 'veil-out');
    if (!animation) {
      setMounted(false);
      return;
    }
    const finish = () => setMounted(false);
    animation.addEventListener('finish', finish);
    animation.addEventListener('cancel', finish);
    return () => {
      animation.removeEventListener('finish', finish);
      animation.removeEventListener('cancel', finish);
    };
  }, [open, children, mounted]);

  if (!mounted && !open) return null;
  return createPortal(
    <div ref={backdrop} data-modal-backdrop={kind} data-open={open}
      inert={!open} aria-hidden={!open}
      className="dialog-veil fixed inset-0 z-50 px-4"
      onClick={event => { if ((kind === 'search' || kind === 'sheet') && event.target === event.currentTarget) close(); }}>
      <div ref={dialog} role={kind === 'confirm' ? 'alertdialog' : 'dialog'}
        aria-modal={open} aria-label={title} tabIndex={-1}
        className={'dialog-surface bg-white rounded-2xl outline-none w-full ' + className}>
        {open ? children : lastContent.current}
      </div>
    </div>, document.body);
}
