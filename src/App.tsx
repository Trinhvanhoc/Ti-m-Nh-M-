/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './views/Dashboard';
import { RentalList } from './views/RentalList';
import { ProductList } from './views/ProductList';
import { InventoryList } from './views/InventoryList';
import { PaymentList } from './views/PaymentList';
import { RentalCalendar } from './views/RentalCalendar';
import { CustomerList } from './views/CustomerList';
import { OverdueList } from './views/OverdueList';
import { RecycleBin } from './views/RecycleBin';
import { Settings as SettingsView } from './views/Settings';
import { Bell, Search, User, LogOut, Loader2, Cloud, ShieldCheck, AlertTriangle, Database } from 'lucide-react';
import { auth, logout } from './services/firebase';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { Login } from './components/Login';
import { startAppSync, stopAppSync, DATA_CHANGE_EVENT, getQuotaExceeded } from './services/mockData';
import { cn } from './lib/utils';

const OWNER_EMAIL = 'trinhhoc279abc1@gmail.com';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isUnauthorized, setIsUnauthorized] = useState(false);
  const [quotaExceeded, setQuotaExceeded] = useState(getQuotaExceeded());

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const handleDataChange = () => setQuotaExceeded(getQuotaExceeded());

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener(DATA_CHANGE_EVENT, handleDataChange);

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser && currentUser.email !== OWNER_EMAIL) {
        setIsUnauthorized(true);
        setUser(null);
        setLoading(false);
        logout();
        return;
      }

      setIsUnauthorized(false);
      setUser(currentUser);
      setLoading(false);
      if (currentUser) {
        startAppSync();
      } else {
        stopAppSync();
      }
    });
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener(DATA_CHANGE_EVENT, handleDataChange);
      unsubscribe();
      stopAppSync();
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 size={40} className="animate-spin text-pink-500" />
          <p className="text-slate-500 font-bold animate-pulse">Đang kết nối hệ thống...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Login isUnauthorized={isUnauthorized} />;
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'rentals':
        return <RentalList />;
      case 'products':
        return <ProductList />;
      case 'inventory':
        return <InventoryList />;
      case 'calendar':
        return <RentalCalendar />;
      case 'customers':
        return <CustomerList />;
      case 'overdue':
        return <OverdueList />;
      case 'payments':
        return <PaymentList />;
      case 'trash':
        return <RecycleBin />;
      case 'settings':
        return <SettingsView />;
      default:
        return (
          <div className="flex flex-col items-center justify-center h-[60vh] text-slate-400">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-4">
              <Settings size={40} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-1">Tính năng đang phát triển</h3>
            <p className="text-sm">Trang {activeTab} sẽ sớm được cập nhật.</p>
          </div>
        );
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50 font-sans text-slate-900">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <main className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-4 flex-1 max-w-xl">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" 
                placeholder="Tìm kiếm nhanh..." 
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all"
              />
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className={cn(
              "hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all",
              isOnline ? "bg-emerald-50 text-emerald-600 border-emerald-100" : "bg-orange-50 text-orange-600 border-orange-100"
            )}>
              {isOnline ? (
                <>
                  <ShieldCheck size={14} className="animate-pulse" />
                  <span className="text-[10px] font-black uppercase tracking-wider">Hệ thống Trực tuyến</span>
                </>
              ) : (
                <>
                  <AlertTriangle size={14} className="animate-bounce" />
                  <span className="text-[10px] font-black uppercase tracking-wider">Chế độ Ngoại tuyến</span>
                </>
              )}
            </div>
            {isOnline && !quotaExceeded && (
              <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-full border border-blue-100 animate-in fade-in transition-all">
                <Cloud size={14} />
                <span className="text-[10px] font-black uppercase tracking-wider">Cloud Connected</span>
              </div>
            )}

            {isOnline && quotaExceeded && (
              <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-amber-50 text-amber-600 rounded-full border border-amber-100 animate-in fade-in transition-all">
                <AlertTriangle size={14} />
                <span className="text-[10px] font-black uppercase tracking-wider">Cloud Paused (Quota)</span>
              </div>
            )}
            
            {(!isOnline || quotaExceeded) && (
              <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-slate-50 text-slate-500 rounded-full border border-slate-100">
                <Database size={14} />
                <span className="text-[10px] font-black uppercase tracking-wider">LocalDB Active</span>
              </div>
            )}
            
            <button className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition-all relative">
              <Bell size={20} />
              <span className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full border-2 border-white"></span>
            </button>
            <div className="h-8 w-px bg-slate-200 mx-2"></div>
            <div className="flex items-center gap-3 group relative">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-bold text-slate-900 group-hover:text-pink-600 transition-colors">
                  {user.displayName || 'Người dùng'}
                </p>
                <p className="text-[10px] text-slate-500 truncate max-w-[150px]">{user.email}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-pink-100 overflow-hidden flex items-center justify-center text-pink-600">
                {user.photoURL ? (
                  <img src={user.photoURL} alt="avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <User size={20} />
                )}
              </div>
              
              {/* Logout Tooltip/Button */}
              <button 
                onClick={() => logout()}
                className="absolute -bottom-12 right-0 bg-white border border-slate-200 px-4 py-2 rounded-xl text-xs font-bold text-rose-500 shadow-xl opacity-0 group-hover:opacity-100 transition-all hover:bg-rose-50 flex items-center gap-2"
              >
                <LogOut size={14} />
                Đăng xuất
              </button>
            </div>
          </div>
        </header>

        <div className="p-8 max-w-7xl mx-auto w-full">
          {renderContent()}
        </div>
      </main>
    </div>
  );
}

const Settings = ({ size, className }: { size: number, className?: string }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>
  </svg>
);
