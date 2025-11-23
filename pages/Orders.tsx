import React, { useEffect, useState } from 'react';
import { OrderRecord } from '../types';
import { smmApi } from '../services/smmService';

interface OrdersProps {
  orders: OrderRecord[];
}

const Orders: React.FC<OrdersProps> = ({ orders }) => {
  const [updatedOrders, setUpdatedOrders] = useState<OrderRecord[]>(orders);
  const [loading, setLoading] = useState(false);

  // Check status for all orders on mount
  useEffect(() => {
    const fetchStatuses = async () => {
      if (orders.length === 0) return;
      
      setLoading(true);
      try {
        const ids = orders.map(o => o.id);
        const response = await smmApi.getMultiStatus(ids);
        
        const newOrders = orders.map(order => {
            const statusObj = (response as any)[order.id];
            if (statusObj) {
                return { ...order, status: statusObj.status };
            }
            return order;
        });
        setUpdatedOrders(newOrders);
      } catch (err) {
        console.error("Failed to update statuses", err);
      } finally {
        setLoading(false);
      }
    };

    fetchStatuses();
  }, [orders]);

  const getStatusColor = (status: string | undefined) => {
    switch (status?.toLowerCase()) {
      case 'completed': return 'bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-300';
      case 'processing': return 'bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300';
      case 'pending': return 'bg-yellow-100 dark:bg-yellow-900/50 text-yellow-700 dark:text-yellow-300';
      case 'canceled': return 'bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300';
      case 'partial': return 'bg-orange-100 dark:bg-orange-900/50 text-orange-700 dark:text-orange-300';
      default: return 'bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-400';
    }
  };

  const getStatusText = (status: string | undefined) => {
    switch (status?.toLowerCase()) {
      case 'completed': return 'مكتمل';
      case 'processing': return 'قيد التنفيذ';
      case 'pending': return 'قيد الانتظار';
      case 'canceled': return 'ملغي';
      case 'partial': return 'مكتمل جزئياً';
      case 'inprogress': return 'جاري العمل';
      default: return status || 'غير معروف';
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-800 dark:text-white flex items-center justify-between">
        <span>سجل طلباتي</span>
        {loading && <div className="text-xs font-normal text-rose-500 dark:text-rose-400 flex items-center gap-1"><span className="animate-spin inline-block w-3 h-3 border-2 border-rose-500 rounded-full border-t-transparent"></span> تحديث الحالة</div>}
      </h2>

      {updatedOrders.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-2xl border border-dashed border-rose-100 dark:border-slate-600 transition-colors">
           <i className="bi bi-inbox text-4xl text-rose-200 dark:text-slate-600 mb-2 block"></i>
           <p className="text-gray-500 dark:text-gray-400">لا توجد طلبات سابقة</p>
        </div>
      ) : (
        <div className="grid gap-3">
          {updatedOrders.slice().reverse().map((order) => (
            <div key={order.id} className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-rose-50 dark:border-slate-700 transition-colors">
               <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-2">
                     <span className="text-xs font-mono bg-rose-50 dark:bg-slate-700 px-2 py-1 rounded text-rose-600 dark:text-gray-300">#{order.id}</span>
                     <span className="text-xs text-gray-400 dark:text-gray-500">{order.date}</span>
                  </div>
                  <span className={`text-[10px] px-2 py-1 rounded-full font-bold ${getStatusColor(order.status)}`}>
                    {getStatusText(order.status)}
                  </span>
               </div>
               
               <h4 className="font-bold text-gray-800 dark:text-gray-200 text-sm mb-1">{order.serviceName}</h4>
               <p className="text-xs text-rose-500 dark:text-rose-400 mb-2 truncate max-w-[250px] dir-ltr text-left font-mono">{order.link}</p>
               
               <div className="flex justify-between items-center border-t border-gray-50 dark:border-slate-700 pt-2 mt-2">
                   <div className="text-xs">
                        <span className="text-gray-400 dark:text-gray-500 ml-1">الكمية:</span>
                        <span className="font-bold dark:text-gray-300">{order.quantity.toLocaleString()}</span>
                   </div>
                   <div className="text-xs">
                        <span className="text-gray-400 dark:text-gray-500 ml-1">التكلفة:</span>
                        <span className="font-bold text-rose-600 dark:text-rose-400">{order.charge.toFixed(2)} د.ل</span>
                   </div>
               </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Orders;