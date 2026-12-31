import { Fragment, useLayoutEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { X, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { clsx } from 'clsx';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { useStore } from '../store/useStore';
import { destinations } from './navigation';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

function Navigation({ compact = false, close }: { compact?: boolean; close?: () => void }) {
  const nav = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    const list = nav.current;
    if (!list) return;
    const place = () => {
      const link = list.querySelector<HTMLElement>('[aria-current="page"]');
      if (!link?.offsetHeight) return;
      list.style.setProperty('--active-y', link.offsetTop + 'px');
      list.style.setProperty('--active-h', link.offsetHeight + 'px');
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(list);
    return () => observer.disconnect();
  }, [pathname, compact]);
  const settings = useStore(state => state.settings);
  const name = settings?.displayName || '博主账号';
  return (
    <>
      <div className={clsx('flex items-center h-16 shrink-0 gap-2', compact ? 'justify-center' : 'px-5')}>
        <img src="/app-icon.png" alt={compact ? 'KOLFlow' : ''} width={38} height={38} />
        {!compact && <span className="text-[22px] font-bold tracking-tight">KOLFlow</span>}
        {close && <button type="button" onClick={close} aria-label="关闭侧边栏" className="ml-auto p-2"><X size={20} /></button>}
      </div>
      <nav ref={nav} className={clsx("workspace-nav flex-1 overflow-y-auto overflow-x-hidden px-3 pb-4", compact && "mb-11")} aria-label="主导航">
        {destinations.map(({ section, name, path, icon: Icon }) => (
          <Fragment key={path}>
            {section && (compact
              ? <div className="mx-2 my-4 h-px bg-border" />
              : <div className="text-xs text-gray-500 pl-3 pt-6 pb-2">{section}</div>)}
            <NavLink to={path} onClick={close} aria-label={name} title={compact ? name : undefined}
              className={clsx('nav-item', compact && 'justify-center')}>
              <Icon size={18} strokeWidth={1.8} aria-hidden />
              {!compact && <span>{name}</span>}
            </NavLink>
          </Fragment>
        ))}
      </nav>
      <div className="flex items-center gap-3 p-4 justify-center border-t border-border">
        <div className="size-9 rounded-full bg-bg-tertiary grid place-items-center shrink-0 overflow-hidden font-semibold" title={name}>
          {settings?.avatar ? <img src={settings.avatar} alt="" className="size-full object-cover" /> : name.charAt(0).toUpperCase()}
        </div>
        {!compact && <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold truncate" title={name}>{name}</p>
          <p className="mt-0.5 text-xs text-gray-500">达人商单流</p>
        </div>}
      </div>
    </>
  );
}

export default function Sidebar({ isOpen, onClose, collapsed, onToggleCollapse }: SidebarProps) {
  const drawer = useDialogA11y<HTMLElement>(isOpen, onClose);
  return (
    <>
      <aside ref={drawer} role="dialog" aria-label="导航菜单" aria-modal={isOpen} inert={!isOpen} aria-hidden={!isOpen}
        className={clsx('fixed inset-y-0 left-0 z-40 w-[min(86vw,280px)] bg-white flex flex-col transition-transform duration-200 ease-out md:hidden safe-area-top safe-area-bottom',
          !isOpen && '-translate-x-full')}>
        <Navigation close={onClose} />
      </aside>
      <aside className={clsx('hidden md:flex bg-white flex-col fixed left-0 inset-y-0 z-20 border-r border-border transition-[width] duration-200 overflow-hidden',
        collapsed ? 'w-[72px]' : 'w-[220px]')}>
        <Navigation compact={collapsed} />
        <button type="button" onClick={onToggleCollapse} title={collapsed ? '展开侧边栏' : '折叠侧边栏'}
          className={clsx('order-[-1] text-gray-500 hover:text-primary p-2 rounded-lg hover:bg-bg-tertiary', collapsed ? 'absolute bottom-[80px] self-center' : 'absolute top-4 right-3')}>
          {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
        </button>
      </aside>
    </>
  );
}
