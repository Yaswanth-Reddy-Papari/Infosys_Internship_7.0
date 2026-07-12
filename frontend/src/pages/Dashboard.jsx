import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { 
  LayoutDashboard, Coins, Layers, DollarSign, Award, Activity, Clock, Zap, 
  Target, PackageOpen, Calendar, Truck, TrendingUp, BarChart3, ListCollapse
} from 'lucide-react';

const Dashboard = ({ dashboardStats, metrics }) => {
  // Safe stats values check
  const totalRecords = dashboardStats && typeof dashboardStats.dataset_records === 'number' ? dashboardStats.dataset_records.toLocaleString() : 'N/A';
  const totalProducts = dashboardStats && typeof dashboardStats.total_products === 'number' ? dashboardStats.total_products.toLocaleString() : 'N/A';
  const totalCategories = dashboardStats && typeof dashboardStats.total_categories === 'number' ? dashboardStats.total_categories.toLocaleString() : 'N/A';
  const averagePrice = dashboardStats && typeof dashboardStats.average_price === 'number' ? `₹${dashboardStats.average_price.toFixed(2)}` : 'N/A';
  const averageFreight = dashboardStats && typeof dashboardStats.average_freight === 'number' ? `₹${dashboardStats.average_freight.toFixed(2)}` : 'N/A';
  const averageDelivery = dashboardStats && typeof dashboardStats.average_delivery_time === 'number' ? `${dashboardStats.average_delivery_time.toFixed(1)} days` : 'N/A';

  // Champion Model stats
  const championModel = dashboardStats ? dashboardStats.best_model : 'N/A';
  const r2Score = dashboardStats && typeof dashboardStats.r2_score === 'number' ? dashboardStats.r2_score.toFixed(5) : 'N/A';
  const mseVal = dashboardStats && typeof dashboardStats.mse === 'number' ? dashboardStats.mse.toLocaleString(undefined, { maximumFractionDigits: 2 }) : 'N/A';
  const trainTime = dashboardStats && typeof dashboardStats.train_time === 'number' ? `${dashboardStats.train_time.toFixed(4)}s` : 'N/A';
  
  // Prediction latency in ms
  const predTime = dashboardStats && typeof dashboardStats.prediction_time === 'number' 
    ? `${(dashboardStats.prediction_time * 1000).toFixed(2)}ms` 
    : 'N/A';
    
  const latestTrainingDate = dashboardStats ? dashboardStats.latest_training_date || 'N/A' : 'N/A';

  // Business metrics cards
  const businessCards = [
    { title: 'Dataset Size', value: totalRecords, desc: 'Transaction records', color: 'from-purple-600 to-indigo-600', icon: Layers },
    { title: 'Total Categories', value: totalCategories, desc: 'English translated classes', color: 'from-indigo-600 to-cyan-600', icon: LayoutDashboard },
    { title: 'Total Products', value: totalProducts, desc: 'Unique items in catalog', color: 'from-pink-600 to-purple-600', icon: PackageOpen },
    { title: 'Avg Product Price', value: averagePrice, desc: 'Category baseline mean', color: 'from-emerald-500 to-teal-600', icon: Coins },
    { title: 'Avg Freight Cost', value: averageFreight, desc: 'Average logistics transit fee', color: 'from-cyan-500 to-blue-600', icon: Truck },
    { title: 'Avg Delivery Time', value: averageDelivery, desc: 'Historical customer transit days', color: 'from-rose-500 to-pink-600', icon: Clock }
  ];

  // Leaderboard data mapping
  const leaderboardData = metrics ? Object.entries(metrics).map(([name, m]) => ({
    name: name.replace(" Regressor", "").replace(" Regression", ""),
    r2: m['R2 Score'] || 0
  })).sort((a, b) => b.r2 - a.r2) : [];

  // Top selling categories
  const topCategoriesData = dashboardStats && dashboardStats.top_categories ? dashboardStats.top_categories : [];

  // Monthly revenue trend
  const monthlyRevenueData = dashboardStats && dashboardStats.monthly_revenue ? dashboardStats.monthly_revenue : [];

  // Top selling products list
  const topProducts = dashboardStats && dashboardStats.top_products ? dashboardStats.top_products : [];

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[#0f091c]/95 border border-white/10 p-3 rounded-xl shadow-2xl backdrop-blur-md">
          <p className="text-xs font-bold text-white mb-1">{payload[0].payload.name || payload[0].payload.category || payload[0].payload.month}</p>
          <p className="text-xs text-purple-400 font-bold">
            {payload[0].name}: <span className="font-mono">{typeof payload[0].value === 'number' && payload[0].value > 1000 ? payload[0].value.toLocaleString() : payload[0].value}</span>
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-8 animate-fadeIn max-w-7xl mx-auto pb-12">
      {/* Page Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/5 pb-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-purple-100 to-purple-400">
            Executive Home Dashboard
          </h1>
          <p className="text-gray-400 mt-1.5 text-sm">
            Overview of dynamic pricing model training runs, catalog details, and revenue intelligence insights.
          </p>
        </div>

        {/* Latest Training Date Badge */}
        <div className="flex items-center gap-2 px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-xs font-bold text-gray-400 shrink-0 backdrop-blur-md">
          <Calendar className="w-4 h-4 text-purple-400 animate-pulse" />
          <span>LATEST TRAINING RUN: <span className="text-white font-mono">{latestTrainingDate}</span></span>
        </div>
      </div>

      {/* Six Premium Business KPI Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6">
        {businessCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div key={idx} className="bg-[#0b0717]/60 border border-white/5 p-5 rounded-2xl flex flex-col justify-between hover:scale-[1.02] hover:border-purple-500/20 transition-all duration-300 shadow-[0_4px_20px_rgba(0,0,0,0.3)] group relative overflow-hidden">
              <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-purple-500 to-cyan-500 rounded-full blur-2xl opacity-5 group-hover:opacity-10 transition-opacity" />
              <div className="space-y-2">
                <p className="text-[9px] font-black text-gray-500 uppercase tracking-widest block">{card.title}</p>
                <h3 className="text-xl font-black tracking-tight text-white">{card.value}</h3>
              </div>
              <div className="flex items-center justify-between mt-4 pt-3 border-t border-white/5">
                <span className="text-[10px] text-gray-500 truncate">{card.desc}</span>
                <div className={`p-2 rounded-lg bg-gradient-to-br ${card.color} text-white shadow-md`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Champion Model Performance Callout & Leaderboard Ranking */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        
        {/* Left: Active Champion details (7 columns) */}
        <div className="lg:col-span-7 bg-[#0b0717]/60 border border-white/5 p-6 rounded-2xl border-glow-purple flex flex-col justify-between space-y-6 shadow-xl">
          <div>
            <div className="flex items-center gap-3 border-b border-white/5 pb-4 mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 text-white shadow-[0_0_15px_rgba(168,85,247,0.3)]">
                <Award className="w-5 h-5 text-yellow-300 animate-pulse" />
              </div>
              <div>
                <h2 className="text-md font-black text-white uppercase tracking-wider">Active ML Leaderboard Champion</h2>
                <p className="text-xs text-gray-400">The highest scoring algorithm selected automatically to serve live inference.</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {[
                { label: 'Best ML Model', value: championModel.replace(" Regressor", ""), desc: 'Champion predictor', color: 'text-purple-400', icon: Award },
                { label: 'Winner R² Score', value: r2Score, desc: 'Variance explained', color: 'text-emerald-400', icon: Target },
                { label: 'Mean Squared Error', value: mseVal, desc: 'Average squared drift', color: 'text-rose-400', icon: Activity },
                { label: 'Fit Training Time', value: trainTime, desc: 'Pipeline compile duration', color: 'text-cyan-400', icon: Clock },
                { label: 'Prediction Latency', value: predTime, desc: 'SIMD inference delay', color: 'text-purple-300', icon: Zap }
              ].map((item, idx) => {
                const ItemIcon = item.icon;
                return (
                  <div key={idx} className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-1 hover:bg-white/10 transition-colors">
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] font-black text-gray-500 uppercase tracking-widest">{item.label}</span>
                      <ItemIcon className="w-3.5 h-3.5 text-gray-600" />
                    </div>
                    <h4 className={`text-sm font-extrabold tracking-tight ${item.color} truncate`} title={item.value}>{item.value}</h4>
                    <p className="text-[9px] text-gray-500 leading-tight">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-purple-950/20 border border-purple-500/10 text-[10px] text-purple-300 leading-relaxed">
            💡 <strong>Logistics Bound Rules:</strong> Outliers with unit prices &gt; ₹300 are filtered out from fitting datasets. Champion selection requires a minimum $R^2$ validation threshold of 0.80.
          </div>
        </div>

        {/* Right: Leaderboard bar chart (5 columns) */}
        <div className="lg:col-span-5 bg-[#0b0717]/60 border border-white/5 p-6 rounded-2xl shadow-xl flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-sm font-black text-white uppercase tracking-wider">Model R² Accuracy Leaderboard</h3>
            <p className="text-xs text-gray-500">Validation scores comparing all regression pipelines</p>
          </div>

          {leaderboardData.length > 0 ? (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={leaderboardData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                  <XAxis dataKey="name" stroke="#666" fontSize={8} tickLine={false} />
                  <YAxis stroke="#666" fontSize={8} tickLine={false} domain={[0, 1]} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.02)' }} />
                  <Bar dataKey="r2" name="R2 Score" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-gray-500 py-12">
              <Activity className="w-8 h-8 opacity-20 mb-2" />
              <p className="text-xs">No model benchmarks available.</p>
              <p className="text-[10px] text-gray-600">Train models to view leaderboard statistics.</p>
            </div>
          )}
        </div>
      </div>

      {/* Analytics Rows for charts & top items */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column (8 columns): Top Selling Categories & Monthly Revenue */}
        <div className="lg:col-span-8 space-y-8">
          
          {/* Top Selling Categories Chart */}
          <div className="bg-[#0b0717]/60 border border-white/5 p-6 rounded-2xl shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <div>
                <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                  <BarChart3 className="w-4 h-4 text-purple-400" />
                  Top Selling Categories
                </h3>
                <p className="text-xs text-gray-500">Top 5 category catalog classes sorted by transaction orders volume</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-purple-500/10 text-purple-300 text-[9px] font-black uppercase tracking-wider border border-purple-500/25">
                Sales Volume
              </span>
            </div>

            {topCategoriesData.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topCategoriesData.map(c => ({ name: c.category, sales: c.sales }))} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                    <XAxis dataKey="name" stroke="#888" fontSize={9} tickLine={false} />
                    <YAxis stroke="#888" fontSize={9} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.02)' }} />
                    <Bar dataKey="sales" name="Total Orders" fill="url(#catGrad)" radius={[4, 4, 0, 0]} />
                    <defs>
                      <linearGradient id="catGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#a855f7" stopOpacity={0.8} />
                        <stop offset="100%" stopColor="#6366f1" stopOpacity={0.2} />
                      </linearGradient>
                    </defs>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-xs text-gray-500">Awaiting category statistics...</div>
            )}
          </div>

          {/* Monthly Revenue Trend Line Chart */}
          <div className="bg-[#0b0717]/60 border border-white/5 p-6 rounded-2xl shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <div>
                <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-cyan-400" />
                  Monthly Gross Revenue Trend
                </h3>
                <p className="text-xs text-gray-500">Gross revenue index tracked over the last 6 months</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-cyan-500/10 text-cyan-300 text-[9px] font-black uppercase tracking-wider border border-cyan-500/25">
                Marketplace Turnover
              </span>
            </div>

            {monthlyRevenueData.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={monthlyRevenueData.map(d => ({ month: d.month, revenue: d.revenue }))} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                    <XAxis dataKey="month" stroke="#888" fontSize={9} tickLine={false} />
                    <YAxis stroke="#888" fontSize={9} tickLine={false} tickFormatter={(v) => `₹${(v/1000).toFixed(0)}k`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Line type="monotone" dataKey="revenue" name="Monthly Revenue" stroke="#06b6d4" strokeWidth={3} activeDot={{ r: 6 }} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-xs text-gray-500">Awaiting revenue metrics...</div>
            )}
          </div>

        </div>

        {/* Right Column (4 columns): Top Selling Products List */}
        <div className="lg:col-span-4 bg-[#0b0717]/60 border border-white/5 p-6 rounded-2xl shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-white/5 pb-3">
            <div>
              <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                <ListCollapse className="w-4 h-4 text-purple-400" />
                Top Performing Products
              </h3>
              <p className="text-xs text-gray-500">Top catalog items by sales quantity</p>
            </div>
            <span className="px-2 py-0.5 rounded-md bg-purple-500/10 border border-purple-500/25 text-[8px] font-black uppercase text-purple-300">
              Olist Best Sellers
            </span>
          </div>

          <div className="space-y-3.5">
            {topProducts.length > 0 ? (
              topProducts.map((p, idx) => (
                <div key={idx} className="p-3 bg-white/5 border border-white/5 rounded-xl hover:bg-white/10 transition-colors flex items-center justify-between gap-3 relative group">
                  <div className="absolute top-2 left-2 text-[9px] font-black text-purple-500 bg-purple-500/10 w-4 h-4 rounded-full flex items-center justify-center border border-purple-500/25">
                    #{idx + 1}
                  </div>
                  
                  <div className="pl-6 flex-1 min-w-0">
                    <span className="block text-xs font-black text-white truncate" title={p.product_name}>{p.product_name}</span>
                    <span className="block text-[9px] text-gray-500 truncate mt-0.5">{p.category} | <span className="font-mono">ID: {p.product_id.slice(0, 8)}</span></span>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="block text-xs font-bold text-white font-mono">₹{p.price.toFixed(0)}</span>
                    <span className="block text-[9px] text-cyan-400 font-bold uppercase tracking-wider mt-0.5">{p.sales} sales</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12 text-xs text-gray-500">No top products records found.</div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;
