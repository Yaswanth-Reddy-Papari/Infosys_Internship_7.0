import React, { useState, useEffect } from 'react';
import { LayoutDashboard, Coins, BarChart3, LineChart, Cpu, Zap, Wifi, WifiOff, AlertTriangle, CheckCircle2 } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import DatasetExplorer from './pages/DatasetExplorer';
import TrainModels from './pages/TrainModels';
import Predictor from './pages/Predictor';
import FeatureImportance from './pages/FeatureImportance';
import ModelComparison from './pages/ModelComparison';

const App = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // States
  const [dashboardStats, setDashboardStats] = useState(null);
  const [explorerData, setExplorerData] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [categories, setCategories] = useState([]);
  
  // Statuses
  const [backendOnline, setBackendOnline] = useState(false);
  const [notification, setNotification] = useState(null);

  const fetchSystemData = async () => {
    try {
      // 1. Check backend status
      const rootRes = await fetch('http://localhost:8000/');
      if (rootRes.ok) {
        setBackendOnline(true);
      } else {
        setBackendOnline(false);
        return;
      }

      // 2. Fetch categories
      const catRes = await fetch('http://localhost:8000/categories');
      if (catRes.ok) {
        const catData = await catRes.json();
        setCategories(catData.categories);
      }

      // 3. Fetch dashboard stats
      const dashboardRes = await fetch('http://localhost:8000/api/dashboard');
      if (dashboardRes.ok) {
        const dData = await dashboardRes.json();
        setDashboardStats(dData);
      }

      // 4. Fetch explorer stats
      const explorerRes = await fetch('http://localhost:8000/api/explorer');
      if (explorerRes.ok) {
        const expData = await explorerRes.json();
        setExplorerData(expData);
      }

      // 5. Fetch comparison metrics
      const metricsRes = await fetch('http://localhost:8000/api/metrics');
      if (metricsRes.ok) {
        const metricsData = await metricsRes.json();
        setMetrics(metricsData);
      }
    } catch (err) {
      console.error("Connection to FastAPI backend failed:", err);
      setBackendOnline(false);
    }
  };

  useEffect(() => {
    fetchSystemData();
  }, []);

  const showToast = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification(null);
    }, 6000);
  };

  const menuItems = [
    { id: 'dashboard', label: 'Home Dashboard', icon: LayoutDashboard },
    { id: 'explorer', label: 'Dataset Explorer', icon: LineChart },
    { id: 'training', label: 'Train Models', icon: Cpu },
    { id: 'predict', label: 'Price Predictor', icon: Coins },
    { id: 'importance', label: 'Feature Importance', icon: BarChart3 },
    { id: 'comparison', label: 'Model Comparison', icon: Zap }
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-[#03000a] text-gray-100 relative">
      {/* Background glow styling */}
      <div className="absolute top-10 left-10 w-96 h-96 rounded-full bg-purple-900/10 blur-3xl animate-glow-pulse pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-96 h-96 rounded-full bg-cyan-900/10 blur-3xl animate-glow-pulse pointer-events-none" />
      
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-black/40 border-r border-white/5 flex flex-col justify-between z-10 shrink-0">
        <div>
          <div className="h-20 flex items-center gap-3 px-6 border-b border-white/5">
            <div className="p-2 rounded-lg bg-gradient-to-br from-purple-500 to-indigo-600 text-white shadow-[0_0_15px_rgba(168,85,247,0.5)]">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold tracking-wider text-sm text-white">PRICEPILOT AI</span>
              <span className="block text-[10px] text-purple-400 font-bold uppercase tracking-widest">Pricing Suite</span>
            </div>
          </div>

          <nav className="p-4 space-y-1.5">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-300 ${
                    isActive 
                      ? 'bg-purple-600/10 border border-purple-500/30 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.05)]' 
                      : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-purple-400' : 'text-gray-500'}`} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Status display */}
        <div className="p-4 border-t border-white/5 space-y-3 bg-black/20">
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-500 font-medium">FastAPI Server:</span>
            {backendOnline ? (
              <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
                <Wifi className="w-3.5 h-3.5" /> Online
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-rose-500 font-bold">
                <WifiOff className="w-3.5 h-3.5" /> Offline
              </span>
            )}
          </div>
          {!backendOnline && (
            <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-[10px] text-rose-300 flex items-start gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>Backend offline. Run: <code className="bg-black/40 px-1 py-0.5 rounded text-white font-mono">uvicorn backend.main:app --reload</code></span>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden z-10">
        <header className="h-20 flex items-center justify-end px-8 border-b border-white/5 shrink-0">
          <div className="flex items-center gap-3 text-xs text-gray-400">
            <Zap className={`w-3.5 h-3.5 ${backendOnline ? 'text-purple-400 animate-pulse' : 'text-gray-500'}`} />
            <span>Brazilian E-Commerce ML Pipeline v3.0.0</span>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8 relative">
          {activeTab === 'dashboard' && (
            <Dashboard 
              dashboardStats={dashboardStats} 
              metrics={metrics}
            />
          )}
          {activeTab === 'explorer' && (
            <DatasetExplorer 
              explorerData={explorerData} 
            />
          )}
          {activeTab === 'training' && (
            <TrainModels 
              onRetrainSuccess={fetchSystemData}
              showToast={showToast}
            />
          )}
          {activeTab === 'predict' && (
            <Predictor 
              categories={categories} 
              dashboardStats={dashboardStats}
              showToast={showToast}
            />
          )}
          {activeTab === 'importance' && (
            <FeatureImportance />
          )}
          {activeTab === 'comparison' && (
            <ModelComparison 
              metrics={metrics}
            />
          )}
        </div>
      </main>

      {/* Toast Alert */}
      {notification && (
        <div className="fixed bottom-6 right-6 z-50 glass-card p-4 rounded-xl shadow-2xl flex items-start gap-3 border animate-fadeIn border-glow-purple max-w-sm">
          <div className={`p-2 rounded-lg ${
            notification.type === 'success' ? 'bg-emerald-500/20 text-emerald-400' :
            notification.type === 'error' ? 'bg-rose-500/20 text-rose-400' :
            'bg-blue-500/20 text-blue-400 animate-pulse'
          }`}>
            {notification.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <Cpu className="w-5 h-5" />}
          </div>
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              {notification.type === 'success' ? 'Pipeline Completed' : 
               notification.type === 'error' ? 'Execution Error' : 'System Event'}
            </h4>
            <p className="text-xs text-gray-300 mt-1 leading-relaxed">{notification.message}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
