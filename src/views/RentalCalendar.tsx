import React, { useState } from 'react';
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  Clock, 
  Plus, 
  Search,
  Filter,
  MoreVertical,
  User,
  Package
} from 'lucide-react';
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths } from 'date-fns';
import { vi } from 'date-fns/locale';
import { cn, formatCurrency } from '../lib/utils';
import { MOCK_ORDERS } from '../services/mockData';
import { StatusBadge } from '../components/StatusBadge';
import { RentalCreateModal } from '../components/RentalCreateModal';
import { RentalDetailModal } from '../components/RentalDetailModal';
import { RentalOrder } from '../types';

export const RentalCalendar: React.FC = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'Lấy ngay' | 'Đặt trước'>('Đặt trước');
  
  const [selectedOrder, setSelectedOrder] = useState<RentalOrder | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);

  const calendarDays = eachDayOfInterval({
    start: startDate,
    end: endDate,
  });

  const ordersOnSelectedDate = MOCK_ORDERS.filter(order => 
    isSameDay(new Date(order.pickupDate), selectedDate) || 
    isSameDay(new Date(order.returnDate), selectedDate)
  );

  const openModal = (type: 'Lấy ngay' | 'Đặt trước') => {
    setModalType(type);
    setIsModalOpen(true);
  };

  const openDetailModal = (order: RentalOrder) => {
    setSelectedOrder(order);
    setIsDetailModalOpen(true);
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Lịch thuê trang phục</h2>
          <p className="text-slate-500 text-sm">Quản lý lịch đặt trước và theo dõi đơn lấy ngay.</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => openModal('Lấy ngay')}
            className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-medium hover:bg-emerald-700 shadow-sm shadow-emerald-200 flex items-center gap-2 transition-all active:scale-95"
          >
            <Clock size={18} />
            Thuê lấy ngay
          </button>
          <button 
            onClick={() => openModal('Đặt trước')}
            className="px-4 py-2 bg-pink-600 text-white rounded-xl text-sm font-medium hover:bg-pink-700 shadow-sm shadow-pink-200 flex items-center gap-2 transition-all active:scale-95"
          >
            <Plus size={18} />
            Đặt lịch chờ lấy
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Calendar Section */}
        <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
              <CalendarIcon size={20} className="text-pink-500" />
              {format(currentDate, 'MMMM yyyy', { locale: vi })}
            </h3>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setCurrentDate(subMonths(currentDate, 1))}
                className="p-2 hover:bg-slate-50 rounded-xl text-slate-400 transition-colors"
              >
                <ChevronLeft size={20} />
              </button>
              <button 
                onClick={() => setCurrentDate(new Date())}
                className="px-3 py-1 text-xs font-bold text-pink-600 hover:bg-pink-50 rounded-lg transition-colors"
              >
                Hôm nay
              </button>
              <button 
                onClick={() => setCurrentDate(addMonths(currentDate, 1))}
                className="p-2 hover:bg-slate-50 rounded-xl text-slate-400 transition-colors"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-px bg-slate-100 rounded-2xl overflow-hidden border border-slate-100">
            {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(day => (
              <div key={day} className="bg-slate-50 py-3 text-center text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                {day}
              </div>
            ))}
            {calendarDays.map((day, idx) => {
              const isSelected = isSameDay(day, selectedDate);
              const isToday = isSameDay(day, new Date());
              const isCurrentMonth = isSameMonth(day, monthStart);
              const hasOrders = MOCK_ORDERS.some(order => 
                isSameDay(new Date(order.pickupDate), day) || 
                isSameDay(new Date(order.returnDate), day)
              );

              return (
                <button
                  key={idx}
                  onClick={() => setSelectedDate(day)}
                  className={cn(
                    "bg-white h-24 p-2 text-left transition-all relative group hover:z-10",
                    !isCurrentMonth && "bg-slate-50/50 text-slate-300",
                    isSelected && "ring-2 ring-pink-500 z-10"
                  )}
                >
                  <span className={cn(
                    "inline-flex w-7 h-7 items-center justify-center rounded-lg text-xs font-bold",
                    isToday ? "bg-pink-600 text-white shadow-sm shadow-pink-200" : isSelected ? "text-pink-600" : "text-slate-600"
                  )}>
                    {format(day, 'd')}
                  </span>
                  
                  {hasOrders && (
                    <div className="mt-2 space-y-1">
                      <div className="h-1.5 w-full bg-pink-100 rounded-full overflow-hidden">
                        <div className="h-full w-2/3 bg-pink-500"></div>
                      </div>
                      <p className="text-[8px] font-bold text-slate-400 truncate">
                        {MOCK_ORDERS.filter(o => isSameDay(new Date(o.pickupDate), day)).length} đơn lấy
                      </p>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Date Details */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="font-bold text-slate-900">Chi tiết ngày</h3>
                <p className="text-xs text-slate-500 font-medium">{format(selectedDate, 'EEEE, dd/MM/yyyy', { locale: vi })}</p>
              </div>
              <div className="p-2 bg-slate-50 rounded-xl text-slate-400">
                <Clock size={20} />
              </div>
            </div>

            <div className="space-y-4">
              {ordersOnSelectedDate.length === 0 ? (
                <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
                  <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center text-slate-300">
                    <Package size={24} />
                  </div>
                  <p className="text-xs font-medium text-slate-400">Không có lịch thuê trong ngày này</p>
                  <button 
                    onClick={() => openModal('Đặt trước')}
                    className="text-xs font-bold text-pink-600 hover:underline"
                  >
                    Tạo lịch ngay
                  </button>
                </div>
              ) : (
                ordersOnSelectedDate.map(order => (
                  <div 
                    key={order.id} 
                    onClick={() => openDetailModal(order)}
                    className="p-4 bg-slate-50 rounded-2xl border border-transparent hover:border-pink-100 hover:bg-pink-50/30 transition-all group cursor-pointer"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{order.id}</span>
                      <StatusBadge status={order.status} className="scale-75 origin-right" />
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-pink-600 shadow-sm">
                        <User size={14} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{order.customerName}</p>
                        <p className="text-[10px] text-slate-500">
                          {isSameDay(new Date(order.pickupDate), selectedDate) ? 'Lấy đồ' : 'Trả đồ'}
                        </p>
                      </div>
                      <ChevronRight size={16} className="text-slate-300 group-hover:text-pink-500 transition-colors" />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-pink-600 p-6 rounded-3xl text-white shadow-lg shadow-pink-200 relative overflow-hidden group">
            <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700"></div>
            <h4 className="font-bold mb-1">Mẹo nhỏ cho Mị</h4>
            <p className="text-xs text-pink-100 leading-relaxed">
              Luôn kiểm tra tình trạng trang phục trước khi giao cho khách để đảm bảo chất lượng phục vụ tốt nhất nhé!
            </p>
          </div>
        </div>
      </div>

      <RentalCreateModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        initialType={modalType}
      />

      <RentalDetailModal 
        isOpen={isDetailModalOpen} 
        onClose={() => setIsDetailModalOpen(false)} 
        order={selectedOrder}
      />
    </div>
  );
};
