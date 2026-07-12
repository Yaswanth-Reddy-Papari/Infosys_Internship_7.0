import React, { useState, useEffect } from 'react';
import { Cpu, Play, Award, Clock, Zap, CheckCircle2, AlertTriangle, Layers, Terminal } from 'lucide-react';

const TrainModels = ({ onRetrainSuccess, showToast }) => {
  const [trainingMode, setTrainingMode] = useState('compare'); // 'single', 'compare'
  const [selectedModel, setSelectedModel] = useState('XGBoost Regressor');

  const [trainingState, setTrainingState] = useState({
    status: 'idle', // 'idle', 'running', 'completed', 'failed'
    current_model: 'None',
    progress_percentage: 0.0,
    trained_models: [],
    model_index: 0,
    total_models: 0,
    elapsed_time: 0.0,
    estimated_remaining_time: 0.0,
    logs: []
  });

  const [leaderboard, setLeaderboard] = useState([]);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);
  const [pollingActive, setPollingActive] = useState(false);

  const modelsList = [
    "Linear Regression",
    "Decision Tree",
    "Random Forest",
    "Extra Trees",
    "Gradient Boosting",
    "XGBoost Regressor",
    "CatBoost Regressor",
    "LightGBM Regressor"
  ];

  // Helper to build string progress bar
  const getStringProgressBar = (percentage) => {
    const totalBlocks = 18;
    const filledBlocks = Math.round((percentage / 100) * totalBlocks);
    const emptyBlocks = totalBlocks - filledBlocks;
    return '█'.repeat(filledBlocks) + '░'.repeat(emptyBlocks);
  };

  // Poll status endpoint
  useEffect(() => {
    let intervalId;
    if (pollingActive) {
      intervalId = setInterval(async () => {
        try {
          const res = await fetch('http://localhost:8000/api/train/status');
          if (res.ok) {
            const data = await res.json();
            setTrainingState(data);
            
            if (data.status === 'completed') {
              setPollingActive(false);
              showToast('success', 'Training session completed successfully!');
              fetchLeaderboard();
              onRetrainSuccess(); // Update global stats
            } else if (data.status === 'failed') {
              setPollingActive(false);
              showToast('error', 'Model training pipeline failed. Review logs.');
            }
          }
        } catch (err) {
          console.error("Error polling training status:", err);
        }
      }, 1000);
    }
    return () => clearInterval(intervalId);
  }, [pollingActive]);

  // Load status on mount to check if a task is already running in background
  useEffect(() => {
    const checkCurrentStatus = async () => {
      try {
        const res = await fetch('http://localhost:8000/api/train/status');
        if (res.ok) {
          const data = await res.json();
          setTrainingState(data);
          if (data.status === 'running') {
            setPollingActive(true);
          } else {
            fetchLeaderboard();
          }
        }
      } catch (err) {
        console.error(err);
      }
    };
    checkCurrentStatus();
  }, []);

  const fetchLeaderboard = async () => {
    setLoadingLeaderboard(true);
    try {
      const res = await fetch('http://localhost:8000/api/metrics');
      if (res.ok) {
        const data = await res.json();
        const formatted = Object.entries(data).map(([name, m]) => ({
          name,
          r2: m['R2 Score'] || 0,
          mse: m['MSE'] || 0,
          rmse: m['RMSE'] || 0,
          mae: m['MAE'] || 0,
          trainTime: m['Train Time'] || 0,
          predTime: (m['Prediction Time'] || 0) * 1000 // in ms
        })).sort((a, b) => b.r2 - a.r2); // Rank by R2 descending
        
        setLeaderboard(formatted);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingLeaderboard(false);
    }
  };

  const handleStartTraining = async () => {
    setTrainingState(prev => ({
      ...prev,
      status: 'running',
      current_model: trainingMode === 'single' ? selectedModel : 'Initializing...',
      progress_percentage: 0,
      trained_models: [],
      model_index: 0,
      total_models: trainingMode === 'single' ? 1 : 8,
      elapsed_time: 0,
      estimated_remaining_time: trainingMode === 'single' ? 10.0 : 40.0,
      logs: ['Triggering training session...']
    }));
    setLeaderboard([]);
    setPollingActive(true);
    
    try {
      const body = {
        mode: trainingMode,
        selected_model: trainingMode === 'single' ? selectedModel : ''
      };
      
      const res = await fetch('http://localhost:8000/api/train', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      
      if (!res.ok) throw new Error("Training launch failed");
      showToast('info', 'Model training triggered in background. Monitor progress below.');
    } catch (err) {
      setPollingActive(false);
      setTrainingState(prev => ({ ...prev, status: 'idle', current_model: 'None' }));
      showToast('error', err.message || 'Failed to trigger training session.');
    }
  };

  const bestModelName = leaderboard.length > 0 ? leaderboard[0].name : '';

  return (
    <div className="space-y-8 animate-fadeIn max-w-5xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-gray-200 to-purple-400">
          Model Training & Optimization Pipeline
        </h1>
        <p className="text-gray-400 mt-1">
          Train a single algorithm or sequentially execute comparisons over all 8 models in the background.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Controls Panel (Left 5 Columns) */}
        <div className="lg:col-span-5 bg-black/40 border border-white/5 p-6 rounded-2xl border-glow-purple space-y-6">
          <h3 className="text-md font-bold text-white flex items-center gap-2">
            <Cpu className="w-4 h-4 text-purple-400" />
            Choose Training Mode
          </h3>

          <div className="space-y-4">
            {/* Mode selection radio group */}
            <div className="flex gap-4 p-2 bg-white/5 border border-white/5 rounded-xl">
              <label className="flex-1 flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer text-xs font-semibold text-gray-300 hover:text-white hover:bg-white/5 transition-all">
                <input
                  type="radio"
                  name="training_mode"
                  checked={trainingMode === 'single'}
                  onChange={() => setTrainingMode('single')}
                  disabled={trainingState.status === 'running'}
                  className="accent-purple-500"
                />
                Train Single Model
              </label>
              <label className="flex-1 flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer text-xs font-semibold text-gray-300 hover:text-white hover:bg-white/5 transition-all">
                <input
                  type="radio"
                  name="training_mode"
                  checked={trainingMode === 'compare'}
                  onChange={() => setTrainingMode('compare')}
                  disabled={trainingState.status === 'running'}
                  className="accent-purple-500"
                />
                Compare All Models
              </label>
            </div>

            {/* Single Model selection dropdown */}
            {trainingMode === 'single' && (
              <div className="space-y-1.5 animate-fadeIn">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Select Algorithm</label>
                <select
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                  disabled={trainingState.status === 'running'}
                  className="w-full px-4 py-2.5 bg-black/60 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-purple-500 transition-colors"
                >
                  {modelsList.map((m, idx) => (
                    <option key={idx} value={m} className="bg-[#0f0a1c] text-white">
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Action Trigger Button */}
            <button
              onClick={handleStartTraining}
              disabled={trainingState.status === 'running'}
              className="w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-sm transition-all shadow-[0_0_20px_rgba(147,51,234,0.3)] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Play className="w-4 h-4 fill-white" />
              {trainingState.status === 'running' 
                ? 'Fitting Pipeline...' 
                : trainingMode === 'single' 
                  ? 'Train Selected Model' 
                  : 'Compare All Models'}
            </button>

            <div className="p-4 bg-white/5 border border-white/5 rounded-xl text-xs text-gray-400 leading-relaxed space-y-2">
              <span className="font-bold text-white flex items-center gap-1">
                <Layers className="w-3.5 h-3.5 text-purple-400" />
                Pipeline details
              </span>
              <p>
                To prevent client latency spikes, model fitting tasks execute asynchronously. Continuous values are preprocessed on an 80/20 train/validation split.
              </p>
            </div>
          </div>

          {/* Real-time Progress Bar */}
          {trainingState.status !== 'idle' && (
            <div className="space-y-4 border-t border-white/5 pt-4 animate-fadeIn">
              <div className="flex justify-between items-center text-xs">
                <span className="text-gray-400">Current Model: <strong className="text-white">{trainingState.current_model}</strong></span>
                <span className="text-purple-400 font-bold font-mono">{trainingState.progress_percentage}%</span>
              </div>
              
              {/* String Progress block representation */}
              <div className="font-mono text-xs text-purple-400 text-center tracking-wider bg-black/40 py-1.5 rounded-lg border border-purple-500/10">
                {getStringProgressBar(trainingState.progress_percentage)}
              </div>

              {/* Graphical progress */}
              <div className="w-full h-2.5 bg-white/10 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-purple-500 to-cyan-400 transition-all duration-500 shadow-[0_0_8px_#a855f7]"
                  style={{ width: `${trainingState.progress_percentage}%` }}
                />
              </div>

              {/* Status details Grid */}
              <div className="grid grid-cols-2 gap-4 text-xs bg-white/5 p-3 rounded-xl font-medium">
                <div>
                  <span className="block text-[9px] text-gray-500 font-bold uppercase tracking-wider mb-0.5">Elapsed Time</span>
                  <span className="font-mono font-bold text-white flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-rose-500" />
                    {trainingState.elapsed_time}s
                  </span>
                </div>
                <div>
                  <span className="block text-[9px] text-gray-500 font-bold uppercase tracking-wider mb-0.5">Est. Remaining</span>
                  <span className="font-mono font-bold text-cyan-400 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-cyan-400" />
                    {trainingState.status === 'completed' ? '0s' : `${trainingState.estimated_remaining_time}s`}
                  </span>
                </div>
                <div className="col-span-2 border-t border-white/5 pt-2 flex justify-between">
                  <span className="text-gray-400">Fitting Queue Index:</span>
                  <span className="font-bold text-white font-mono">{trainingState.model_index} of {trainingState.total_models}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Console Logs / Leaderboard Output (Right 7 Columns) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Live Console Log output stream */}
          {trainingState.status === 'running' && (
            <div className="glass-panel p-5 rounded-2xl border border-white/5 min-h-[400px] flex flex-col justify-between space-y-4">
              <span className="px-3 py-1 rounded-full bg-purple-500/10 text-purple-300 text-[10px] font-bold uppercase tracking-wider border border-purple-500/20 w-fit flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5" />
                Live Pipelines Console Logs
              </span>

              <div className="flex-1 space-y-2 overflow-y-auto max-h-[280px] font-mono text-[11px] text-gray-400 p-3 bg-black/60 border border-white/5 rounded-xl">
                {trainingState.logs && trainingState.logs.map((logLine, idx) => (
                  <p key={idx} className={logLine.startsWith('[COMPLETED]') ? 'text-emerald-400' : logLine.includes('CRITICAL') ? 'text-rose-500' : 'text-gray-300'}>
                    &gt; {logLine}
                  </p>
                ))}
                {trainingState.current_model !== 'None' && trainingState.status === 'running' && (
                  <p className="text-purple-400 animate-pulse font-bold">
                    &gt; Training {trainingState.current_model} model...
                  </p>
                )}
              </div>
              <p className="text-[10px] text-gray-500 italic">
                Execution threads are run asynchronously over multi-core workers (n_jobs=-1).
              </p>
            </div>
          )}

          {/* Empty Placeholder */}
          {trainingState.status === 'idle' && leaderboard.length === 0 && (
            <div className="glass-panel p-8 rounded-2xl border-glow-blue flex flex-col items-center justify-center text-center space-y-4 min-h-[400px]">
              <div className="p-3.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                <Cpu className="w-8 h-8" />
              </div>
              <h3 className="text-white font-bold">Model Benchmarks Not Loaded</h3>
              <p className="text-gray-400 text-sm max-w-xs leading-relaxed">
                Choose a mode and run the pipeline to populate accuracy tables.
              </p>
            </div>
          )}

          {/* Performance Leaderboard Table */}
          {leaderboard.length > 0 && trainingState.status !== 'running' && (
            <div className="glass-panel p-6 rounded-2xl border-glow-neon space-y-4 min-h-[400px] animate-fadeIn">
              <div className="flex items-center justify-between border-b border-white/5 pb-4">
                <div>
                  <h3 className="text-md font-bold text-white">Models Leaderboard</h3>
                  <p className="text-xs text-gray-500">Sorted dynamically from metrics.json</p>
                </div>
                <span className="px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-300 text-[10px] font-bold uppercase tracking-wider border border-cyan-500/20">
                  Target R² Score &gt; 0.8
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-gray-300">
                  <thead className="text-[10px] text-gray-400 uppercase bg-white/5 tracking-wider">
                    <tr>
                      <th className="py-2.5 px-3 text-center">Rank</th>
                      <th className="py-2.5 px-3">Algorithm</th>
                      <th className="py-2.5 px-3 text-center">R² Score</th>
                      <th className="py-2.5 px-3 text-center">MSE</th>
                      <th className="py-2.5 px-3 text-center">Fit Time</th>
                      <th className="py-2.5 px-3 text-center">Latency</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {leaderboard.map((row, idx) => {
                      const isChamp = row.name === bestModelName;
                      return (
                        <tr key={idx} className={isChamp ? "bg-purple-500/10 text-white font-bold" : "hover:bg-white/5"}>
                          <td className="py-2.5 px-3 text-center font-mono font-bold text-gray-400">#{idx + 1}</td>
                          <td className="py-2.5 px-3 flex items-center gap-1.5">
                            {isChamp && <Award className="w-3.5 h-3.5 text-yellow-300 shrink-0" />}
                            {row.name.replace(" Regressor", "")}
                            {isChamp && <span className="text-[7px] bg-yellow-400/20 text-yellow-400 px-1 py-0.2 rounded font-bold uppercase tracking-widest shrink-0">Champ</span>}
                          </td>
                          <td className={`py-2.5 px-3 text-center font-mono font-bold ${isChamp ? 'text-emerald-400' : 'text-gray-300'}`}>{row.r2.toFixed(5)}</td>
                          <td className="py-2.5 px-3 text-center font-mono">{row.mse.toLocaleString(undefined, { maximumFractionDigits: 1 })}</td>
                          <td className="py-2.5 px-3 text-center font-mono">
                            <span className="flex items-center justify-center gap-1">
                              <Clock className="w-3 h-3 text-rose-500" />
                              {row.trainTime.toFixed(3)}s
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono text-cyan-400">
                            <span className="flex items-center justify-center gap-1">
                              <Zap className="w-3 h-3" />
                              {row.predTime.toFixed(2)} ms
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TrainModels;
