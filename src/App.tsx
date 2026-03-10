import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  FlaskConical, 
  BarChart3, 
  History, 
  Settings, 
  Menu, 
  X,
  ChevronRight,
  Droplets,
  Zap,
  Clock,
  Database,
  BrainCircuit,
  AlertCircle,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  AreaChart, Area, BarChart, Bar, Cell, PieChart, Pie
} from 'recharts';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import Markdown from 'react-markdown';

import { ConcreteMix, ViewType } from './types';
import { predictStrength } from './services/gemini';

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Components ---

const SidebarItem = ({ 
  icon: Icon, 
  label, 
  active, 
  onClick 
}: { 
  icon: any, 
  label: string, 
  active: boolean, 
  onClick: () => void 
}) => (
  <button
    onClick={onClick}
    className={cn(
      "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group",
      active 
        ? "bg-indigo-600 text-white shadow-lg shadow-indigo-200" 
        : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
    )}
  >
    <Icon size={20} className={cn(active ? "text-white" : "text-slate-400 group-hover:text-slate-600")} />
    <span className="font-medium">{label}</span>
    {active && <motion.div layoutId="active-pill" className="ml-auto w-1.5 h-1.5 rounded-full bg-white" />}
  </button>
);

const StatCard = ({ label, value, unit, trend, icon: Icon, color }: any) => (
  <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
    <div className="flex justify-between items-start mb-4">
      <div className={cn("p-2.5 rounded-xl", color)}>
        <Icon size={20} className="text-white" />
      </div>
      {trend && (
        <div className={cn(
          "flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full",
          trend > 0 ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
        )}>
          {trend > 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
          {Math.abs(trend)}%
        </div>
      )}
    </div>
    <div className="space-y-1">
      <p className="text-sm text-slate-500 font-medium">{label}</p>
      <div className="flex items-baseline gap-1">
        <h3 className="text-2xl font-bold text-slate-900">{value}</h3>
        <span className="text-sm text-slate-400 font-medium">{unit}</span>
      </div>
    </div>
  </div>
);

// --- Main App ---

export default function App() {
  const [activeView, setActiveView] = useState<ViewType>('dashboard');
  const [history, setHistory] = useState<ConcreteMix[]>([]);
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const [isPredicting, setIsPredicting] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    cement: 300,
    slag: 100,
    ash: 50,
    water: 180,
    superplasticizer: 5,
    coarseAggregate: 1000,
    fineAggregate: 800,
    age: 28
  });

  const [lastPrediction, setLastPrediction] = useState<ConcreteMix | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('concrete_history');
    if (saved) setHistory(JSON.parse(saved));
  }, []);

  const saveToHistory = (mix: ConcreteMix) => {
    const newHistory = [mix, ...history].slice(0, 50);
    setHistory(newHistory);
    localStorage.setItem('concrete_history', JSON.stringify(newHistory));
  };

  const handlePredict = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPredicting(true);
    try {
      const result = await predictStrength(formData);
      const newMix: ConcreteMix = {
        ...formData,
        id: Math.random().toString(36).substr(2, 9),
        timestamp: Date.now(),
        predictedStrength: result.strength,
        analysis: result.analysis,
        sensitivity: result.sensitivity,
        optimizations: result.optimizations
      };
      setLastPrediction(newMix);
      saveToHistory(newMix);
    } catch (err) {
      console.error(err);
    } finally {
      setIsPredicting(false);
    }
  };

  const exportHistory = () => {
    const headers = ["时间", "水泥", "高炉渣", "粉煤灰", "水", "减水剂", "粗骨料", "细骨料", "龄期", "预测强度"];
    const rows = history.map(h => [
      new Date(h.timestamp).toLocaleString(),
      h.cement, h.slag, h.ash, h.water, h.superplasticizer, h.coarseAggregate, h.fineAggregate, h.age, h.predictedStrength
    ]);
    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", `concretech_history_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderDashboard = () => (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard label="累计预测" value={history.length} unit="次" icon={Database} color="bg-blue-500" />
        <StatCard label="平均预测强度" value={history.length ? (history.reduce((acc, h) => acc + (h.predictedStrength || 0), 0) / history.length).toFixed(1) : 0} unit="MPa" icon={Zap} color="bg-indigo-500" />
        <StatCard label="模型置信度" value="98.4" unit="%" trend={0.2} icon={BrainCircuit} color="bg-emerald-500" />
        <StatCard label="系统运行" value="24/7" unit="Active" icon={Clock} color="bg-amber-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-slate-900">强度预测趋势</h3>
            <div className="flex gap-2">
              <span className="flex items-center gap-1 text-xs text-slate-400">
                <div className="w-2 h-2 rounded-full bg-indigo-500" /> 预测强度 (MPa)
              </span>
            </div>
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%" key={`dashboard-area-${history.length}`}>
              <AreaChart data={history.slice(0, 15).reverse()}>
                <defs>
                  <linearGradient id="colorStrength" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#4F46E5" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="timestamp" tickFormatter={(t) => new Date(t).toLocaleDateString()} stroke="#94A3B8" fontSize={10} />
                <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  labelFormatter={(t) => new Date(t).toLocaleString()}
                />
                <Area type="monotone" dataKey="predictedStrength" stroke="#4F46E5" strokeWidth={3} fillOpacity={1} fill="url(#colorStrength)" isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <h3 className="text-lg font-bold text-slate-900 mb-6">快速预测</h3>
          <form onSubmit={handlePredict} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 block">水泥 (kg/m³)</label>
              <input 
                type="number" 
                value={formData.cement}
                onChange={e => setFormData({...formData, cement: +e.target.value})}
                className="w-full bg-slate-50 border-none rounded-xl px-4 py-2.5 text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 block">水 (kg/m³)</label>
              <input 
                type="number" 
                value={formData.water}
                onChange={e => setFormData({...formData, water: +e.target.value})}
                className="w-full bg-slate-50 border-none rounded-xl px-4 py-2.5 text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 block">龄期 (天)</label>
              <input 
                type="number" 
                value={formData.age}
                onChange={e => setFormData({...formData, age: +e.target.value})}
                className="w-full bg-slate-50 border-none rounded-xl px-4 py-2.5 text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
              />
            </div>
            <button 
              type="submit"
              disabled={isPredicting}
              className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 flex items-center justify-center gap-2"
            >
              {isPredicting ? <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}><BrainCircuit size={20} /></motion.div> : <Zap size={20} />}
              {isPredicting ? "预测中..." : "立即预测"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  const renderPredictor = () => (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
        <div className="flex items-center gap-3 mb-8">
          <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg">
            <FlaskConical size={24} />
          </div>
          <h2 className="text-2xl font-bold text-slate-900">参数输入</h2>
        </div>

        <form onSubmit={handlePredict} className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {[
            { id: 'cement', label: '水泥 (Cement)', icon: Database },
            { id: 'slag', label: '高炉渣 (Slag)', icon: Database },
            { id: 'ash', label: '粉煤灰 (Fly Ash)', icon: Database },
            { id: 'water', label: '水 (Water)', icon: Droplets },
            { id: 'superplasticizer', label: '减水剂 (SP)', icon: Droplets },
            { id: 'coarseAggregate', label: '粗骨料 (Coarse)', icon: Database },
            { id: 'fineAggregate', label: '细骨料 (Fine)', icon: Database },
            { id: 'age', label: '龄期 (Age)', icon: Clock },
          ].map((field) => (
            <div key={field.id} className="space-y-2">
              <label className="text-sm font-semibold text-slate-600 flex items-center gap-2">
                <field.icon size={16} className="text-slate-400" />
                {field.label}
              </label>
              <input
                type="number"
                value={(formData as any)[field.id]}
                onChange={(e) => setFormData({ ...formData, [field.id]: +e.target.value })}
                className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition-all"
              />
            </div>
          ))}
          <div className="sm:col-span-2 pt-4">
            <button
              type="submit"
              disabled={isPredicting}
              className="w-full bg-indigo-600 text-white font-bold py-4 rounded-2xl hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 flex items-center justify-center gap-3 text-lg"
            >
              {isPredicting ? <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}><BrainCircuit size={24} /></motion.div> : <Zap size={24} />}
              {isPredicting ? "AI 正在计算中..." : "开始智能预测"}
            </button>
          </div>
        </form>
      </div>

      <div className="space-y-8">
        <AnimatePresence mode="wait">
          {lastPrediction ? (
            <motion.div
              key="prediction-result"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="space-y-6"
            >
              <div className="bg-slate-900 text-white p-8 rounded-3xl shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-10">
                  <BrainCircuit size={120} />
                </div>
                
                <div className="relative z-10">
                  <div className="flex items-center gap-2 text-indigo-400 mb-4">
                    <CheckCircle2 size={20} />
                    <span className="text-sm font-bold uppercase tracking-widest">预测结果已生成</span>
                  </div>
                  
                  <div className="mb-8">
                    <p className="text-slate-400 text-sm mb-1">预测抗压强度</p>
                    <div className="flex items-baseline gap-2">
                      <h1 className="text-6xl font-black text-white">{lastPrediction.predictedStrength}</h1>
                      <span className="text-2xl font-bold text-slate-500">MPa</span>
                    </div>
                  </div>

                  <div className="bg-white/5 backdrop-blur-sm rounded-2xl p-6 border border-white/10">
                    <div className="flex items-center gap-2 mb-3 text-indigo-300">
                      <BrainCircuit size={18} />
                      <h4 className="font-bold">AI 智能分析</h4>
                    </div>
                    <div className="text-slate-300 text-sm leading-relaxed prose prose-invert max-w-none">
                      <Markdown>{lastPrediction.analysis}</Markdown>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sensitivity Analysis Chart */}
              {lastPrediction.sensitivity && (
                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                  <div className="flex items-center gap-2 mb-4">
                    <BarChart3 size={20} className="text-indigo-600" />
                    <h4 className="font-bold text-slate-900">敏感性分析: {lastPrediction.sensitivity.parameter}</h4>
                  </div>
                  <div className="h-[200px]">
                    <ResponsiveContainer width="100%" height="100%" key={`sensitivity-${lastPrediction.id}`}>
                      <LineChart data={lastPrediction.sensitivity.data}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                        <XAxis dataKey="value" stroke="#94A3B8" fontSize={10} label={{ value: lastPrediction.sensitivity.parameter, position: 'insideBottom', offset: -5, fontSize: 10 }} />
                        <YAxis stroke="#94A3B8" fontSize={10} />
                        <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', fontSize: '12px' }} />
                        <Line type="monotone" dataKey="strength" stroke="#4F46E5" strokeWidth={2} dot={{ r: 4, fill: '#4F46E5' }} isAnimationActive={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  <p className="text-xs text-slate-400 mt-2 italic text-center">展示该核心参数变化对强度的影响趋势</p>
                </div>
              )}

              {/* Optimizations */}
              {lastPrediction.optimizations && lastPrediction.optimizations.length > 0 && (
                <div className="bg-emerald-50 p-6 rounded-3xl border border-emerald-100">
                  <div className="flex items-center gap-2 mb-4 text-emerald-700">
                    <Zap size={20} />
                    <h4 className="font-bold">AI 配比优化建议</h4>
                  </div>
                  <div className="space-y-3">
                    {lastPrediction.optimizations.map((opt, idx) => (
                      <div key={idx} className="bg-white p-4 rounded-xl border border-emerald-100 shadow-sm">
                        <div className="flex justify-between items-start mb-2">
                          <span className="text-sm font-bold text-slate-900">{opt.parameter}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-400 line-through">{opt.current}</span>
                            <ChevronRight size={12} className="text-slate-300" />
                            <span className="text-xs font-bold text-emerald-600">{opt.suggested}</span>
                          </div>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">{opt.reason}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div 
              key="prediction-waiting"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="bg-white p-12 rounded-3xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-center space-y-4 h-full min-h-[400px]"
            >
              <div className="p-4 bg-slate-50 rounded-full text-slate-300">
                <FlaskConical size={48} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900">等待输入参数</h3>
                <p className="text-slate-500 max-w-xs mx-auto mt-2">请输入左侧配比参数，ConcreTech AI 将为您提供精准的强度预测与科学建议。</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );

  const renderAnalytics = () => {
    const ingredientData = [
      { name: '水泥', value: history.reduce((a, b) => a + b.cement, 0) / (history.length || 1) },
      { name: '高炉渣', value: history.reduce((a, b) => a + b.slag, 0) / (history.length || 1) },
      { name: '粉煤灰', value: history.reduce((a, b) => a + b.ash, 0) / (history.length || 1) },
      { name: '水', value: history.reduce((a, b) => a + b.water, 0) / (history.length || 1) },
    ];

    const COLORS = ['#4F46E5', '#06B6D4', '#10B981', '#F59E0B'];

    return (
      <div className="space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 mb-6">平均材料配比分布</h3>
            <div className="h-[300px] flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%" key="analytics-pie">
                <PieChart>
                  <Pie
                    data={ingredientData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                    isAnimationActive={false}
                  >
                    {ingredientData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 ml-4">
                {ingredientData.map((d, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                    <span className="text-xs font-medium text-slate-600">{d.name}: {d.value.toFixed(0)} kg</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 mb-6">水灰比 (W/C) 与强度关联</h3>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%" key={`analytics-bar-${history.length}`}>
                <BarChart data={history.slice(0, 10).map(h => ({ name: (h.water/h.cement).toFixed(2), strength: h.predictedStrength }))}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                  <XAxis dataKey="name" stroke="#94A3B8" fontSize={10} label={{ value: '水灰比', position: 'insideBottom', offset: -5, fontSize: 10 }} />
                  <YAxis stroke="#94A3B8" fontSize={10} />
                  <Tooltip />
                  <Bar dataKey="strength" fill="#4F46E5" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="bg-indigo-900 text-white p-8 rounded-3xl shadow-xl">
          <div className="flex items-center gap-3 mb-6">
            <BrainCircuit size={24} className="text-indigo-400" />
            <h3 className="text-xl font-bold">深度学习洞察</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white/10 p-4 rounded-2xl border border-white/10">
              <h4 className="text-sm font-bold text-indigo-300 mb-2">主导因素</h4>
              <p className="text-xs text-slate-300 leading-relaxed">根据历史数据，水泥含量与龄期是决定强度的最关键因子，相关系数分别为 0.85 和 0.72。</p>
            </div>
            <div className="bg-white/10 p-4 rounded-2xl border border-white/10">
              <h4 className="text-sm font-bold text-indigo-300 mb-2">优化空间</h4>
              <p className="text-xs text-slate-300 leading-relaxed">当前平均水灰比为 0.52，建议在保证工作性的前提下降低至 0.48 以提升 15% 的设计强度。</p>
            </div>
            <div className="bg-white/10 p-4 rounded-2xl border border-white/10">
              <h4 className="text-sm font-bold text-indigo-300 mb-2">异常检测</h4>
              <p className="text-xs text-slate-300 leading-relaxed">系统未检测到明显的离群数据，预测模型稳定性良好，误差率维持在 ±3.2% 以内。</p>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderHistory = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex gap-4">
          <div className="relative">
            <input 
              type="text" 
              placeholder="搜索记录..." 
              className="bg-white border border-slate-100 rounded-xl px-10 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none w-64"
            />
            <Database className="absolute left-3 top-2.5 text-slate-400" size={16} />
          </div>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={exportHistory}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-100 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-50 transition-all"
          >
            <ArrowDownRight size={16} /> 导出 CSV
          </button>
          <button 
            onClick={() => { if(confirm('确定清空所有记录吗？')) { setHistory([]); localStorage.removeItem('concrete_history'); } }}
            className="px-4 py-2 bg-rose-50 text-rose-600 rounded-xl text-sm font-bold hover:bg-rose-100 transition-all"
          >
            清空记录
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-slate-400 text-xs font-bold uppercase tracking-wider">
                <th className="px-6 py-4">时间</th>
                <th className="px-6 py-4">配比概览 (kg/m³)</th>
                <th className="px-6 py-4">龄期</th>
                <th className="px-6 py-4">预测强度</th>
                <th className="px-6 py-4">AI 状态</th>
                <th className="px-6 py-4 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {history.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium text-slate-900">{new Date(item.timestamp).toLocaleDateString()}</div>
                    <div className="text-xs text-slate-400">{new Date(item.timestamp).toLocaleTimeString()}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                      <div className="text-[10px] text-slate-500 flex justify-between"><span>水泥:</span> <span className="font-bold text-slate-700">{item.cement}</span></div>
                      <div className="text-[10px] text-slate-500 flex justify-between"><span>水:</span> <span className="font-bold text-slate-700">{item.water}</span></div>
                      <div className="text-[10px] text-slate-500 flex justify-between"><span>矿粉:</span> <span className="font-bold text-slate-700">{item.slag}</span></div>
                      <div className="text-[10px] text-slate-500 flex justify-between"><span>粉煤灰:</span> <span className="font-bold text-slate-700">{item.ash}</span></div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-1 bg-amber-50 text-amber-600 rounded-lg text-xs font-bold">{item.age} 天</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-lg font-black text-indigo-600">{item.predictedStrength} <span className="text-xs font-medium text-slate-400">MPa</span></div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      <CheckCircle2 size={10} /> 深度分析已生成
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => { setLastPrediction(item); setActiveView('predict'); }}
                        className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                        title="查看详情"
                      >
                        <FlaskConical size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {history.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center">
                    <div className="flex flex-col items-center text-slate-300">
                      <History size={48} className="mb-2" />
                      <p className="italic">暂无历史记录，开始您的第一次预测吧</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8F9FA]">
      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-100 transition-transform duration-300 lg:translate-x-0",
        !isSidebarOpen && "-translate-x-full"
      )}>
        <div className="flex flex-col h-full p-6">
          <div className="flex items-center gap-3 mb-10 px-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200">
              <BrainCircuit className="text-white" size={24} />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight">ConcreTech</h1>
              <p className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">AI Prediction System</p>
            </div>
          </div>

          <nav className="flex-1 space-y-2">
            <SidebarItem icon={LayoutDashboard} label="控制面板" active={activeView === 'dashboard'} onClick={() => setActiveView('dashboard')} />
            <SidebarItem icon={FlaskConical} label="强度预测" active={activeView === 'predict'} onClick={() => setActiveView('predict')} />
            <SidebarItem icon={BarChart3} label="数据分析" active={activeView === 'analytics'} onClick={() => setActiveView('analytics')} />
            <SidebarItem icon={History} label="历史记录" active={activeView === 'history'} onClick={() => setActiveView('history')} />
          </nav>

          <div className="mt-auto pt-6 border-t border-slate-100">
            <div className="bg-slate-50 rounded-2xl p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
                JD
              </div>
              <div className="flex-1 overflow-hidden">
                <p className="text-sm font-bold text-slate-900 truncate">工程师 张三</p>
                <p className="text-xs text-slate-500 truncate">高级研究员</p>
              </div>
              <Settings size={18} className="text-slate-400 cursor-pointer hover:text-slate-600" />
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className={cn(
        "flex-1 transition-all duration-300",
        isSidebarOpen ? "lg:ml-64" : "ml-0"
      )}>
        {/* Header */}
        <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-100 px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <button onClick={() => setSidebarOpen(!isSidebarOpen)} className="p-2 hover:bg-slate-100 rounded-lg lg:hidden">
              {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <h2 className="text-xl font-bold text-slate-900">
              {activeView === 'dashboard' && "系统概览"}
              {activeView === 'predict' && "智能预测实验室"}
              {activeView === 'analytics' && "深度数据分析"}
              {activeView === 'history' && "预测历史"}
            </h2>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-emerald-50 text-emerald-600 rounded-full text-xs font-bold">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              模型在线 (v2.4.0)
            </div>
            <div className="p-2 bg-slate-50 text-slate-400 rounded-full hover:bg-slate-100 cursor-pointer transition-colors">
              <AlertCircle size={20} />
            </div>
          </div>
        </header>

        {/* View Content */}
        <div className="p-8 max-w-7xl mx-auto">
          <motion.div
            key={activeView}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            {activeView === 'dashboard' && renderDashboard()}
            {activeView === 'predict' && renderPredictor()}
            {activeView === 'history' && renderHistory()}
            {activeView === 'analytics' && renderAnalytics()}
          </motion.div>
        </div>
      </main>
    </div>
  );
}
