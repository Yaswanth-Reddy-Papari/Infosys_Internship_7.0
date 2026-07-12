import React, { useState } from 'react';
import { BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Info, BarChart2, DollarSign, TrendingUp, AlertTriangle, Table, HelpCircle } from 'lucide-react';

const Insights = ({ insights }) => {
  const [profileTab, setProfileTab] = useState('stats'); // 'stats' or 'missing'

  // If insights is empty, display a loading placeholder
  if (!insights) {
    return (
      <div className="glass-panel p-8 rounded-2xl border-glow-purple flex flex-col items-center justify-center text-center space-y-4 h-96 animate-pulse">
        <div className="w-16 h-16 rounded-full border-4 border-purple-500/20 border-t-purple-500 animate-spin" />
        <p className="text-gray-400 text-sm">Parsing dataset file & computing descriptive distributions...</p>
      </div>
    );
  }

  // Parse price distribution
  const priceDistData = Object.entries(insights.price_distribution || {}).map(([range, count]) => ({
    range,
    count
  }));

  // Parse revenue distribution
  const revDistData = Object.entries(insights.revenue_distribution || {}).map(([range, count]) => ({
    range,
    count
  }));

  // Parse top categories volume
  const topCategoriesData = Object.entries(insights.top_categories || {}).map(([category, count]) => ({
    category: category.replace("_", " ").substring(0, 12),
    count
  }));

  // Parse category average prices
  const categoryPricesData = Object.entries(insights.category_average_prices || {}).map(([category, avgPrice]) => ({
    category: category.replace("_", " ").substring(0, 12),
    avgPrice
  }));

  // Parse monthly revenue trends
  const revenueTrendsData = insights.monthly_revenue_trends 
    ? Object.entries(insights.monthly_revenue_trends).map(([month, revenue]) => ({
        month,
        revenue: Math.round(revenue)
      }))
    : [];

  // Parse Correlation Heatmap
  const corrCols = insights.correlation_matrix?.columns || [];
  const corrData = insights.correlation_matrix?.data || [];

  // Parse missing values and feature statistics
  const missingValues = insights.missing_values || [];
  const featureStatistics = insights.feature_statistics || [];

  // Helper to color heatmap cells based on correlation strength
  const getCellBg = (val) => {
    const absVal = Math.abs(val);
    if (val >= 0) {
      return `rgba(168, 85, 247, ${absVal * 0.8})`; // Purple for positive
    } else {
      return `rgba(244, 63, 94, ${absVal * 0.8})`; // Rose for negative
    }
  };

  // Custom tooltips
  const TooltipWrapper = ({ active, payload, label, valName, color, prefix = "" }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[#0f091c]/95 border border-white/10 p-3 rounded-xl shadow-2xl backdrop-blur-md">
          <p className="text-xs font-bold text-white mb-1">{label}</p>
          <p className="text-xs" style={{ color }}>
            {valName}: <span className="font-mono font-bold">{prefix}{payload[0].value.toLocaleString()}</span>
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-gray-200 to-purple-400">
          Dataset Insights & Explanations
        </h1>
        <p className="text-gray-400 mt-1">
          Descriptive analytics, distributions, Pearson correlation heatmap, and dataset profiling summaries.
        </p>
      </div>

      {/* Numerical Price Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Average Retail Price', val: `₹${insights.price_stats.avg.toFixed(2)}`, desc: 'Overall mean value' },
          { label: 'Median Retail Price', val: `₹${insights.price_stats.median.toFixed(2)}`, desc: '50th percentile (mainstream)' },
          { label: 'Minimum Price', val: `₹${insights.price_stats.min.toFixed(2)}`, desc: 'Lowest product item' },
          { label: 'Maximum Price', val: `₹${insights.price_stats.max.toLocaleString()}`, desc: 'Luxury listing peak' }
        ].map((stat, idx) => (
          <div key={idx} className="glass-panel p-5 rounded-2xl border border-white/5 space-y-1 relative overflow-hidden group">
            <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">{stat.label}</span>
            <h3 className="text-2xl font-bold tracking-tight text-white">{stat.val}</h3>
            <p className="text-xs text-gray-400">{stat.desc}</p>
          </div>
        ))}
      </div>

      {/* Visualizations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* 1. Price Distribution Area Chart */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 space-y-4">
          <div>
            <h4 className="text-sm font-bold text-white">Price Distribution (Histogram)</h4>
            <p className="text-xs text-gray-500">Volumetric transaction distribution across price boundaries</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={priceDistData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222" />
                <XAxis dataKey="range" stroke="#666" fontSize={10} tickLine={false} />
                <YAxis stroke="#666" fontSize={10} tickLine={false} />
                <Tooltip content={<TooltipWrapper valName="Transactions" color="#c084fc" />} />
                <Area type="monotone" dataKey="count" stroke="#c084fc" fill="url(#priceGrad)" strokeWidth={2} />
                <defs>
                  <linearGradient id="priceGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a855f7" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#a855f7" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Revenue Distribution Area Chart */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 space-y-4">
          <div>
            <h4 className="text-sm font-bold text-white">Revenue Distribution (Histogram)</h4>
            <p className="text-xs text-gray-500">Product Price + Freight cost value distribution boundaries</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revDistData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222" />
                <XAxis dataKey="range" stroke="#666" fontSize={10} tickLine={false} />
                <YAxis stroke="#666" fontSize={10} tickLine={false} />
                <Tooltip content={<TooltipWrapper valName="Transactions" color="#10b981" />} />
                <Area type="monotone" dataKey="count" stroke="#10b981" fill="url(#revDistGrad)" strokeWidth={2} />
                <defs>
                  <linearGradient id="revDistGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Top Product Categories Volume Bar Chart */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 space-y-4">
          <div>
            <h4 className="text-sm font-bold text-white">Top Selling Categories (Sales Volume)</h4>
            <p className="text-xs text-gray-500">Volume counts of order items processed per category</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topCategoriesData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222" />
                <XAxis dataKey="category" stroke="#666" fontSize={9} tickLine={false} angle={-15} textAnchor="end" height={45} />
                <YAxis stroke="#666" fontSize={10} tickLine={false} />
                <Tooltip content={<TooltipWrapper valName="Sales volume" color="#3b82f6" />} />
                <Bar dataKey="count" fill="url(#catGrad)" radius={[3, 3, 0, 0]} />
                <defs>
                  <linearGradient id="catGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.8} />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.1} />
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Category Average Prices Bar Chart */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 space-y-4">
          <div>
            <h4 className="text-sm font-bold text-white">Average Price by Top Categories</h4>
            <p className="text-xs text-gray-500">Mean pricing index compared across mainstream sectors</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryPricesData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222" />
                <XAxis dataKey="category" stroke="#666" fontSize={9} tickLine={false} angle={-15} textAnchor="end" height={45} />
                <YAxis stroke="#666" fontSize={10} tickLine={false} />
                <Tooltip content={<TooltipWrapper valName="Avg Price" color="#22d3ee" prefix="₹" />} />
                <Bar dataKey="avgPrice" fill="url(#priceAvgGrad)" radius={[3, 3, 0, 0]} />
                <defs>
                  <linearGradient id="priceAvgGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.8} />
                    <stop offset="100%" stopColor="#22d3ee" stopOpacity={0.1} />
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 5. Monthly Revenue Trends Area Chart */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 space-y-4">
          <div>
            <h4 className="text-sm font-bold text-white">Gross Revenue Trends (Monthly)</h4>
            <p className="text-xs text-gray-500">Cumulative sales cash flow distribution over time</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueTrendsData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222" />
                <XAxis dataKey="month" stroke="#666" fontSize={9} tickLine={false} />
                <YAxis stroke="#666" fontSize={10} tickLine={false} />
                <Tooltip content={<TooltipWrapper valName="Revenue" color="#10b981" prefix="₹" />} />
                <Area type="monotone" dataKey="revenue" stroke="#10b981" fill="url(#revGrad)" strokeWidth={2} />
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 6. Feature Correlation Heatmap */}
        {corrCols.length > 0 && (
          <div className="glass-panel p-5 rounded-2xl border border-white/5 space-y-4">
            <div>
              <h4 className="text-sm font-bold text-white">Feature Pearson Correlation Heatmap</h4>
              <p className="text-xs text-gray-500">Visual matrix displaying relationships between numerical features</p>
            </div>

            <div className="overflow-x-auto">
              <div className="min-w-[450px] grid grid-cols-7 gap-1 text-center text-[10px]">
                {/* Header corner */}
                <div className="p-2 bg-white/5 rounded font-bold text-gray-400 flex items-center justify-center">Corr</div>
                
                {/* Top columns headers */}
                {corrCols.map((col, idx) => (
                  <div key={idx} className="p-2 bg-white/5 rounded font-bold text-gray-300 truncate uppercase text-[8px] flex items-center justify-center">
                    {col.replace("_value", "").replace("_g", "").replace("product_", "")}
                  </div>
                ))}

                {/* Rows */}
                {corrCols.map((rowCol, rIdx) => (
                  <React.Fragment key={rIdx}>
                    {/* Left row header */}
                    <div className="p-2 bg-white/5 rounded text-left font-bold text-gray-300 truncate uppercase text-[8px] flex items-center">
                      {rowCol.replace("_value", "").replace("_g", "").replace("product_", "")}
                    </div>
                    
                    {/* Correlation cells */}
                    {corrData[rIdx]?.map((val, cIdx) => (
                      <div 
                        key={cIdx}
                        className="p-2 rounded font-mono font-bold text-white text-[10px] flex items-center justify-center hover:scale-[1.05] transition-transform"
                        style={{ 
                          backgroundColor: getCellBg(val),
                          textShadow: '0 1px 1px rgba(0,0,0,0.5)'
                        }}
                      >
                        {val.toFixed(2)}
                      </div>
                    ))}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Dataset Profiling and Descriptive Analytics Section (Missing values & describe stats) */}
      <div className="glass-panel p-6 rounded-2xl border-glow-purple space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/5 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
              <Table className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Dataset Summary & Profiling</h2>
              <p className="text-xs text-gray-400">Continuous descriptive statistics and column missingness indexes.</p>
            </div>
          </div>

          {/* Toggle buttons */}
          <div className="flex bg-white/5 border border-white/5 p-1 rounded-xl shrink-0">
            <button
              onClick={() => setProfileTab('stats')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                profileTab === 'stats'
                  ? 'bg-purple-600 text-white shadow-[0_0_12px_rgba(147,51,234,0.4)]'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Continuous Features Stats
            </button>
            <button
              onClick={() => setProfileTab('missing')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                profileTab === 'missing'
                  ? 'bg-purple-600 text-white shadow-[0_0_12px_rgba(147,51,234,0.4)]'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Missing Values Check
            </button>
          </div>
        </div>

        {/* Tab 1: Continuous Features Stats (Describe) */}
        {profileTab === 'stats' && featureStatistics.length > 0 && (
          <div className="overflow-x-auto animate-fadeIn">
            <table className="w-full text-left text-xs text-gray-300">
              <thead className="text-[10px] text-gray-400 uppercase bg-white/5 tracking-wider border-b border-white/10">
                <tr>
                  <th className="py-2.5 px-3">Feature Name</th>
                  <th className="py-2.5 px-3 text-center">Count</th>
                  <th className="py-2.5 px-3 text-center">Mean</th>
                  <th className="py-2.5 px-3 text-center">Std Dev</th>
                  <th className="py-2.5 px-3 text-center">Min</th>
                  <th className="py-2.5 px-3 text-center">25% (Q1)</th>
                  <th className="py-2.5 px-3 text-center">Median</th>
                  <th className="py-2.5 px-3 text-center">75% (Q3)</th>
                  <th className="py-2.5 px-3 text-center">Max</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {featureStatistics.map((row, idx) => (
                  <tr key={idx} className="hover:bg-white/5 transition-colors">
                    <td className="py-3 px-3 font-mono font-bold text-gray-200">{row.feature}</td>
                    <td className="py-3 px-3 text-center font-mono">{row.count.toLocaleString()}</td>
                    <td className="py-3 px-3 text-center font-mono">{row.mean.toLocaleString()}</td>
                    <td className="py-3 px-3 text-center font-mono">{row.std.toLocaleString()}</td>
                    <td className="py-3 px-3 text-center font-mono text-cyan-300">{row.min.toLocaleString()}</td>
                    <td className="py-3 px-3 text-center font-mono">{row.p25.toLocaleString()}</td>
                    <td className="py-3 px-3 text-center font-mono text-purple-400">{row.p50.toLocaleString()}</td>
                    <td className="py-3 px-3 text-center font-mono">{row.p75.toLocaleString()}</td>
                    <td className="py-3 px-3 text-center font-mono text-emerald-400">{row.max.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 2: Missing Values Check */}
        {profileTab === 'missing' && missingValues.length > 0 && (
          <div className="overflow-x-auto animate-fadeIn max-h-[350px] overflow-y-auto border border-white/5 rounded-xl bg-[#090514]/40">
            <table className="w-full text-left text-xs text-gray-300">
              <thead className="text-[10px] text-gray-400 uppercase bg-white/10 tracking-wider border-b border-white/10 sticky top-0">
                <tr>
                  <th className="py-2.5 px-4">Dataset Column</th>
                  <th className="py-2.5 px-4 text-center">Missing Count (Nulls)</th>
                  <th className="py-2.5 px-4 text-center">Missing Percentage</th>
                  <th className="py-2.5 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {missingValues.map((row, idx) => {
                  const hasNulls = row.null_count > 0;
                  return (
                    <tr key={idx} className="hover:bg-white/5 transition-colors">
                      <td className="py-3 px-4 font-mono text-gray-200">{row.column}</td>
                      <td className={`py-3 px-4 text-center font-mono ${hasNulls ? 'text-amber-400 font-bold' : 'text-gray-400'}`}>
                        {row.null_count}
                      </td>
                      <td className={`py-3 px-4 text-center font-mono ${hasNulls ? 'text-amber-400 font-bold' : 'text-gray-400'}`}>
                        {row.null_percentage.toFixed(2)}%
                      </td>
                      <td className="py-3 px-4 text-center">
                        {hasNulls ? (
                          <span className="flex items-center justify-center gap-1 text-[10px] text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20 font-bold w-[90px] mx-auto">
                            <AlertTriangle className="w-3 h-3" />
                            Needs Impute
                          </span>
                        ) : (
                          <span className="flex items-center justify-center gap-1 text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 font-bold w-[90px] mx-auto">
                            Clean
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Dataset Explanatory details */}
      <div className="glass-panel p-6 rounded-2xl border-glow-purple flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Info className="w-4 h-4 text-purple-400" />
            Dataset Correlation Insight
          </h3>
          <p className="text-xs text-gray-300 leading-relaxed">
            The dataset indicates that the logistics cost index (<span className="text-purple-400 font-bold">freight_value</span>) correlates heavily with product price (<span className="text-emerald-400 font-bold">r = {corrData.length > 0 ? corrData[0][1]?.toFixed(4) : '0.1500'}</span>). This supports why heavy/bulky category items with complex dimension profiles fetch higher prices to adjust for gross margin scales.
          </p>
        </div>
        <div className="shrink-0 p-4 rounded-xl bg-white/5 border border-white/5 text-[10px] text-gray-400">
          <span className="text-gray-500 font-bold uppercase tracking-wider block mb-1">Pricing Target</span>
          <span>Filtered to price &le; ₹300 (covers 96.5% of mainstream items).</span>
        </div>
      </div>
    </div>
  );
};

export default Insights;
