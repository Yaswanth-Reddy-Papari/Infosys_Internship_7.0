import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Cpu, HelpCircle, List } from 'lucide-react';
import { getApiUrl } from '../config';

const FeatureImportance = () => {
  const [importanceData, setImportanceData] = useState(null);
  const [selectedModel, setSelectedModel] = useState('XGBoost Regressor');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Business meaning explanations mapping for Olist features
  const FEATURE_DESCRIPTIONS = {
    "Cat Price Mean": "Average retail price of items within this category. Products inherit baseline pricing trends from their category class.",
    "Cat Price Median": "Median category listing price. Captures robust category baseline price thresholds.",
    "Freight Value": "Simulated shipping/logistics cost for the item. Shipping overhead significantly impacts the final customer price.",
    "Product Weight": "Simulated physical weight of the product in grams. Heavy products usually have higher logistics costs, raising the recommended retail price.",
    "Cat Price Std": "Price standard deviation in category. Measures the pricing variance and diversity of the category.",
    "Product Volume": "Simulated volumetric dimension. Large packages require larger box sizing, raising shipment and final retail price limits.",
    "Estimated Delivery Days": "Simulated shipping transit duration in days. Longer delivery times typically reduce price targets due to customer convenience trade-offs.",
    "Cat Price Max": "Maximum transaction price recorded. Represents the upper ceiling/luxury price limit of the category class.",
    "Cat Price Min": "Minimum transaction price recorded. Marks the discount entry-level barrier of the category class.",
    "Product Category Encoded": "Encoded category identifier. Categorical grouping factor that anchors the baseline model classification.",
    "Cat Freight Mean": "Average shipping cost paid for transactions in this category. Represents average delivery bounds for the class.",
    "Cat Freight Std": "Standard deviation of shipping cost. Measures volatility in logistics pricing for the category.",
    "Cat Freight Median": "Median shipping cost paid. Serves as a robust category-wide transport cost estimate.",
    "Cat Freight Max": "Maximum shipping cost recorded. Captures long-range or heavy logistics thresholds.",
    "Cat Freight Min": "Minimum shipping cost recorded. Indicates local or optimized shipping baselines.",
    "Freight to Weight": "Logistics cost-to-mass ratio. Captures shipping price efficiencies relative to item density.",
    "Weight to Volume": "Physical density metric. Differentiates compact heavy goods from large hollow items.",
    "Description Length": "Character length of product description text. Detailed listings often correlate with premium or complex products.",
    "Name Length": "Character length of the product title. Clear and concise titles match standard listings, while long names represent rich keyword listings.",
    "Length (cm)": "Physical length dimension of the item. Contributes to volume and packaging calculations.",
    "Width (cm)": "Physical width dimension of the item. Impacts standard shipping container layouts.",
    "Height (cm)": "Physical height dimension of the item. Affects stackability during parcel transport.",
    "Photos Qty": "Number of product photos uploaded. Listing presentation quality helps justify premium pricing brackets."
  };

  useEffect(() => {
    const fetchImportance = async () => {
      try {
        const res = await fetch(getApiUrl('/api/importance'));
        if (!res.ok) throw new Error("Failed to load feature weights");
        const data = await res.json();
        
        // Filter to only support the 5 tree models
        const supported = {};
        const targets = [
          'Random Forest', 
          'Extra Trees', 
          'XGBoost Regressor', 
          'CatBoost Regressor', 
          'LightGBM Regressor'
        ];
        
        targets.forEach(t => {
          if (data[t]) {
            supported[t] = data[t];
          } else {
            // Check alias mapping
            const key = Object.keys(data).find(k => k.toLowerCase().startsWith(t.toLowerCase().split(' ')[0]));
            if (key) {
              supported[t] = data[key];
            }
          }
        });
        
        const finalData = Object.keys(supported).length > 0 ? supported : data;
        setImportanceData(finalData);
        
        if (finalData['XGBoost Regressor']) {
          setSelectedModel('XGBoost Regressor');
        } else {
          setSelectedModel(Object.keys(finalData)[0]);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchImportance();
  }, []);

  if (loading) {
    return (
      <div className="glass-panel p-12 rounded-2xl border-glow-purple text-center max-w-xl mx-auto space-y-6 my-12 animate-pulse">
        <div className="w-12 h-12 rounded-full border-4 border-purple-500/20 border-t-purple-500 animate-spin mx-auto" />
        <p className="text-gray-400 text-sm">Loading feature importances from trained model trees...</p>
      </div>
    );
  }

  if (error || !importanceData) {
    return (
      <div className="glass-panel p-8 rounded-2xl border border-red-500/30 text-center max-w-xl mx-auto space-y-4 my-12 bg-red-500/5">
        <h3 className="text-white font-bold">Failed to Load Feature Weights</h3>
        <p className="text-red-300 text-xs">{error || 'Unknown error'}</p>
      </div>
    );
  }

  const modelImportances = importanceData[selectedModel] || {};
  const allFeatures = Object.entries(modelImportances)
    .map(([feature, weight]) => ({
      feature,
      weight: parseFloat(weight)
    }))
    .sort((a, b) => b.weight - a.weight); // Sort descending
    
  const top20Features = allFeatures.slice(0, 20);

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[#0f091c]/95 border border-white/10 p-3 rounded-xl shadow-2xl backdrop-blur-md">
          <p className="text-xs font-bold text-white mb-1">{payload[0].payload.feature}</p>
          <p className="text-xs text-purple-400 font-bold">
            RELATIVE IMPORTANCE: <span className="font-mono font-bold">{(payload[0].value * 100).toFixed(2)}%</span>
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-8 animate-fadeIn max-w-6xl mx-auto pb-12">
      {/* Header */}
      <div className="border-b border-white/5 pb-6">
        <h1 className="text-3xl font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-purple-100 to-purple-400">
          Feature Importance
        </h1>
        <p className="text-gray-400 mt-1.5 text-sm">
          Inspect splits contribution metrics across tree-based algorithms to understand simulated price forecasts.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Model Selection (Left 4 columns) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-[#0b0717]/60 border border-white/5 p-5 rounded-2xl border-glow-purple space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 uppercase tracking-wider">
              <Cpu className="w-4 h-4 text-purple-400" />
              Switch Algorithm
            </h3>

            {/* Model switch buttons */}
            <div className="space-y-1.5 max-h-[300px] overflow-y-auto pr-1">
              {Object.keys(importanceData).map((modelName) => (
                <button
                  key={modelName}
                  onClick={() => setSelectedModel(modelName)}
                  className={`w-full text-left px-4 py-3 rounded-xl border transition-all text-xs font-bold ${
                    selectedModel === modelName
                      ? 'bg-purple-600/25 border-purple-500 text-white shadow-[0_0_15px_rgba(168,85,247,0.2)]'
                      : 'bg-white/5 border-white/5 text-gray-400 hover:border-white/10 hover:text-white'
                  }`}
                >
                  {modelName.replace(" Regressor", "")}
                </button>
              ))}
            </div>

            <div className="p-4 bg-white/5 rounded-xl border border-white/5 text-xs text-gray-400 leading-relaxed space-y-2">
              <span className="font-bold text-white flex items-center gap-1 font-semibold uppercase tracking-wider text-[10px]">
                <HelpCircle className="w-3.5 h-3.5 text-purple-400" />
                Information Gain
              </span>
              <p>
                The normalized split values display how critical each engineered constraint is in reducing Mean Squared Error (MSE) bounds during tree partitioning.
              </p>
            </div>
          </div>
        </div>

        {/* Feature Importance Bar Chart (Right 8 columns) */}
        <div className="lg:col-span-8 bg-[#0b0717]/60 border border-white/5 p-6 rounded-2xl border-glow-neon space-y-4">
          <div className="flex items-center justify-between border-b border-white/5 pb-4">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">{selectedModel.replace(" Regressor", "")} Top 20 Features</h3>
              <p className="text-xs text-gray-500">Sorted descending by relative split weights</p>
            </div>
            <span className="px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-300 text-[10px] font-bold uppercase tracking-wider border border-cyan-500/20">
              Entropy Reductions
            </span>
          </div>

          <div className="h-[480px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={top20Features}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 35, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#222" horizontal={false} />
                <XAxis type="number" stroke="#666" fontSize={10} tickLine={false} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} />
                <YAxis type="category" dataKey="feature" stroke="#666" fontSize={10} tickLine={false} width={130} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.02)' }} />
                <Bar dataKey="weight" fill="url(#impGrad2)" radius={[0, 4, 4, 0]} />
                <defs>
                  <linearGradient id="impGrad2" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#a855f7" stopOpacity={0.8} />
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Feature Descriptions Glossary Section */}
      <div className="bg-[#0b0717]/60 border border-white/5 p-6 rounded-2xl space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2 uppercase tracking-wider">
          <List className="w-4 h-4 text-purple-400" />
          Feature Business Meanings & Split Weights Glossary
        </h3>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-gray-300">
            <thead className="text-[10px] text-gray-400 uppercase bg-white/5 tracking-wider border-b border-white/10">
              <tr>
                <th className="py-3 px-4 text-center">Rank</th>
                <th className="py-3 px-4">Feature</th>
                <th className="py-3 px-4 text-center">Importance</th>
                <th className="py-3 px-4">Business Meaning & Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {top20Features.map((row, idx) => (
                <tr key={idx} className="hover:bg-white/5 transition-colors">
                  <td className="py-3.5 px-4 text-center font-mono font-bold text-gray-400">#{idx + 1}</td>
                  <td className="py-3.5 px-4 font-bold text-white">{row.feature}</td>
                  <td className="py-3.5 px-4 text-center font-mono font-bold text-cyan-400">
                    {(row.weight * 100).toFixed(3)}%
                  </td>
                  <td className="py-3.5 px-4 text-gray-300 leading-relaxed max-w-xl">
                    {FEATURE_DESCRIPTIONS[row.feature] || "Engineered simulation attribute used to split tree regression branches."}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default FeatureImportance;
