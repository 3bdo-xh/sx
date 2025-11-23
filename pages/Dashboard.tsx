import React, { useState, useMemo, useEffect } from 'react';
import { SmmService, UserSettings } from '../types';
import { smmApi } from '../services/smmService';

interface DashboardProps {
  settings: UserSettings;
  onOrderPlaced: (orderId: string, serviceName: string, link: string, quantity: number, chargeLyd: number) => void;
  balanceUSD: number | null;
  refreshBalance: () => void;
}

// Unified Result Type
interface OrderResult {
    type: 'success' | 'error';
    title: string;
    message: string;
    details?: {
        orderId?: string;
        serviceName?: string;
        qty?: number;
        price?: number;
    };
}

const Dashboard: React.FC<DashboardProps> = ({ settings, onOrderPlaced, balanceUSD, refreshBalance }) => {
  const [services, setServices] = useState<SmmService[]>([]);
  const [loadingServices, setLoadingServices] = useState(false);
  const [errorLoading, setErrorLoading] = useState<string | null>(null);
  
  // Wizard State
  const [step, setStep] = useState<number>(1);

  // Form State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedServiceId, setSelectedServiceId] = useState<string>('');
  const [link, setLink] = useState('');
  const [quantity, setQuantity] = useState<number | ''>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // UI States
  const [notification, setNotification] = useState<{msg: string, type: 'success' | 'error'} | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  
  // Pagination State
  const [displayLimit, setDisplayLimit] = useState(20);

  // Result Modal State (Success OR Error)
  const [orderResult, setOrderResult] = useState<OrderResult | null>(null);

  useEffect(() => {
    loadServices();
  }, []);

  // Auto-dismiss toast notification (for validation only)
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => {
        setNotification(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  // Reset pagination when filtering changes
  useEffect(() => {
    setDisplayLimit(20);
  }, [searchTerm, selectedCategory]);

  const loadServices = () => {
    setLoadingServices(true);
    setErrorLoading(null);
    smmApi.getServices()
      .then(data => {
        if (Array.isArray(data)) {
            setServices(data);
        } else {
            throw new Error("تنسيق البيانات غير صحيح");
        }
      })
      .catch(err => {
        console.error("Failed to load services", err);
        setErrorLoading('تعذر الاتصال بالخادم. يرجى التحقق من الإنترنت أو المحاولة لاحقاً.');
      })
      .finally(() => setLoadingServices(false));
  };

  // Filter categories based on settings
  const categories = useMemo(() => {
    const allCats = Array.from(new Set(services.map(s => s.category)));
    if (settings.visibleCategories.length === 0) return allCats;
    return allCats.filter(c => settings.visibleCategories.includes(c));
  }, [services, settings.visibleCategories]);

  // Filter services by category OR Search Term
  const activeServices = useMemo(() => {
    let pool = services;

    if (settings.visibleCategories.length > 0) {
      pool = pool.filter(s => settings.visibleCategories.includes(s.category));
    }

    if (searchTerm.trim()) {
      const lowerTerm = searchTerm.toLowerCase();
      return pool.filter(s => 
        s.name.toLowerCase().includes(lowerTerm) || 
        s.category.toLowerCase().includes(lowerTerm) || 
        String(s.service).includes(lowerTerm)
      );
    }

    return pool.filter(s => s.category === selectedCategory);
  }, [selectedCategory, services, searchTerm, settings.visibleCategories]);

  // FIX: Robustly find service by converting both IDs to String
  const selectedService = useMemo(() => {
    return services.find(s => String(s.service) === String(selectedServiceId));
  }, [selectedServiceId, services]);

  // Calculate Price
  const priceLyd = useMemo(() => {
    if (!selectedService || !quantity) return 0;
    const qtyNum = typeof quantity === 'number' ? quantity : 0;
    const ratePer1000Usd = parseFloat(selectedService.rate);
    const costUsd = (ratePer1000Usd * qtyNum) / 1000;
    return costUsd * settings.exchangeRate;
  }, [selectedService, quantity, settings.exchangeRate]);

  // Validation Check
  const isQuantityValid = useMemo(() => {
     if (!selectedService || quantity === '') return true; // Don't show error if empty
     const qty = typeof quantity === 'number' ? quantity : 0;
     return qty >= parseInt(selectedService.min) && qty <= parseInt(selectedService.max);
  }, [quantity, selectedService]);

  const handleNextStep = () => {
    if (selectedServiceId && selectedService) {
      setNotification(null);
      setStep(2);
    } else if (selectedServiceId) {
       console.error("Service ID selected but object not found in list");
       setNotification({ msg: 'حدث خطأ في تحميل بيانات الخدمة، يرجى تحديث الصفحة', type: 'error' });
    }
  };

  const handleBackStep = () => {
    setNotification(null);
    setShowConfirmModal(false);
    setStep(1);
  };

  const handleLoadMore = () => {
    setDisplayLimit(prev => prev + 20);
  };

  // Step 1: Validate inputs and show Confirmation Modal
  const handlePreSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedService) return;

    const qtyNum = typeof quantity === 'number' ? quantity : 0;

    if (qtyNum < parseInt(selectedService.min) || qtyNum > parseInt(selectedService.max)) {
        setNotification({ msg: `الكمية يجب أن تكون بين ${selectedService.min} و ${selectedService.max}`, type: 'error' });
        return;
    }

    if (!link.trim()) {
        setNotification({ msg: `يرجى إدخال الرابط بشكل صحيح`, type: 'error' });
        return;
    }

    setShowConfirmModal(true);
  };

  // Step 2: Actually send to API
  const confirmOrder = async () => {
    if (!selectedService) return;
    
    setShowConfirmModal(false);
    setIsSubmitting(true);
    setNotification(null);

    try {
      const qtyNum = typeof quantity === 'number' ? quantity : 0;
      // Convert ID to string for API call if needed
      const res = await smmApi.addOrder(String(selectedService.service), link, qtyNum);
      
      if (res.error) {
        throw new Error(res.error);
      }

      onOrderPlaced(String(res.order), selectedService.name, link, qtyNum, priceLyd);
      
      // SHOW SUCCESS MODAL
      setOrderResult({
          type: 'success',
          title: 'تم بنجاح!',
          message: 'تم استلام طلبك وهو قيد المعالجة',
          details: {
              orderId: String(res.order),
              serviceName: selectedService.name,
              qty: qtyNum,
              price: priceLyd
          }
      });
      
      // Reset form and go back to start
      setLink('');
      setQuantity('');
      setStep(1); 
      refreshBalance();

    } catch (err: any) {
      // SHOW ERROR MODAL
      setOrderResult({
          type: 'error',
          title: 'فشلت العملية',
          message: err.message || 'حدث خطأ غير متوقع أثناء إرسال الطلب'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 relative">
        
      {/* Toast Notification (Validation Errors Only) */}
      <div className={`fixed top-4 left-4 right-4 z-[100] transition-all duration-500 transform ${notification ? 'translate-y-0 opacity-100' : '-translate-y-20 opacity-0 pointer-events-none'}`}>
          {notification && (
            <div className={`mx-auto max-w-sm rounded-2xl shadow-2xl p-4 flex items-center gap-3 border ${
                notification.type === 'success' 
                ? 'bg-white dark:bg-slate-800 border-green-500 text-green-600 animate-[popIn_0.5s_ease-out]' 
                : 'bg-white dark:bg-slate-800 border-red-500 text-red-600'
            }`}>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${notification.type === 'success' ? 'bg-green-100' : 'bg-red-100'}`}>
                    <i className={`bi text-xl ${notification.type === 'success' ? 'bi-check-lg' : 'bi-x-lg'}`}></i>
                </div>
                <div className="flex-1">
                    <h4 className="font-bold text-sm text-gray-800 dark:text-white">{notification.type === 'success' ? 'تمت العملية' : 'تنبيه'}</h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{notification.msg}</p>
                    {/* Branding in Toast */}
                    <div className="flex items-center gap-1 mt-1 opacity-60 dir-ltr justify-end">
                        <span className="text-[9px] font-bold text-gray-400">morv store</span>
                        <i className="bi bi-patch-check-fill text-[9px] text-blue-500"></i>
                    </div>
                </div>
            </div>
          )}
      </div>

      {/* UNIFIED RESULT MODAL (Success OR Error) */}
      {orderResult && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-fade-in">
             <div className="bg-white dark:bg-slate-800 w-full max-w-md rounded-3xl p-6 shadow-2xl transform transition-all animate-[popIn_0.4s_cubic-bezier(0.175,0.885,0.32,1.275)] relative overflow-hidden">
                
                {/* Header Gradient */}
                <div className={`absolute top-0 left-0 w-full h-2 bg-gradient-to-r ${orderResult.type === 'success' ? 'from-green-400 to-emerald-600' : 'from-red-400 to-pink-600'}`}></div>
                
                <div className="text-center mb-6 pt-4">
                    <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg ${orderResult.type === 'success' ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 shadow-green-100 dark:shadow-none' : 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 shadow-red-100 dark:shadow-none'}`}>
                        <i className={`bi text-4xl ${orderResult.type === 'success' ? 'bi-check-lg' : 'bi-x-lg'}`}></i>
                    </div>
                    <h3 className="text-2xl font-black text-gray-800 dark:text-white mb-1">{orderResult.title}</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{orderResult.message}</p>
                </div>

                {/* Details Section (Only for success) */}
                {orderResult.type === 'success' && orderResult.details && (
                    <div className="bg-rose-50 dark:bg-slate-700/50 rounded-2xl p-5 space-y-3 mb-6 border border-rose-100 dark:border-slate-600 relative">
                        {/* Dashed line effect like a receipt */}
                        <div className="absolute -left-2 top-1/2 w-4 h-4 bg-white dark:bg-slate-800 rounded-full"></div>
                        <div className="absolute -right-2 top-1/2 w-4 h-4 bg-white dark:bg-slate-800 rounded-full"></div>

                        <div className="flex justify-between items-center text-sm pb-3 border-b border-dashed border-rose-300 dark:border-slate-500">
                            <span className="text-gray-500 dark:text-gray-400">رقم الطلب</span>
                            <span className="font-mono font-bold text-gray-800 dark:text-white text-lg">#{orderResult.details.orderId}</span>
                        </div>
                        
                        <div className="space-y-2 pt-1">
                            <div className="flex justify-between text-xs">
                                <span className="text-gray-500 dark:text-gray-400">الخدمة:</span>
                                <span className="font-bold text-gray-800 dark:text-white truncate w-32 text-left">{orderResult.details.serviceName}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                                <span className="text-gray-500 dark:text-gray-400">الكمية:</span>
                                <span className="font-bold text-gray-800 dark:text-white">{orderResult.details.qty?.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                                <span className="text-gray-500 dark:text-gray-400">الخصم من الرصيد:</span>
                                <span className="font-bold text-rose-600 dark:text-rose-400">{orderResult.details.price?.toFixed(2)} د.ل</span>
                            </div>
                        </div>
                    </div>
                )}

                <button 
                    onClick={() => setOrderResult(null)}
                    className={`w-full py-3.5 rounded-xl font-bold text-white transition-colors ${orderResult.type === 'success' ? 'bg-gray-900 dark:bg-slate-600 hover:bg-gray-800' : 'bg-red-600 hover:bg-red-700'}`}
                >
                    إغلاق
                </button>
                
                {/* Branding in Modal */}
                <div className="mt-4 flex items-center justify-center gap-1 opacity-70">
                     <span className="text-[10px] font-bold text-gray-400 font-sans">morv store</span>
                     <i className="bi bi-patch-check-fill text-[10px] text-blue-500"></i>
                </div>
             </div>
        </div>
      )}

      {/* Confirmation Modal Overlay */}
      {showConfirmModal && selectedService && (
        <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
             <div className="bg-white dark:bg-slate-800 w-full max-w-md rounded-3xl p-6 shadow-2xl transform transition-all animate-[slideUp_0.3s_ease-out]">
                <div className="text-center mb-6">
                    <div className="w-16 h-16 bg-rose-100 dark:bg-rose-900/30 rounded-full flex items-center justify-center mx-auto mb-4 text-rose-600 dark:text-rose-400">
                        <i className="bi bi-cart-check-fill text-3xl"></i>
                    </div>
                    <h3 className="text-xl font-bold text-gray-800 dark:text-white">تأكيد الطلب</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">يرجى مراجعة تفاصيل الطلب قبل التأكيد</p>
                </div>

                <div className="bg-rose-50 dark:bg-slate-700/50 rounded-2xl p-4 space-y-3 mb-6 border border-rose-100 dark:border-slate-700">
                    <div className="flex justify-between text-sm">
                        <span className="text-gray-500 dark:text-gray-400">الخدمة:</span>
                        <span className="font-bold text-gray-800 dark:text-white text-left truncate w-40">{selectedService.name}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-gray-500 dark:text-gray-400">الكمية:</span>
                        <span className="font-bold text-gray-800 dark:text-white">{quantity?.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-gray-500 dark:text-gray-400">السعر الإجمالي:</span>
                        <span className="font-bold text-rose-600 dark:text-rose-400 text-lg">{priceLyd.toFixed(2)} د.ل</span>
                    </div>
                    <div className="pt-2 border-t border-rose-200 dark:border-slate-600">
                         <span className="block text-xs text-gray-500 dark:text-gray-400 mb-1">الرابط:</span>
                         <p className="text-xs font-mono text-rose-500 break-all dir-ltr text-left bg-white dark:bg-slate-800 p-2 rounded border border-rose-100 dark:border-slate-600">{link}</p>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <button 
                        onClick={() => setShowConfirmModal(false)}
                        className="py-3 rounded-xl font-bold text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-slate-700 hover:bg-gray-200"
                    >
                        إلغاء
                    </button>
                    <button 
                        onClick={confirmOrder}
                        className="py-3 rounded-xl font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-lg shadow-rose-200 dark:shadow-none transition-colors"
                    >
                        تأكيد وإرسال
                    </button>
                </div>
             </div>
        </div>
      )}

      {/* Balance Card */}
      <div className="bg-gradient-to-r from-rose-400 via-pink-500 to-rose-500 dark:from-rose-600 dark:via-pink-700 dark:to-rose-800 rounded-3xl p-6 text-white shadow-xl shadow-rose-200 dark:shadow-none relative overflow-hidden transition-transform hover:scale-[1.01] duration-300">
         <div className="absolute -left-10 -top-10 w-48 h-48 bg-white opacity-20 rounded-full blur-3xl"></div>
         <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-white opacity-20 rounded-full blur-3xl"></div>
         
         <div className="relative z-10 flex justify-between items-center">
            <div>
                <p className="text-rose-100 mb-1 text-sm font-medium flex items-center gap-2">
                    <i className="bi bi-wallet2"></i>
                    رصيدك الحالي
                </p>
                <h2 className="text-4xl font-black tracking-tight drop-shadow-sm">
                    {balanceUSD !== null ? (balanceUSD * settings.exchangeRate).toFixed(2) : '...'} 
                    <span className="text-lg font-bold mr-2 text-rose-100">د.ل</span>
                </h2>
                <p className="text-xs text-rose-200 mt-2 font-mono bg-black/10 inline-block px-2 py-1 rounded border border-white/10" dir="ltr">
                  ${balanceUSD !== null ? balanceUSD : '0.00'} USD
                </p>
            </div>
            <div className="bg-white/20 p-4 rounded-2xl backdrop-blur-md shadow-inner border border-white/20">
                <i className="bi bi-credit-card-2-front-fill text-3xl text-white"></i>
            </div>
         </div>
      </div>

      {/* Main Wizard Card */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-rose-100 dark:border-slate-700 relative overflow-hidden transition-colors duration-300">
        
        {/* Header & Progress Bar */}
        <div className="p-6 pb-0">
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
                    <span className="bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 p-2 rounded-lg">
                        <i className={`bi ${step === 1 ? 'bi-search' : 'bi-sliders'}`}></i>
                    </span>
                    {step === 1 ? 'اختيار الخدمة' : 'تفاصيل الطلب'}
                </h3>
                <span className="text-xs font-bold text-rose-500 bg-rose-50 dark:bg-rose-900/20 px-3 py-1 rounded-full border border-rose-100 dark:border-rose-900/30">
                    خطوة {step} من 2
                </span>
            </div>
            {/* Progress Bar */}
            <div className="h-1.5 w-full bg-gray-100 dark:bg-slate-700 rounded-full overflow-hidden">
                <div 
                    className="h-full bg-rose-500 transition-all duration-500 ease-out"
                    style={{ width: step === 1 ? '50%' : '100%' }}
                ></div>
            </div>
        </div>

        <div className="p-6">
            {loadingServices ? (
                <div className="flex flex-col items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-10 w-10 border-4 border-rose-100 border-t-rose-500 mb-4"></div>
                    <p className="text-gray-400 dark:text-gray-500 text-sm">جاري تحميل الخدمات...</p>
                </div>
            ) : errorLoading ? (
                <div className="text-center py-8">
                    <i className="bi bi-wifi-off text-3xl text-gray-300 dark:text-slate-600 mb-3 block"></i>
                    <p className="text-red-500 text-sm mb-4">{errorLoading}</p>
                    <button onClick={loadServices} className="text-rose-600 dark:text-rose-400 text-sm font-bold underline">إعادة المحاولة</button>
                </div>
            ) : (
                <>
                    {/* STEP 1: SERVICE SELECTION */}
                    {step === 1 && (
                        <div className="space-y-5 animate-fade-in">
                            
                            {/* Search */}
                            <div className="relative group">
                                <input 
                                    type="text"
                                    className="w-full bg-gray-50 dark:bg-slate-700 dark:border-slate-600 dark:text-white border border-gray-200 text-gray-700 py-3.5 px-4 pl-10 rounded-2xl focus:outline-none focus:bg-white dark:focus:bg-slate-600 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 transition-all"
                                    placeholder="ابحث عن خدمة (مثال: انستقرام لايكات)..."
                                    value={searchTerm}
                                    onChange={(e) => {
                                        setSearchTerm(e.target.value);
                                        setSelectedServiceId('');
                                    }}
                                />
                                <div className="absolute inset-y-0 left-0 flex items-center pl-4 text-gray-400 group-focus-within:text-rose-500 transition-colors">
                                    <i className="bi bi-search"></i>
                                </div>
                            </div>

                            {/* Category Select (Only if not searching) */}
                            {!searchTerm && (
                                <div className="group">
                                    <label className="block text-gray-400 text-[10px] font-bold mb-1.5 mr-1">القسم</label>
                                    <div className="relative">
                                        <select 
                                            className="w-full bg-gray-50 dark:bg-slate-700 dark:border-slate-600 dark:text-white border border-gray-200 text-gray-700 py-3.5 px-4 pr-10 rounded-2xl focus:outline-none focus:bg-white dark:focus:bg-slate-600 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 appearance-none transition-all cursor-pointer"
                                            value={selectedCategory}
                                            onChange={(e) => {
                                                setSelectedCategory(e.target.value);
                                                setSelectedServiceId('');
                                            }}
                                        >
                                            <option value="">-- اختر القسم --</option>
                                            {categories.map(cat => (
                                                <option key={cat} value={cat}>{cat}</option>
                                            ))}
                                        </select>
                                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center px-4 text-gray-500 dark:text-gray-400">
                                            <i className="bi bi-chevron-down text-sm"></i>
                                        </div>
                                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-rose-500">
                                            <i className="bi bi-grid-fill"></i>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Service Selection List (Replaces Select) */}
                            {(selectedCategory || searchTerm) && (
                                <div className="space-y-2">
                                    <label className="block text-gray-400 text-[10px] font-bold mb-1.5 mr-1">
                                        {searchTerm ? `النتائج (${activeServices.length})` : 'الخدمات المتاحة'}
                                    </label>
                                    
                                    <div className="max-h-[300px] overflow-y-auto custom-scrollbar space-y-2 pr-1">
                                        {activeServices.length === 0 ? (
                                            <div className="text-center py-8 bg-gray-50 dark:bg-slate-700/50 rounded-xl border border-dashed border-gray-200 dark:border-slate-600">
                                                <p className="text-xs text-gray-500">لا توجد خدمات مطابقة</p>
                                            </div>
                                        ) : (
                                            <>
                                                {activeServices.slice(0, displayLimit).map(s => {
                                                    const isSelected = String(s.service) === String(selectedServiceId);
                                                    const priceLyd = (parseFloat(s.rate) * settings.exchangeRate).toFixed(2);
                                                    
                                                    return (
                                                        <div 
                                                            key={s.service}
                                                            onClick={() => setSelectedServiceId(String(s.service))}
                                                            className={`p-3 rounded-xl border cursor-pointer transition-all ${
                                                                isSelected 
                                                                ? 'bg-rose-50 dark:bg-rose-900/20 border-rose-500 ring-1 ring-rose-500' 
                                                                : 'bg-white dark:bg-slate-700 border-gray-200 dark:border-slate-600 hover:border-rose-300'
                                                            }`}
                                                        >
                                                            <div className="flex justify-between items-center">
                                                                <div className="flex-1">
                                                                    <h4 className={`text-xs font-bold mb-1 ${isSelected ? 'text-rose-700 dark:text-rose-300' : 'text-gray-700 dark:text-gray-200'}`}>
                                                                        {s.name}
                                                                    </h4>
                                                                    <div className="flex items-center gap-2">
                                                                        <span className="text-[10px] bg-gray-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-gray-500">
                                                                            ID: {s.service}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                                <div className="text-right pl-2">
                                                                    <span className={`block text-xs font-bold ${isSelected ? 'text-rose-600' : 'text-gray-600 dark:text-gray-400'}`}>
                                                                        {priceLyd} د.ل
                                                                    </span>
                                                                    <span className="text-[9px] text-gray-400">لكل 1000</span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                                
                                                {activeServices.length > displayLimit && (
                                                    <button 
                                                        onClick={handleLoadMore}
                                                        className="w-full py-2 text-xs font-bold text-rose-500 hover:bg-rose-50 dark:hover:bg-slate-700 rounded-lg transition-colors border border-dashed border-rose-200 dark:border-slate-600"
                                                    >
                                                        عرض المزيد ({activeServices.length - displayLimit} متبقي)
                                                    </button>
                                                )}
                                            </>
                                        )}
                                    </div>
                                </div>
                            )}

                            <button 
                                onClick={handleNextStep}
                                disabled={!selectedServiceId}
                                className={`w-full mt-4 py-3.5 px-6 rounded-2xl text-white font-bold shadow-lg shadow-rose-200 dark:shadow-none transition-all transform active:scale-95 flex justify-center items-center gap-2
                                ${!selectedServiceId ? 'bg-gray-300 dark:bg-slate-600 cursor-not-allowed shadow-none' : 'bg-rose-600 hover:bg-rose-700 hover:-translate-y-1'}`}
                            >
                                <span>متابعة</span>
                                <i className="bi bi-arrow-left"></i>
                            </button>
                        </div>
                    )}

                    {/* STEP 2: ORDER DETAILS */}
                    {step === 2 && selectedService && (
                        <form onSubmit={handlePreSubmit} className="space-y-5 animate-fade-in">
                            
                            {/* Service Summary Box */}
                            <div className="bg-rose-50 dark:bg-slate-700/50 rounded-2xl p-4 border border-rose-100 dark:border-slate-600">
                                <div className="flex justify-between items-start gap-2 mb-2">
                                    <h4 className="text-sm font-bold text-rose-900 dark:text-rose-200 leading-snug">{selectedService.name}</h4>
                                    <button type="button" onClick={handleBackStep} className="text-xs text-rose-500 dark:text-rose-400 underline hover:text-rose-700 shrink-0">تغيير</button>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-[10px] text-rose-600 dark:text-rose-300/80">
                                    <span className="flex items-center gap-1 bg-white dark:bg-slate-800 px-2 py-1 rounded border border-rose-100 dark:border-slate-600">
                                        <i className="bi bi-arrow-down-up"></i>
                                        أقل كمية: <b>{selectedService.min}</b>
                                    </span>
                                    <span className="flex items-center gap-1 bg-white dark:bg-slate-800 px-2 py-1 rounded border border-rose-100 dark:border-slate-600">
                                        <i className="bi bi-arrow-up-circle"></i>
                                        أقصى كمية: <b>{selectedService.max}</b>
                                    </span>
                                    <span className="flex items-center gap-1 bg-white dark:bg-slate-800 px-2 py-1 rounded border border-rose-100 dark:border-slate-600">
                                        <i className="bi bi-tag-fill"></i>
                                        {((parseFloat(selectedService.rate) * settings.exchangeRate).toFixed(2))} د.ل / 1000
                                    </span>
                                </div>
                            </div>

                            {/* Link Input */}
                            <div className="group">
                                <label className="block text-gray-500 dark:text-gray-400 text-xs font-bold mb-1.5 mr-1 group-focus-within:text-rose-600 dark:group-focus-within:text-rose-400 transition-colors">
                                    رابط الحساب / المنشور
                                </label>
                                <div className="relative">
                                    <input 
                                        type="text" 
                                        className="w-full bg-gray-50 dark:bg-slate-700 dark:border-slate-600 dark:text-white border border-gray-200 text-gray-700 py-3.5 px-4 pr-10 rounded-2xl focus:outline-none focus:bg-white dark:focus:bg-slate-600 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 transition-all dir-ltr text-left font-mono text-sm"
                                        placeholder="https://..."
                                        value={link}
                                        onChange={(e) => setLink(e.target.value)}
                                        required
                                    />
                                    <div className="absolute inset-y-0 right-0 flex items-center px-4 text-rose-500">
                                        <i className="bi bi-link-45deg"></i>
                                    </div>
                                </div>
                                <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1 mr-1">تأكد من أن الحساب عام وليس خاص</p>
                            </div>

                            {/* Quantity Input */}
                            <div className="group">
                                <label className="flex justify-between text-gray-500 dark:text-gray-400 text-xs font-bold mb-1.5 mr-1 group-focus-within:text-rose-600 dark:group-focus-within:text-rose-400 transition-colors">
                                    <span>الكمية المطلوبة</span>
                                    {!isQuantityValid && quantity !== '' && <span className="text-red-500 text-[10px]">خارج الحدود المسموحة</span>}
                                </label>
                                <div className="relative">
                                    <input 
                                        type="number" 
                                        className={`w-full bg-gray-50 dark:bg-slate-700 dark:text-white border text-gray-700 py-3.5 px-4 pr-10 rounded-2xl focus:outline-none focus:bg-white dark:focus:bg-slate-600 focus:ring-4 transition-all
                                        ${isQuantityValid ? 'border-gray-200 dark:border-slate-600 focus:border-rose-500 focus:ring-rose-500/10' : 'border-red-300 focus:border-red-500 focus:ring-red-500/10 bg-red-50 dark:bg-red-900/10'}
                                        `}
                                        placeholder={`بين ${selectedService.min} و ${selectedService.max}`}
                                        value={quantity}
                                        onChange={(e) => setQuantity(e.target.value === '' ? '' : parseInt(e.target.value))}
                                        required
                                        min={selectedService.min}
                                        max={selectedService.max}
                                    />
                                    <div className="absolute inset-y-0 right-0 flex items-center px-4 text-rose-500">
                                        <i className="bi bi-123"></i>
                                    </div>
                                </div>
                            </div>

                            {/* Total Price Calculation */}
                            <div className="flex items-center justify-between bg-gray-50 dark:bg-slate-700/30 p-4 rounded-2xl border border-gray-200 dark:border-slate-600">
                                <span className="text-xs font-bold text-gray-500 dark:text-gray-400">التكلفة الإجمالية</span>
                                <span className="text-xl font-black text-rose-600 dark:text-rose-400">
                                    {priceLyd.toFixed(2)} <span className="text-xs font-medium text-rose-400 dark:text-rose-500">د.ل</span>
                                </span>
                            </div>

                            {/* Action Buttons */}
                            <div className="grid grid-cols-3 gap-3 pt-2">
                                <button 
                                    type="button"
                                    onClick={handleBackStep}
                                    className="col-span-1 py-3.5 rounded-2xl text-gray-600 dark:text-gray-300 font-bold bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 transition-colors"
                                >
                                    رجوع
                                </button>
                                <button 
                                    type="submit" 
                                    disabled={isSubmitting}
                                    className={`col-span-2 py-3.5 rounded-2xl text-white font-bold shadow-lg shadow-rose-200 dark:shadow-none transition-all transform active:scale-95 flex justify-center items-center gap-2
                                    ${isSubmitting ? 'bg-rose-400 cursor-wait' : 'bg-rose-600 hover:bg-rose-700 hover:-translate-y-1'}`}
                                >
                                    {isSubmitting ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                            <span>جاري التنفيذ...</span>
                                        </>
                                    ) : (
                                        <>
                                            <span>متابعة للطلب</span>
                                            <i className="bi bi-arrow-left"></i>
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    )}
                </>
            )}
        </div>
      </div>
      
      <style>{`
        @keyframes slideUp {
          from { transform: translateY(100%); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        @keyframes popIn {
          0% { transform: scale(0.9); opacity: 0; }
          50% { transform: scale(1.02); }
          100% { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
};

export default Dashboard;