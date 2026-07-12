import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { LineChart as ChartIcon, Sparkles, TrendingUp, TrendingDown, HelpCircle, ShoppingBag } from 'lucide-react';
import { getApiUrl } from '../config';

const DemandForecast = ({ categories }) => {
  const [formData, setFormData] = useState({
    category: '',
    month: '7',
    previous_orders: '',
    price: ''
  });

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (categories && categories.length > 0 && !formData.category) {
      setFormData(prev => ({ ...prev, category: categories[0] }));
    }
  }, [categories]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);

    const monthVal = parseInt(formData.month);
    const prevOrdersVal = parseInt(formData.previous_orders);
    const priceVal = parseFloat(formData.price);

    if (isNaN(prevOrdersVal) || prevOrdersVal < 0 || isNaN(priceVal) || priceVal <= 0) {
      setError("Please enter valid positive values for previous orders and price.");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(getApiUrl('/forecast-demand'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: formData.category,
          month: monthVal,
          previous_orders: prevOrdersVal,
          price: priceVal
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Demand forecasting request failed.");
      }

      const data = await response.json();
      setResult(data);
    } catch (err) {
      setError(err.message || "Failed to connect to backend server. Make sure server is trained and running.");
    } finally {
      setLoading(false);
    }
  };

  // Construct chart data for comparison if result exists
  const chartData = result ? [
    { name: 'Prior Demand', units: result.previous_orders, fill: '#6366f1' },
    { name: 'Predicted Demand', units: result.predicted_demand, fill: result.trend === 'Increasing' ? '#10b981' : '#f43f5e' }
  ] : [];

  return (
    <div className="space-y-8 animate-fadeIn max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-gray-200 to-purple-400">
          AI Demand Forecasting
        </h1>
        <p className="text-gray-400 mt-1">
          Predict future purchase volumes and consumer sales indices based on seasonal trends and pricing elasticities.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        {/* Form panel */}
        <form onSubmit={handleSubmit} className="glass-panel p-6 rounded-2xl border-glow-purple space-y-5">
          <h3 className="text-md font-bold text-white flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-purple-400" />
            Demand Prediction Input
          </h3>

          <div className="space-y-4">
            {/* Category */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Product Category</label>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-black/60 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-purple-500 transition-colors"
              >
                {categories.map((cat, idx) => (
                  <option key={idx} value={cat} className="bg-[#0f0a1c] text-white">
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Month */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Forecast Month</label>
              <select
                name="month"
                value={formData.month}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-black/60 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-purple-500 transition-colors"
              >
                {[
                  { v: 1, l: 'January' }, { v: 2, l: 'February' }, { v: 3, l: 'March' }, { v: 4, l: 'April' },
                  { v: 5, l: 'May' }, { v: 6, l: 'June' }, { v: 7, l: 'July' }, { v: 8, l: 'August' },
                  { v: 9, l: 'September' }, { v: 10, l: 'October' }, { v: 11, l: 'November' }, { v: 12, l: 'December' }
                ].map(m => (
                  <option key={m.v} value={m.v} className="bg-[#0f0a1c]">{m.l}</option>
                ))}
              </select>
            </div>

            {/* Previous Orders */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Previous Month Sales (Units)</label>
              <input
                type="number"
                name="previous_orders"
                value={formData.previous_orders}
                onChange={handleChange}
                placeholder="e.g. 150"
                required
                className="w-full px-4 py-2.5 bg-black/60 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-purple-500 transition-colors"
              />
            </div>

            {/* Price */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Selling Price (₹)</label>
              <input
                type="number"
                step="0.01"
                name="price"
                value={formData.price}
                onChange={handleChange}
                placeholder="e.g. 59.99"
                required
                className="w-full px-4 py-2.5 bg-black/60 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-purple-500 transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white font-bold text-sm transition-all duration-300 shadow-[0_0_25px_rgba(147,51,234,0.4)] disabled:opacity-50"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Querying time elasticities...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-200" />
                Forecast Future Demand
              </span>
            )}
          </button>
        </form>

        {/* Results / Charts panel */}
        <div className="space-y-6">
          {loading && (
            <div className="glass-panel p-8 rounded-2xl border-glow-purple flex flex-col items-center justify-center text-center space-y-4 h-96 animate-pulse">
              <div className="w-16 h-16 rounded-full border-4 border-purple-500/20 border-t-purple-500 animate-spin" />
              <p className="text-gray-400 text-sm">Running RandomForestRegressor demand forecasting inference...</p>
            </div>
          )}

          {!loading && !result && !error && (
            <div className="glass-panel p-8 rounded-2xl border-glow-blue flex flex-col items-center justify-center text-center space-y-4 h-96">
              <div className="p-4 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                <ChartIcon className="w-8 h-8 animate-pulse" />
              </div>
              <h3 className="text-white font-bold">Awaiting Forecasting inputs</h3>
              <p className="text-gray-400 text-sm max-w-xs">
                Fill the parameter fields on the left and submit to view forecasted purchase volumes.
              </p>
            </div>
          )}

          {error && (
            <div className="glass-panel p-8 rounded-2xl border border-red-500/30 flex flex-col items-center justify-center text-center space-y-4 h-96 bg-red-500/5">
              <div className="p-3 rounded-full bg-red-500/20 text-red-400 border border-red-500/40 font-bold text-lg">!</div>
              <h3 className="text-white font-bold">Forecasting Failed</h3>
              <p className="text-red-300 text-xs max-w-xs leading-relaxed">{error}</p>
            </div>
          )}

          {result && (
            <div className="glass-panel p-6 rounded-2xl border-glow-neon flex flex-col justify-between h-96 relative overflow-hidden animate-fadeIn">
              {/* Top status bar */}
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Predicted Future Demand</span>
                  <h3 className="text-3xl font-black text-white text-glow mt-1">
                    {result.predicted_demand.toLocaleString()} units
                  </h3>
                </div>
                
                <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                  result.trend === 'Increasing' 
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.15)]' 
                    : result.trend === 'Decreasing'
                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-400 shadow-[0_0_10px_rgba(244,63,94,0.15)]'
                    : 'bg-blue-500/10 border-blue-500/30 text-blue-400'
                }`}>
                  {result.trend === 'Increasing' ? (
                    <>
                      <TrendingUp className="w-3.5 h-3.5" /> Increasing
                    </>
                  ) : (
                    <>
                      <TrendingDown className="w-3.5 h-3.5" /> Decreasing
                    </>
                  )}
                </div>
              </div>

              {/* Demand comparison graph */}
              <div className="h-52 w-full pt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#222" />
                    <XAxis dataKey="name" stroke="#666" fontSize={11} tickLine={false} />
                    <YAxis stroke="#666" fontSize={11} tickLine={false} />
                    <Tooltip content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-[#0f091c]/95 border border-white/10 p-2.5 rounded-xl shadow-xl text-xs">
                            <span className="font-bold text-white">{payload[0].value.toLocaleString()} units</span>
                          </div>
                        );
                      }
                      return null;
                    }} />
                    <Bar dataKey="units" radius={[4, 4, 0, 0]}>
                      {chartData.map((entry, index) => (
                        <rect key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="p-3 bg-white/5 border border-white/5 rounded-xl text-[10px] text-gray-400 flex items-center justify-between mt-2">
                <span>Model Applied:</span>
                <span className="font-semibold text-purple-400">Random Forest Regressor</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DemandForecast;
