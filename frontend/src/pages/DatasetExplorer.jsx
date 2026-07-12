import React, { useState } from 'react';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Table, Database, Layers, Layout, AlertTriangle, Hash, FileSpreadsheet } from 'lucide-react';

const DatasetExplorer = ({ explorerData }) => {
  const [activeSubTab, setActiveSubTab] = useState('preview'); // 'preview', 'stats', 'columns'

  if (!explorerData) {
    return (
      <div className="glass-panel p-12 rounded-2xl border-glow-purple text-center max-w-xl mx-auto space-y-6 my-12 animate-pulse">
        <div className="w-12 h-12 rounded-full border-4 border-purple-500/20 border-t-purple-500 animate-spin mx-auto" />
        <p className="text-gray-400 text-sm">Parsing dataset files and constructing data profiles...</p>
      </div>
    );
  }

  // Row preview headers
  const previewRows = explorerData.preview || [];
  const previewHeaders = previewRows.length > 0 ? Object.keys(previewRows[0]) : [];

  // Summary continuous stats
  const summaryStats = explorerData.summary_statistics || [];

  // Missing values and Column Types
  const missingValues = explorerData.missing_values || [];
  const columnTypes = explorerData.column_types || [];
  
  const typesAndNulls = missingValues.map(mv => {
    const matchedType = columnTypes.find(t => t.column === mv.column);
    return {
      column: mv.column,
      null_count: mv.null_count,
      null_percentage: mv.null_percentage,
      type: matchedType ? matchedType.type : 'unknown'
    };
  });

  // Price & Feature Distributions
  const priceDist = Object.entries(explorerData.price_distribution || {}).map(([range, count]) => ({ range, count }));
  const weightDist = Object.entries(explorerData.feature_distribution || {}).map(([range, count]) => ({ range, count }));

  // Monthly Sales & Revenue trends
  const monthlySales = Object.entries(explorerData.monthly_sales || {}).map(([month, count]) => ({ month, count }));
  const monthlyRevenue = Object.entries(explorerData.revenue_trend || {}).map(([month, revenue]) => ({ month, revenue: Math.round(revenue) }));

  // Top categories
  const topCats = Object.entries(explorerData.top_categories || {}).map(([category, count]) => ({
    category: category.replace("_", " ").substring(0, 15),
    count
  }));

  // Correlation heatmap matrix
  const corrCols = explorerData.correlation_heatmap?.columns || [];
  const corrData = explorerData.correlation_heatmap?.data || [];

  const getCorrCellBg = (val) => {
    const absVal = Math.abs(val);
    if (val >= 0) {
      return `rgba(168, 85, 247, ${absVal * 0.85})`; // Purple positive
    } else {
      return `rgba(244, 63, 94, ${absVal * 0.85})`; // Rose negative
    }
  };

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

  // 4 Top statistics metrics
  const totalRows = explorerData.total_records || 0;
  const totalCols = explorerData.total_columns || previewHeaders.length || 0;
  const missingCells = explorerData.total_missing_values || 0;
  const duplicates = explorerData.duplicate_records || 0;

  const summaryCards = [
    { title: 'Total Rows', value: totalRows.toLocaleString(), desc: 'Dataset transaction records', color: 'from-purple-500 to-indigo-600', icon: Database },
    { title: 'Total Columns', value: totalCols, desc: 'Dataset dimensions/features', color: 'from-cyan-500 to-blue-600', icon: Hash },
    { title: 'Missing Cells', value: missingCells.toLocaleString(), desc: 'Total empty value points', color: 'from-amber-500 to-orange-500', icon: AlertTriangle },
    { title: 'Duplicate Rows', value: duplicates.toLocaleString(), desc: 'Redundant listings dropped', color: 'from-rose-500 to-pink-600', icon: FileSpreadsheet }
  ];

  return (
    <div className="space-y-8 animate-fadeIn max-w-6xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-gray-200 to-purple-400">
          Dataset Explorer
        </h1>
        <p className="text-gray-400 mt-1">
          Perform exploratory data analysis (EDA), preview raw files, inspect datatypes, check missingness, and analyze distributions.
        </p>
      </div>

      {/* 4 Summary Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {summaryCards.map((card, idx) => {
          const CardIcon = card.icon;
          return (
            <div key={idx} className="glass-panel p-5 rounded-2xl border border-white/5 space-y-4 hover:scale-[1.02] transition-transform duration-300">
              <div className="flex justify-between items-start">
                <div className="space-y-2">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{card.title}</p>
                  <h3 className="text-2xl font-bold tracking-tight text-white">{card.value}</h3>
                  <p className="text-xs text-gray-500 mt-1">{card.desc}</p>
                </div>
                <div className={`p-3 rounded-xl bg-gradient-to-br ${card.color} text-white shadow-lg`}>
                  <CardIcon className="w-5 h-5" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tables Section */}
      <div className="glass-panel p-6 rounded-2xl border-glow-purple space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/5 pb-4">
          <div className="flex items-center gap-2.5">
            <Layers className="w-5 h-5 text-purple-400" />
            <h3 className="text-md font-bold text-white">Dataset Summary & Profiling Tables</h3>
          </div>
          
          <div className="flex bg-white/5 border border-white/5 p-1 rounded-xl">
            {[
              { id: 'preview', label: 'Dataset Preview (First 15 Rows)', icon: Table },
              { id: 'stats', label: 'Continuous Features Stats', icon: Layers },
              { id: 'columns', label: 'Types & Missing Ratios', icon: Layout }
            ].map(tab => {
              const TabIcon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveSubTab(tab.id)}
                  className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    activeSubTab === tab.id
                      ? 'bg-purple-600 text-white shadow-[0_0_12px_rgba(147,51,234,0.4)]'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <TabIcon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab 1: Dataset Preview Table */}
        {activeSubTab === 'preview' && (
          <div className="overflow-x-auto max-h-[350px] overflow-y-auto border border-white/5 rounded-xl bg-black/20 animate-fadeIn">
            <table className="w-full text-left text-xs text-gray-300">
              <thead className="text-[10px] text-gray-400 uppercase bg-white/5 tracking-wider border-b border-white/10 sticky top-0">
                <tr>
                  {previewHeaders.map((h, idx) => (
                    <th key={idx} className="py-2.5 px-3 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 font-mono">
                {previewRows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-white/5 transition-colors">
                    {previewHeaders.map((h, cIdx) => (
                      <td key={cIdx} className="py-2 px-3 truncate max-w-[150px]" title={String(row[h])}>
                        {row[h] !== null ? String(row[h]) : <span className="text-gray-600">NULL</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 2: Continuous Features Stats */}
        {activeSubTab === 'stats' && (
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
                  <th className="py-2.5 px-3 text-center">Median (Q2)</th>
                  <th className="py-2.5 px-3 text-center">75% (Q3)</th>
                  <th className="py-2.5 px-3 text-center">Max</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {summaryStats.map((row, idx) => (
                  <tr key={idx} className="hover:bg-white/5 transition-colors">
                    <td className="py-3 px-3 font-mono font-bold text-gray-200">{row.feature}</td>
                    <td className="py-3 px-3 text-center font-mono">{row.count.toLocaleString()}</td>
                    <td className="py-3 px-3 text-center font-mono">{row.mean.toLocaleString()}</td>
                    <td className="py-3 px-3 text-center font-mono">{row.std.toLocaleString()}</td>
                    <td className="py-3 px-3 text-center font-mono text-cyan-400">{row.min.toLocaleString()}</td>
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

        {/* Tab 3: Missingness and Datatypes */}
        {activeSubTab === 'columns' && (
          <div className="overflow-x-auto max-h-[350px] overflow-y-auto border border-white/5 rounded-xl bg-black/20 animate-fadeIn">
            <table className="w-full text-left text-xs text-gray-300">
              <thead className="text-[10px] text-gray-400 uppercase bg-white/5 tracking-wider border-b border-white/10 sticky top-0">
                <tr>
                  <th className="py-2.5 px-4">Column Name</th>
                  <th className="py-2.5 px-4 text-center">Datatype</th>
                  <th className="py-2.5 px-4 text-center">Missing Count (Nulls)</th>
                  <th className="py-2.5 px-4 text-center">Missing Ratio</th>
                  <th className="py-2.5 px-4 text-center">Validation Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {typesAndNulls.map((row, idx) => {
                  const hasNulls = row.null_count > 0;
                  return (
                    <tr key={idx} className="hover:bg-white/5 transition-colors">
                      <td className="py-3 px-4 font-mono text-gray-200">{row.column}</td>
                      <td className="py-3 px-4 text-center font-mono text-cyan-400">{row.type}</td>
                      <td className={`py-3 px-4 text-center font-mono ${hasNulls ? 'text-amber-400 font-bold' : 'text-gray-400'}`}>
                        {row.null_count}
                      </td>
                      <td className={`py-3 px-4 text-center font-mono ${hasNulls ? 'text-amber-400 font-bold' : 'text-gray-400'}`}>
                        {row.null_percentage.toFixed(2)}%
                      </td>
                      <td className="py-3 px-4 text-center">
                        {hasNulls ? (
                          <span className="flex items-center justify-center gap-1 text-[10px] text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20 font-bold w-[100px] mx-auto">
                            <AlertTriangle className="w-3 h-3" /> Imputed
                          </span>
                        ) : (
                          <span className="flex items-center justify-center gap-1 text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 font-bold w-[100px] mx-auto">
                            Valid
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

      {/* Visualizations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Price Distribution Area chart */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 space-y-4">
          <div>
            <h4 className="text-sm font-bold text-white">Price Distribution</h4>
            <p className="text-xs text-gray-500">Volumetric transactional records split across price ranges</p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={priceDist} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222" />
                <XAxis dataKey="range" stroke="#666" fontSize={10} tickLine={false} />
                <YAxis stroke="#666" fontSize={10} tickLine={false} />
                <Tooltip content={<TooltipWrapper valName="Records" color="#a855f7" />} />
                <Area type="monotone" dataKey="count" stroke="#a855f7" fill="url(#priceGrad2)" strokeWidth={2} />
                <defs>
                  <linearGradient id="priceGrad2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a855f7" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#a855f7" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Feature weight distribution */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 space-y-4">
          <div>
            <h4 className="text-sm font-bold text-white">Feature Distribution (Weight)</h4>
            <p className="text-xs text-gray-500">Distribution profile counts for physical product weights (g)</p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weightDist} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222" />
                <XAxis dataKey="range" stroke="#666" fontSize={10} tickLine={false} />
                <YAxis stroke="#666" fontSize={10} tickLine={false} />
                <Tooltip content={<TooltipWrapper valName="Count" color="#3b82f6" />} />
                <Area type="monotone" dataKey="count" stroke="#3b82f6" fill="url(#weightGrad)" strokeWidth={2} />
                <defs>
                  <linearGradient id="weightGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly sales volume */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 space-y-4">
          <div>
            <h4 className="text-sm font-bold text-white">Monthly Sales Volume</h4>
            <p className="text-xs text-gray-500">Total orders transaction count computed directly from orders dataset</p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlySales} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222" />
                <XAxis dataKey="month" stroke="#666" fontSize={9} tickLine={false} />
                <YAxis stroke="#666" fontSize={10} tickLine={false} />
                <Tooltip content={<TooltipWrapper valName="Orders" color="#10b981" />} />
                <Area type="monotone" dataKey="count" stroke="#10b981" fill="url(#salesGrad)" strokeWidth={2} />
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly Revenue Trend */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 space-y-4">
          <div>
            <h4 className="text-sm font-bold text-white">Gross Revenue Trend</h4>
            <p className="text-xs text-gray-500">Cash turnover trend (Price + Freight) aggregated monthly</p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyRevenue} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222" />
                <XAxis dataKey="month" stroke="#666" fontSize={9} tickLine={false} />
                <YAxis stroke="#666" fontSize={10} tickLine={false} />
                <Tooltip content={<TooltipWrapper valName="Revenue" color="#22d3ee" prefix="₹" />} />
                <Area type="monotone" dataKey="revenue" stroke="#22d3ee" fill="url(#revGrad2)" strokeWidth={2} />
                <defs>
                  <linearGradient id="revGrad2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#22d3ee" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Product Categories Volume */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 space-y-4">
          <div>
            <h4 className="text-sm font-bold text-white">Top Categories Volume</h4>
            <p className="text-xs text-gray-500">Volumetric transaction distributions for top 10 categories</p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topCats} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222" />
                <XAxis dataKey="category" stroke="#666" fontSize={8} tickLine={false} angle={-15} textAnchor="end" height={40} />
                <YAxis stroke="#666" fontSize={10} tickLine={false} />
                <Tooltip content={<TooltipWrapper valName="Orders" color="#8b5cf6" />} />
                <Bar dataKey="count" fill="url(#catGrad2)" radius={[3, 3, 0, 0]} />
                <defs>
                  <linearGradient id="catGrad2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.8} />
                    <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.1} />
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Correlation Heatmap */}
        {corrCols.length > 0 && (
          <div className="glass-panel p-5 rounded-2xl border border-white/5 space-y-4">
            <div>
              <h4 className="text-sm font-bold text-white">Pearson Correlation Heatmap</h4>
              <p className="text-xs text-gray-500">Visual mapping dependencies among continuous columns</p>
            </div>

            <div className="overflow-x-auto">
              <div className="min-w-[400px] grid grid-cols-7 gap-1 text-center text-[10px]">
                <div className="p-2 bg-white/5 rounded font-bold text-gray-400 flex items-center justify-center">Corr</div>
                {corrCols.map((col, idx) => (
                  <div key={idx} className="p-2 bg-white/5 rounded font-bold text-gray-300 truncate uppercase text-[8px] flex items-center justify-center">
                    {col.replace("_value", "").replace("_g", "").replace("product_", "")}
                  </div>
                ))}

                {corrCols.map((rowCol, rIdx) => (
                  <React.Fragment key={rIdx}>
                    <div className="p-2 bg-white/5 rounded text-left font-bold text-gray-300 truncate uppercase text-[8px] flex items-center">
                      {rowCol.replace("_value", "").replace("_g", "").replace("product_", "")}
                    </div>
                    {corrData[rIdx]?.map((val, cIdx) => (
                      <div 
                        key={cIdx}
                        className="p-2 rounded font-mono font-bold text-white text-[10px] flex items-center justify-center hover:scale-[1.05] transition-transform"
                        style={{ 
                          backgroundColor: getCorrCellBg(val),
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
    </div>
  );
};

export default DatasetExplorer;
