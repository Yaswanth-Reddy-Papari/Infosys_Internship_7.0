import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { 
  Award, Trophy, Clock, Zap, Download, HelpCircle, AlertCircle, 
  ChevronDown, ChevronUp, Activity, Target 
} from 'lucide-react';

// Error Boundary Component to catch rendering failures and present a professional reload card
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="glass-panel p-8 rounded-2xl border border-red-500/30 text-center max-w-xl mx-auto space-y-6 my-12 bg-red-500/5 animate-fadeIn">
          <div className="p-4 rounded-full bg-red-500/10 text-red-400 border border-red-500/20 w-16 h-16 mx-auto flex items-center justify-center">
            <AlertCircle className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-lg font-black text-white uppercase tracking-wider">Model Comparison</h2>
            <h3 className="text-sm font-bold text-red-400 mt-1">⚠️ Unable to load comparison data.</h3>
          </div>
          <p className="text-red-300 text-[11px] leading-relaxed font-mono p-3.5 bg-black/60 border border-white/5 rounded-xl max-w-full overflow-x-auto text-left">
            {this.state.error?.message || "Unknown React rendering exception."}
          </p>
          <button
            onClick={() => {
              this.setState({ hasError: false, error: null });
              window.location.reload();
            }}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-400 hover:to-rose-500 text-white font-bold text-xs uppercase transition-all shadow-[0_0_15px_rgba(239,68,68,0.3)]"
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const ModelComparison = ({ metrics }) => {
  const [expandedModel, setExpandedModel] = useState(null);
  const [loading, setLoading] = useState(true);

  // Monitor metrics load
  useEffect(() => {
    if (metrics) {
      setLoading(false);
    } else {
      const timer = setTimeout(() => {
        setLoading(false);
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [metrics]);

  // Model details dictionary
  const MODEL_METADATA = {
    "Linear Regression": {
      memory: "< 1 MB",
      useCase: "Baseline price index forecasting on small linear datasets.",
      advantages: "Extremely fast, easy to interpret, no parameters to tune.",
      disadvantages: "Cannot model non-linear interactions, highly sensitive to outliers."
    },
    "Decision Tree": {
      memory: "< 5 MB",
      useCase: "Simple non-linear rule capture on small tabular structures.",
      advantages: "Easy to follow splits, no scaling needed, handles missing data.",
      disadvantages: "High variance, extremely prone to overfitting, unstable."
    },
    "Random Forest": {
      memory: "~ 50 MB",
      useCase: "Standard price predictions on tabular e-commerce rows.",
      advantages: "Reduces overfitting, handles multi-collinearity, robust to noise.",
      disadvantages: "Heavy memory footprint, slow training speeds, slow CPU inference."
    },
    "Extra Trees": {
      memory: "~ 60 MB",
      useCase: "Pricing simulation on noisy marketplace transactions.",
      advantages: "Incredibly robust, lower variance than Random Forest, fast training.",
      disadvantages: "High storage size requirements, slightly less interpretable."
    },
    "Gradient Boosting": {
      memory: "~ 15 MB",
      useCase: "Tabular regression modeling on clean moderate rows.",
      advantages: "Very high accuracy, optimizes custom loss metrics easily.",
      disadvantages: "Sequential training limits speed, sensitive to noisy labels."
    },
    "XGBoost Regressor": {
      memory: "~ 25 MB",
      useCase: "Production pricing simulations on large datasets.",
      advantages: "State-of-the-art accuracy, built-in regularization, parallelized fitting.",
      disadvantages: "Complex tuning required, moderate compute resources needed."
    },
    "LightGBM Regressor": {
      memory: "~ 10 MB",
      useCase: "High-volume retail datasets with massive customer files.",
      advantages: "Incredibly fast training, leaf-wise accuracy gains, low RAM usage.",
      disadvantages: "Prone to overfitting on small datasets (<10,000 records)."
    },
    "CatBoost Regressor": {
      memory: "~ 20 MB",
      useCase: "Tabular datasets with heavy categorical columns (e.g. category names).",
      advantages: "Processes categories natively, excellent default parameters, avoids overfitting.",
      disadvantages: "Slower prediction latency on CPU, slower training without GPU."
    }
  };

  // 1. Loading Skeleton Screen
  if (loading) {
    return (
      <div className="space-y-8 max-w-6xl mx-auto pb-12 animate-pulse">
        <div className="h-10 w-1/3 bg-white/5 rounded-xl" />
        <div className="h-28 w-full bg-white/5 rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="h-60 bg-white/5 rounded-2xl" />
          <div className="h-60 bg-white/5 rounded-2xl" />
        </div>
        <div className="h-64 w-full bg-white/5 rounded-2xl" />
      </div>
    );
  }

  // 2. Empty State (No trained models)
  if (!metrics || Object.keys(metrics).length === 0) {
    return (
      <div className="bg-[#0b0717]/40 border border-dashed border-white/10 p-12 rounded-2xl text-center max-w-xl mx-auto space-y-5 my-12 animate-fadeIn">
        <div className="p-4 rounded-full bg-purple-500/5 text-purple-400 border border-purple-500/10 w-16 h-16 mx-auto flex items-center justify-center">
          <Award className="w-8 h-8 animate-pulse" />
        </div>
        <h3 className="text-md font-bold text-white uppercase tracking-wider">No Trained Models Found</h3>
        <p className="text-gray-400 text-xs leading-relaxed max-w-xs mx-auto">
          Train models first to compare performance. Go to the "Train Models" tab to run the ML training pipeline.
        </p>
      </div>
    );
  }

  // Defensive formatting of metrics data
  const data = Object.entries(metrics)
    .filter(([_, m]) => m && typeof m === 'object') // Filter out invalid entries
    .map(([name, m]) => ({
      name: name.replace(" Regressor", "").replace(" Regression", ""),
      fullName: name,
      r2: m['R2 Score'] !== undefined ? parseFloat(m['R2 Score']) : 0.0,
      mse: m['MSE'] !== undefined ? parseFloat(m['MSE']) : 0.0,
      rmse: m['RMSE'] !== undefined ? parseFloat(m['RMSE']) : 0.0,
      mae: m['MAE'] !== undefined ? parseFloat(m['MAE']) : 0.0,
      trainTime: m['Train Time'] !== undefined ? parseFloat(m['Train Time']) : 0.0,
      predTime: m['Prediction Time'] !== undefined ? parseFloat(m['Prediction Time']) * 1000 : 0.0
    }));

  if (data.length === 0) {
    return (
      <div className="bg-[#0b0717]/40 border border-white/5 p-8 rounded-2xl text-center max-w-xl mx-auto space-y-4 my-12">
        <AlertCircle className="w-8 h-8 text-rose-400 mx-auto" />
        <h3 className="text-white font-bold text-sm uppercase tracking-wider">No comparison data available</h3>
        <p className="text-gray-400 text-xs">The loaded metrics contains invalid formatting.</p>
      </div>
    );
  }

  const leaderboard = [...data].sort((a, b) => b.r2 - a.r2);
  const bestModel = leaderboard[0];

  const handleDownloadCSV = () => {
    try {
      let csvContent = "data:text/csv;charset=utf-8,";
      csvContent += "Rank,Model Name,R2 Score,MSE,RMSE,MAE,Training Time (s),Prediction Latency (ms),Memory Footprint,Best Use Case\n";
      leaderboard.forEach((m, idx) => {
        const meta = MODEL_METADATA[m.fullName] || MODEL_METADATA[Object.keys(MODEL_METADATA).find(k => m.fullName.includes(k))] || { memory: "N/A", useCase: "N/A" };
        csvContent += `${idx + 1},"${m.fullName}",${m.r2.toFixed(5)},${m.mse.toFixed(4)},${m.rmse.toFixed(4)},${m.mae.toFixed(4)},${m.trainTime.toFixed(4)},${m.predTime.toFixed(2)},"${meta.memory}","${meta.useCase}"\n`;
      });
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", "pricepilot_leaderboard_benchmarks.csv");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error("Failed to generate CSV export:", err);
    }
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[#0f091c]/95 border border-white/10 p-3 rounded-xl shadow-2xl backdrop-blur-md">
          <p className="text-xs font-bold text-white mb-1">{label}</p>
          {payload.map((p, idx) => (
            <p key={idx} className="text-xs" style={{ color: p.color || p.stroke }}>
              {p.name.toUpperCase()}: <span className="font-mono font-bold">{typeof p.value === 'number' ? p.value.toFixed(p.value > 10 ? 2 : 4) : p.value}</span>
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  const toggleExpand = (fullName) => {
    setExpandedModel(expandedModel === fullName ? null : fullName);
  };

  // Safe helper to check if chart data is valid
  const hasValidChartData = (arr) => arr && Array.isArray(arr) && arr.length > 0;

  return (
    <div className="space-y-8 animate-fadeIn max-w-6xl mx-auto pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/5 pb-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-purple-100 to-purple-400">
            Model Comparison Leaderboard
          </h1>
          <p className="text-gray-400 mt-1.5 text-sm">
            Evaluate validation metrics charts across 8 pricing models and inspect advantages, disadvantages, and memory usage.
          </p>
        </div>
        
        <button
          onClick={handleDownloadCSV}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/25 text-xs font-bold text-cyan-300 transition-all shrink-0 shadow-md"
        >
          <Download className="w-3.5 h-3.5" />
          Download Comparison Matrix (CSV)
        </button>
      </div>

      {/* Dynamic Model Champion Highlight */}
      <div className="bg-[#0b0717]/60 border border-white/5 p-6 rounded-2xl border-glow-neon flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden shadow-xl animate-fadeIn">
        <div className="absolute -left-10 -top-10 w-28 h-28 bg-gradient-to-br from-cyan-400 to-purple-500 rounded-full blur-3xl opacity-10" />
        
        <div className="flex items-start gap-4">
          <div className="p-3.5 rounded-xl bg-gradient-to-br from-cyan-500 to-purple-500 text-white shadow-lg">
            <Trophy className="w-6 h-6 text-yellow-300 animate-bounce" />
          </div>
          <div className="space-y-1">
            <span className="text-[10px] text-cyan-400 uppercase tracking-widest font-black block">Leaderboard Winner (Champion)</span>
            <h3 className="text-xl font-black text-white">{bestModel?.fullName ?? "Unavailable"}</h3>
            <p className="text-xs text-gray-400 leading-normal">
              Best overall metrics. Automatically selected as the production pricing generator.
            </p>
          </div>
        </div>
        
        <div className="flex gap-6 md:border-l border-white/10 md:pl-8">
          <div className="space-y-0.5">
            <span className="text-[9px] text-gray-500 uppercase tracking-wider font-bold">Winner R² Score</span>
            <p className="text-lg font-mono font-bold text-emerald-400">{bestModel?.r2?.toFixed(5) ?? "N/A"}</p>
          </div>
          <div className="space-y-0.5">
            <span className="text-[9px] text-gray-500 uppercase tracking-wider font-bold">MSE</span>
            <p className="text-lg font-mono font-bold text-purple-400">{bestModel?.mse?.toLocaleString(undefined, { maximumFractionDigits: 1 }) ?? "N/A"}</p>
          </div>
          <div className="space-y-0.5">
            <span className="text-[9px] text-gray-500 uppercase tracking-wider font-bold">Train Duration</span>
            <p className="text-lg font-mono font-bold text-cyan-400">{bestModel?.trainTime?.toFixed(3) ?? "N/A"}s</p>
          </div>
        </div>
      </div>

      {/* Graphical Comparisons Matrix of Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* 1. R2 Score */}
        <div className="bg-[#0b0717]/60 border border-white/5 p-5 rounded-2xl space-y-3 shadow-md">
          <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-purple-400" />
            1. R² Accuracy Score Leaderboard
          </h4>
          <div className="h-48">
            {hasValidChartData(leaderboard) ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={leaderboard} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                  <XAxis dataKey="name" stroke="#666" fontSize={8} tickLine={false} />
                  <YAxis stroke="#666" fontSize={9} tickLine={false} domain={[0, 1]} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="r2" name="R2 Score" fill="#a855f7" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full bg-white/5 rounded-xl text-gray-500 text-xs font-semibold">
                No comparison data available.
              </div>
            )}
          </div>
        </div>

        {/* 2. RMSE */}
        <div className="bg-[#0b0717]/60 border border-white/5 p-5 rounded-2xl space-y-3 shadow-md">
          <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-rose-400" />
            2. Root Mean Squared Error (RMSE)
          </h4>
          <div className="h-48">
            {hasValidChartData(leaderboard) ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={leaderboard} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                  <XAxis dataKey="name" stroke="#666" fontSize={8} tickLine={false} />
                  <YAxis stroke="#666" fontSize={9} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="rmse" name="RMSE" fill="#f43f5e" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full bg-white/5 rounded-xl text-gray-500 text-xs font-semibold">
                No comparison data available.
              </div>
            )}
          </div>
        </div>

        {/* 3. MAE */}
        <div className="bg-[#0b0717]/60 border border-white/5 p-5 rounded-2xl space-y-3 shadow-md">
          <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5 text-yellow-400" />
            3. Mean Absolute Error (MAE)
          </h4>
          <div className="h-48">
            {hasValidChartData(leaderboard) ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={leaderboard} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                  <XAxis dataKey="name" stroke="#666" fontSize={8} tickLine={false} />
                  <YAxis stroke="#666" fontSize={9} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="mae" name="MAE" fill="#fbbf24" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full bg-white/5 rounded-xl text-gray-500 text-xs font-semibold">
                No comparison data available.
              </div>
            )}
          </div>
        </div>

        {/* 4. Prediction Latency */}
        <div className="bg-[#0b0717]/60 border border-white/5 p-5 rounded-2xl space-y-3 shadow-md">
          <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-cyan-400" />
            4. Prediction Time Latency (Milliseconds)
          </h4>
          <div className="h-48">
            {hasValidChartData(leaderboard) ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={leaderboard} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                  <XAxis dataKey="name" stroke="#666" fontSize={8} tickLine={false} />
                  <YAxis stroke="#666" fontSize={9} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="predTime" name="Prediction Time (ms)" fill="#22d3ee" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full bg-white/5 rounded-xl text-gray-500 text-xs font-semibold">
                No comparison data available.
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Comprehensive Ranked Models Table */}
      <div className="bg-[#0b0717]/60 border border-white/5 p-6 rounded-2xl shadow-xl overflow-hidden">
        <div className="border-b border-white/5 pb-4 mb-4">
          <h3 className="text-sm font-black text-white uppercase tracking-wider">Ranked Pipeline Specifications Matrix</h3>
          <p className="text-xs text-gray-500 mt-1">Click on any model row below to view training memory footprints, use cases, advantages, and disadvantages.</p>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-300">
            <thead className="text-[10px] text-gray-400 uppercase bg-white/5 tracking-wider border-b border-white/10">
              <tr>
                <th className="py-3 px-4 text-center">Rank</th>
                <th className="py-3 px-4">Model Name</th>
                <th className="py-3 px-4 text-center">R² Score</th>
                <th className="py-3 px-4 text-center">RMSE</th>
                <th className="py-3 px-4 text-center">MAE</th>
                <th className="py-3 px-4 text-center">Train Time</th>
                <th className="py-3 px-4 text-center">Pred Latency</th>
                <th className="py-3 px-4 text-center">Memory Size</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {leaderboard.map((model, idx) => {
                const isBest = model.fullName === bestModel?.fullName;
                const isExpanded = expandedModel === model.fullName;
                const meta = MODEL_METADATA[model.fullName] || MODEL_METADATA[Object.keys(MODEL_METADATA).find(k => model.fullName.includes(k))] || {
                  memory: "N/A", useCase: "N/A", advantages: "N/A", disadvantages: "N/A"
                };

                return (
                  <React.Fragment key={idx}>
                    {/* Primary Row */}
                    <tr 
                      onClick={() => toggleExpand(model.fullName)}
                      className={`transition-colors cursor-pointer group ${
                        isBest ? 'bg-purple-500/5 text-white font-semibold' : 'hover:bg-white/5'
                      }`}
                    >
                      <td className="py-4 px-4 text-center font-mono font-bold text-gray-400">#{idx + 1}</td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2">
                          {isBest && <Trophy className="w-3.5 h-3.5 text-yellow-400 shrink-0" />}
                          <span className="group-hover:text-purple-400 transition-colors">{model?.fullName ?? "Unknown Model"}</span>
                          {isBest && <span className="text-[8px] bg-yellow-400/20 text-yellow-400 border border-yellow-400/30 px-1 py-0.2 rounded font-black uppercase tracking-widest shrink-0">Champ</span>}
                        </div>
                      </td>
                      <td className={`py-4 px-4 font-mono text-center font-bold ${isBest ? 'text-emerald-400' : 'text-gray-300'}`}>
                        {model?.r2?.toFixed(5) ?? "0.00000"}
                      </td>
                      <td className="py-4 px-4 font-mono text-center text-xs">{model?.rmse?.toFixed(2) ?? "0.00"}</td>
                      <td className="py-4 px-4 font-mono text-center text-xs">{model?.mae?.toFixed(2) ?? "0.00"}</td>
                      <td className="py-4 px-4 text-center font-mono text-xs">
                        <span className="flex items-center justify-center gap-1 text-rose-400">
                          <Clock className="w-3 h-3" />
                          {model?.trainTime?.toFixed(3) ?? "0.000"}s
                        </span>
                      </td>
                      <td className="py-4 px-4 text-center font-mono text-cyan-400 text-xs">
                        <span className="flex items-center justify-center gap-1">
                          <Zap className="w-3 h-3" />
                          {model?.predTime?.toFixed(2) ?? "0.00"} ms
                        </span>
                      </td>
                      <td className="py-4 px-4 text-center font-mono text-xs text-purple-400 font-bold">
                        {meta.memory}
                      </td>
                      <td className="py-4 px-4 text-center">
                        <div className="text-gray-500 hover:text-white transition-colors flex items-center justify-center">
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </div>
                      </td>
                    </tr>

                    {/* Detailed Expanded Row */}
                    {isExpanded && (
                      <tr className="bg-black/50 border-t border-purple-500/10">
                        <td colSpan="9" className="py-4 px-6">
                          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 text-xs text-gray-300 animate-fadeIn">
                            
                            {/* Best Use Case */}
                            <div className="space-y-1.5 p-3 rounded-xl bg-blue-500/5 border border-blue-500/10">
                              <span className="text-[9px] text-blue-400 font-black uppercase tracking-wider block">Best Use Case</span>
                              <p className="leading-relaxed">{meta.useCase}</p>
                            </div>

                            {/* Advantages */}
                            <div className="space-y-1.5 p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/10 md:col-span-1.5">
                              <span className="text-[9px] text-emerald-400 font-black uppercase tracking-wider block">Advantages</span>
                              <p className="leading-relaxed text-emerald-200">✔️ {meta.advantages}</p>
                            </div>

                            {/* Disadvantages */}
                            <div className="space-y-1.5 p-3 rounded-xl bg-rose-500/5 border border-rose-500/10 md:col-span-1.5">
                              <span className="text-[9px] text-rose-400 font-black uppercase tracking-wider block">Disadvantages</span>
                              <p className="leading-relaxed text-rose-200">❌ {meta.disadvantages}</p>
                            </div>

                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// Wrap component inside the Error Boundary for maximum reliability
const ModelComparisonWithErrorBoundary = (props) => (
  <ErrorBoundary>
    <ModelComparison {...props} />
  </ErrorBoundary>
);

export default ModelComparisonWithErrorBoundary;
