import React from 'react';
import { AppView } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  currentView: AppView;
  onChangeView: (view: AppView) => void;
  onLogout: () => void;
}

const Layout: React.FC<LayoutProps> = ({ children, currentView, onChangeView, onLogout }) => {
  const currentYear = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-slate-900 pb-24">
      {/* Top Header */}
      <header className="bg-slate-800/80 backdrop-blur-md text-white p-3 shadow-sm sticky top-0 z-50 border-b border-slate-700">
        <div className="container mx-auto flex justify-between items-center max-w-2xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-rose-900 shadow-sm">
                <img src="https://d.top4top.io/p_3614u8xu60.jpeg" alt="Logo" className="w-full h-full object-cover" />
            </div>
            <div>
              <h1 className="text-lg font-black leading-none bg-clip-text text-transparent bg-gradient-to-r from-rose-400 to-pink-400">مَتجَر،المُورفِن</h1>
              <p className="text-[10px] text-gray-400 font-bold">لوحة التحكم</p>
            </div>
          </div>
          <button 
            onClick={onLogout}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-slate-700 text-rose-300 hover:text-rose-200 transition-colors"
          >
            <i className="bi bi-power text-lg"></i>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto p-4 max-w-2xl animate-fade-in flex flex-col min-h-[80vh]">
        <div className="flex-grow">
          {children}
        </div>
        
        {/* Footer */}
        <footer className="mt-12 mb-4 flex flex-col items-center justify-center gap-1 opacity-60 hover:opacity-100 transition-opacity">
            <div className="flex items-center gap-1.5 text-xs font-bold text-gray-400 dir-ltr">
                <span>morv store - by 3bdo</span>
                <i className="bi bi-patch-check-fill text-blue-500"></i>
            </div>
            <span className="text-[10px] text-gray-500 font-mono">{currentYear}</span>
        </footer>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-slate-800/90 backdrop-blur-md border-t border-slate-700 shadow-[0_-5px_15px_rgba(0,0,0,0.2)] z-40">
        <div className="max-w-2xl mx-auto flex justify-around items-center py-3">
          <NavButton 
            active={currentView === AppView.DASHBOARD} 
            icon="bi-house-door" 
            activeIcon="bi-house-door-fill"
            label="الرئيسية" 
            onClick={() => onChangeView(AppView.DASHBOARD)} 
          />
          <NavButton 
            active={currentView === AppView.ORDERS} 
            icon="bi-bag" 
            activeIcon="bi-bag-fill"
            label="طلباتي" 
            onClick={() => onChangeView(AppView.ORDERS)} 
          />
          <NavButton 
            active={currentView === AppView.SETTINGS} 
            icon="bi-gear" 
            activeIcon="bi-gear-fill"
            label="الإعدادات" 
            onClick={() => onChangeView(AppView.SETTINGS)} 
          />
        </div>
      </nav>
    </div>
  );
};

interface NavButtonProps {
  active: boolean;
  icon: string;
  activeIcon: string;
  label: string;
  onClick: () => void;
}

const NavButton: React.FC<NavButtonProps> = ({ active, icon, activeIcon, label, onClick }) => (
  <button 
    onClick={onClick}
    className={`flex flex-col items-center gap-1 transition-all duration-300 w-16 ${active ? 'text-rose-400' : 'text-slate-500 hover:text-gray-300'}`}
  >
    <div className={`text-xl mb-0.5 transition-transform duration-300 ${active ? '-translate-y-1' : ''}`}>
        <i className={`bi ${active ? activeIcon : icon}`}></i>
    </div>
    <span className={`text-[10px] font-bold transition-opacity duration-300 ${active ? 'opacity-100' : 'opacity-70'}`}>{label}</span>
    {active && <div className="w-1 h-1 bg-rose-400 rounded-full mt-0.5 shadow-sm shadow-rose-900"></div>}
  </button>
);

export default Layout;