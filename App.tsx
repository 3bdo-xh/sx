import React, { useState, useEffect } from 'react';
import { AppView, OrderRecord, UserSettings } from './types';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Layout from './components/Layout';
import Orders from './pages/Orders';
import Settings from './pages/Settings';
import { smmApi } from './services/smmService';

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentView, setCurrentView] = useState<AppView>(AppView.DASHBOARD);
  
  // App State
  const [balanceUSD, setBalanceUSD] = useState<number | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [settings, setSettings] = useState<UserSettings>({
    exchangeRate: 11, // Default 1$ = 11 LYD
    visibleCategories: [],
  });

  // Load from LocalStorage (Cache)
  useEffect(() => {
    const savedOrders = localStorage.getItem('myOrders');
    if (savedOrders) setOrders(JSON.parse(savedOrders));

    const savedSettings = localStorage.getItem('appSettings');
    if (savedSettings) setSettings(JSON.parse(savedSettings));
  }, []);

  // Sync to LocalStorage (Cache)
  useEffect(() => {
    localStorage.setItem('myOrders', JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem('appSettings', JSON.stringify(settings));
  }, [settings]);

  // Authenticate
  const handleLogin = (phone: string, pass: string) => {
    if (phone === '‭0942951261‬' && pass === '01234') {
        setIsAuthenticated(true);
        fetchBalance();
    } else {
        alert('بيانات الدخول غير صحيحة');
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setCurrentView(AppView.DASHBOARD);
  };

  const fetchBalance = () => {
    smmApi.getBalance()
      .then(res => {
        setBalanceUSD(parseFloat(res.balance));
      })
      .catch(err => {
        console.error("Balance fetch error:", err);
        // Fallback or keep null to show loading/error state
        // setBalanceUSD(0.00); 
      });
  };

  const handleOrderPlaced = (id: string, serviceName: string, link: string, quantity: number, chargeLyd: number) => {
    const newOrder: OrderRecord = {
        id,
        serviceName,
        link,
        quantity,
        charge: chargeLyd,
        date: new Date().toLocaleDateString('ar-LY'),
        status: 'pending'
    };
    setOrders(prev => [...prev, newOrder]);
  };

  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <Layout currentView={currentView} onChangeView={setCurrentView} onLogout={handleLogout}>
      {currentView === AppView.DASHBOARD && (
        <Dashboard 
            settings={settings} 
            onOrderPlaced={handleOrderPlaced} 
            balanceUSD={balanceUSD}
            refreshBalance={fetchBalance}
        />
      )}
      {currentView === AppView.ORDERS && (
        <Orders orders={orders} />
      )}
      {currentView === AppView.SETTINGS && (
        <Settings 
          settings={settings} 
          orders={orders}
          onUpdateSettings={setSettings} 
          onImportOrders={setOrders}
        />
      )}
    </Layout>
  );
};

export default App;