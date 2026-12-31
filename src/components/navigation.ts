import {
  LayoutDashboard, Package, Receipt, SquareCheckBig, Users, ChartNoAxesCombined,
  Settings, FileText, Archive, CalendarDays, PackagePlus, ListPlus, ReceiptText, UserPlus
} from 'lucide-react';

export const destinations = [
  { name: '仪表盘', path: '/', icon: LayoutDashboard, section: '工作台' },
  { name: '商单', path: '/orders', icon: Package },
  { name: '账单', path: '/billing', icon: Receipt },
  { name: 'Todo', path: '/todos', icon: SquareCheckBig, keywords: '待办 任务 日历' },
  { name: '品牌', path: '/brands', icon: Users, section: '资源与数据' },
  { name: '资产库', path: '/assets', icon: Archive },
  { name: '统计', path: '/analytics', icon: ChartNoAxesCombined },
  { name: '日志', path: '/logs', icon: FileText, section: '系统' },
  { name: '设置', path: '/settings', icon: Settings, shortcut: 'Ctrl+Alt+S' },
];

export const actions = [
  { name: '新建商单', icon: PackagePlus, path: '/orders?new=1', shortcut: 'Ctrl+Alt+N' },
  { name: '添加待办', icon: ListPlus, path: '/todos?tab=list&new=1', shortcut: 'Ctrl+Alt+T', keywords: '新建任务' },
  { name: '查看日历', icon: CalendarDays, path: '/todos?tab=calendar' },
  { name: '财务入账', icon: ReceiptText, path: '/billing?new=1', keywords: '新建账单' },
  { name: '新建品牌', icon: UserPlus, path: '/brands?new=1', shortcut: 'Ctrl+Alt+B' },
];
