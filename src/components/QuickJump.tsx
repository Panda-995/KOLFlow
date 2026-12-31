import { useEffect, useRef, useState } from 'react';
import DialogLayer from './DialogLayer';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import { actions, destinations } from './navigation';

const commands = [...actions, ...destinations];

export default function QuickJump() {
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(0);
  const show = () => { setSession(n => n + 1); setOpen(true); };
  useKeyboardShortcuts([{ key: 'k', ctrlKey: true, altKey: true, action: show, description: '快速搜索' }]);
  return (
    <>
      <button aria-keyshortcuts="Control+Alt+K" type="button"
        className="inline-flex items-center gap-2 text-sm text-gray-500 rounded-lg p-2 md:w-64 md:px-3 md:bg-bg-secondary hover:bg-gray-100 transition-colors"
        onClick={show}>
        <Search size={17} />
        <span className="sr-only md:not-sr-only">搜索页面和操作</span>
        <kbd className="hidden md:block ml-auto text-[11px] font-sans">Ctrl + Alt + K</kbd>
      </button>
      <DialogLayer open={open} close={() => setOpen(false)} kind="search" title="快速搜索" className="max-w-lg">
        <JumpDialog key={session} close={() => setOpen(false)} />
      </DialogLayer>
    </>
  );
}

function JumpDialog({ close }: { close: () => void }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const selected = useRef<HTMLLIElement>(null);
  const matches = commands.filter(item =>
    [item.name, item.keywords, item.path.split('?')[0]].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  useEffect(() => { selected.current?.scrollIntoView({ block: 'nearest' }); }, [query, index]);
  const go = (path: string) => {
    close();
    navigate(path);
  };
  return (
    <>
      <div className="flex gap-3 items-center pl-4 pr-2 border-b border-border">
        <Search size={18} className="text-gray-500" />
        <input role="combobox" autoComplete="off" aria-label="搜索页面和操作" aria-controls="jump-list" aria-expanded="true"
          aria-activedescendant={matches.length ? 'jump-' + index : undefined}
          placeholder="搜索页面和操作" className="flex-1 min-w-0 py-4 outline-none"
          value={query} onChange={e => { setQuery(e.target.value); setIndex(0); }}
          onKeyDown={e => {
            if (e.nativeEvent.isComposing || !matches.length) return;
            if (e.key === 'Enter') go(matches[index].path);
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              setIndex((index + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length);
            }
          }} />
        <button type="button" aria-label="关闭搜索" onClick={close} className="p-2"><X size={18} /></button>
      </div>
      <ul role="listbox" id="jump-list" aria-label="页面和操作" className="p-2 max-h-[48dvh] overflow-auto">
        {matches.map(({ name, icon: Icon, path, shortcut }, i) => (
          <li key={path} role="option" aria-selected={index === i} id={'jump-' + i}
            ref={index === i ? selected : undefined}
            className="flex items-center gap-3 p-3 text-sm rounded-lg cursor-pointer hover:bg-gray-100 aria-selected:bg-bg-tertiary aria-selected:font-semibold"
            onClick={() => go(path)}>
            <Icon size={16} />{name}
            {shortcut && <kbd className="ml-auto text-xs text-gray-500 font-sans">{shortcut}</kbd>}
            {index === i && !shortcut && <ArrowUpRight className="ml-auto" size={16} />}
          </li>
        ))}
      </ul>
      {!matches.length && <p role="status" className="pb-6 text-center text-gray-500 text-sm">没有匹配的页面或操作</p>}
    </>
  );
}
