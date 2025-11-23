import React, { useState, useEffect, useRef } from 'react';
import { UserSettings } from '../types';
import { smmApi } from '../services/smmService';
import { OrderRecord } from '../types';
import { storageService } from '../services/storageService';

interface SettingsProps {
  settings: UserSettings;
  orders: OrderRecord[];
  onUpdateSettings: (newSettings: UserSettings) => void;
  onImportOrders: (orders: OrderRecord[]) => void;
}

const Settings: React.FC<SettingsProps> = ({ settings, orders, onUpdateSettings, onImportOrders }) => {
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [rateInput, setRateInput] = useState(settings.exchangeRate);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLoading(true);
    smmApi.getServices().then(services => {
        const cats = Array.from(new Set(services.map(s => s.category)));
        setCategories(cats);
    }).finally(() => setLoading(false));
  }, []);

  const handleRateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setRateInput(val);
  };

  const saveRate = () => {
    onUpdateSettings({ ...settings, exchangeRate: rateInput });
  };

  const toggleCategory = (cat: string) => {
    const current = settings.visibleCategories;
    let newCats;
    const activeList = current.length === 0 ? categories : current;

    if (activeList.includes(cat)) {
        newCats = activeList.filter(c => c !== cat);
    } else {
        newCats = [...activeList, cat];
    }
    
    onUpdateSettings({ ...settings, visibleCategories: newCats });
  };

  const handleExport = () => {
    storageService.exportToJson(orders);
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
        const importedOrders = await storageService.importFromJson(file);
        if (confirm(`تم العثور على ${importedOrders.length} طلب. هل تريد استبدال البيانات الحالية؟`)) {
            onImportOrders(importedOrders);
            alert('تم استيراد قاعدة البيانات بنجاح!');
        }
    } catch (err) {
        alert('حدث خطأ أثناء قراءة الملف. تأكد من أنه ملف JSON صالح.');
    }
    
    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="space-y-6 pb-4">
      <h2 className="text-xl font-bold text-white">إعدادات التطبيق</h2>

      {/* Database Management */}
      <div className="bg-slate-800 p-5 rounded-2xl shadow-sm border border-slate-700">
        <h3 className="font-bold text-white mb-3 flex items-center gap-2">
            <i className="bi bi-database-fill text-rose-500"></i>
            قاعدة البيانات (JSON)
        </h3>
        <p className="text-xs text-gray-500 mb-4">
            نظراً لأن التطبيق يعمل في المتصفح، يمكنك حفظ طلباتك في ملف JSON خارج المتصفح لاستعادتها لاحقاً.
        </p>
        <div className="grid grid-cols-2 gap-3">
            <button 
                onClick={handleExport}
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-slate-700 text-rose-300 font-bold text-xs hover:bg-slate-600 transition-colors"
            >
                <i className="bi bi-download"></i>
                حفظ كملف (Export)
            </button>
            <button 
                onClick={handleImportClick}
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-slate-700 text-gray-300 font-bold text-xs hover:bg-slate-600 transition-colors"
            >
                <i className="bi bi-upload"></i>
                استرجاع (Import)
            </button>
            <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                accept=".json" 
                className="hidden" 
            />
        </div>
      </div>

      {/* Exchange Rate */}
      <div className="bg-slate-800 p-5 rounded-2xl shadow-sm border border-slate-700">
        <h3 className="font-bold text-white mb-3 flex items-center gap-2">
            <i className="bi bi-currency-exchange text-rose-500"></i>
            سعر الصرف
        </h3>
        <div className="flex items-end gap-3">
            <div className="flex-1">
                <label className="block text-xs text-gray-400 mb-1">سعر الدولار مقابل الدينار</label>
                <div className="relative">
                    <input 
                        type="number" 
                        step="0.1"
                        className="w-full bg-slate-700 border-slate-600 text-white border rounded-lg py-2 px-3 text-left focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-colors"
                        value={rateInput}
                        onChange={handleRateChange}
                    />
                    <div className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 text-xs">
                        1 USD = 
                    </div>
                </div>
            </div>
            <button 
                onClick={saveRate}
                className="bg-rose-600 text-white py-2 px-4 rounded-lg text-sm font-bold hover:bg-rose-700 transition-colors shadow-none"
            >
                حفظ
            </button>
        </div>
      </div>

      {/* Services Visibility */}
      <div className="bg-slate-800 p-5 rounded-2xl shadow-sm border border-slate-700">
        <h3 className="font-bold text-white mb-3 flex items-center gap-2">
            <i className="bi bi-list-check text-rose-500"></i>
            إدارة الخدمات
        </h3>
        <p className="text-xs text-gray-500 mb-4">اختر الأقسام التي تود عرضها في صفحة الطلب</p>

        {loading ? (
             <div className="flex justify-center py-4">
                 <div className="animate-spin h-6 w-6 border-2 border-rose-500 rounded-full border-t-transparent"></div>
             </div>
        ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto pl-2 custom-scrollbar">
                {categories.map(cat => {
                    const isVisible = settings.visibleCategories.length === 0 || settings.visibleCategories.includes(cat);
                    return (
                        <label key={cat} className="flex items-center gap-3 p-2 hover:bg-slate-700 rounded-lg cursor-pointer transition-colors">
                            <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${isVisible ? 'bg-rose-600 border-rose-600' : 'border-slate-500'}`}>
                                {isVisible && <i className="bi bi-check text-white text-sm"></i>}
                            </div>
                            <input 
                                type="checkbox" 
                                className="hidden"
                                checked={isVisible}
                                onChange={() => toggleCategory(cat)}
                            />
                            <span className="text-sm text-gray-200">{cat}</span>
                        </label>
                    );
                })}
            </div>
        )}
      </div>
    </div>
  );
};

export default Settings;