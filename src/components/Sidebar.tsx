import React from 'react';
import { 
  LayoutDashboard, 
  Shirt, 
  Package, 
  ClipboardList, 
  Users, 
  CreditCard, 
  Settings,
  Calendar,
  AlertCircle,
  Book,
  Sparkles,
  Trash2
} from 'lucide-react';
import { cn } from '../lib/utils';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const MENU_GROUPS = [
  {
    label: 'Tổng quan',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ]
  },
  {
    label: 'Sản phẩm & Kho',
    items: [
      { id: 'products', label: 'Sản phẩm', icon: Shirt },
      { id: 'accessories', label: 'Phụ kiện', icon: Sparkles },
      { id: 'inventory', label: 'Kho hàng', icon: Package },
    ]
  },
  {
    label: 'Quản lý đơn hàng',
    items: [
      { id: 'rentals', label: 'Đơn thuê', icon: ClipboardList },
      { id: 'offline', label: 'Sổ Offline', icon: Book },
      { id: 'calendar', label: 'Lịch thuê', icon: Calendar },
      { id: 'overdue', label: 'Quá hạn', icon: AlertCircle, badge: 2 },
    ]
  },
  {
    label: 'Khách hàng & Tài chính',
    items: [
      { id: 'customers', label: 'Khách hàng', icon: Users },
      { id: 'payments', label: 'Thanh toán', icon: CreditCard },
    ]
  },
  {
    label: 'Hệ thống',
    items: [
      { id: 'settings', label: 'Cài đặt', icon: Settings },
      { id: 'trash', label: 'Thùng rác', icon: Trash2 },
    ]
  }
];

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col h-screen sticky top-0 overflow-y-auto">
      <div className="p-6">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-pink-500 rounded-xl flex items-center justify-center text-white font-bold text-xl">
            M
          </div>
          <div>
            <h1 className="font-bold text-slate-900 leading-tight">TIỆM NHÀ MỊ</h1>
            <p className="text-xs text-slate-500 font-medium tracking-wider">MANAGEMENT</p>
          </div>
        </div>

        <nav className="space-y-6">
          {MENU_GROUPS.map((group, gIdx) => (
            <div key={gIdx} className="space-y-2">
              <h3 className="px-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{group.label}</h3>
              <div className="space-y-1">
                {group.items.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={cn(
                      "w-full flex items-center justify-between px-4 py-2.5 rounded-xl transition-all duration-200 group",
                      activeTab === item.id 
                        ? "bg-pink-50 text-pink-600 shadow-sm" 
                        : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <item.icon size={18} className={cn(
                        "transition-colors",
                        activeTab === item.id ? "text-pink-600" : "text-slate-400 group-hover:text-slate-600"
                      )} />
                      <span className="font-bold text-sm">{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className="bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                        {item.badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div className="mt-auto p-6 border-t border-slate-100">
        <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50">
          <div className="w-8 h-8 rounded-full bg-pink-100 flex items-center justify-center text-pink-600 font-bold text-xs">
            AM
          </div>
          <div className="overflow-hidden">
            <p className="text-xs font-bold text-slate-900 truncate">Admin Mị</p>
            <p className="text-[10px] text-slate-500 truncate">Chủ tiệm</p>
          </div>
        </div>
      </div>
    </aside>
  );
};
