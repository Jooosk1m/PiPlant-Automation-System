
import React from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell
} from 'recharts';
import { AnalysisResult, HealthStatus } from '../types';

interface DashboardProps {
  history: AnalysisResult[];
}

const AnalysisDashboard: React.FC<DashboardProps> = ({ history }) => {
  // Global Aggregates
  const totalPlants = history.length;
  const avgVigor = totalPlants > 0 
    ? Math.round(history.reduce((acc, curr) => acc + (curr.vigorScore || 0), 0) / totalPlants) 
    : 0;
  const totalPests = history.reduce((acc, curr) => acc + (curr.insectCount || 0), 0);
  const avgYellowing = totalPlants > 0 
    ? Math.round(history.reduce((acc, curr) => acc + (curr.colorData.yellowingFactor || 0), 0) / totalPlants) 
    : 0;
  const avgBrowning = totalPlants > 0 
    ? Math.round(history.reduce((acc, curr) => acc + (curr.colorData.browningFactor || 0), 0) / totalPlants) 
    : 0;

  const chartData = history.slice(-7).map(item => ({
    date: new Date(item.timestamp).toLocaleDateString(undefined, { weekday: 'short' }),
    confidence: item.confidence * 100,
    health: item.status === HealthStatus.HEALTHY ? 100 : 40,
    vigor: item.vigorScore
  }));

  const statusCounts = history.reduce((acc, curr) => {
    acc[curr.status] = (acc[curr.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const barData = Object.entries(statusCounts).map(([name, value]) => ({ name, value }));
  
  const COLORS = {
    [HealthStatus.HEALTHY]: '#10b981',
    [HealthStatus.DISEASE]: '#ef4444',
    [HealthStatus.NUTRIENT_DEFICIENCY]: '#f59e0b',
    [HealthStatus.STRESS]: '#3b82f6',
    [HealthStatus.UNKNOWN]: '#94a3b8'
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      {/* Biological KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard 
          label="Vigor Index" 
          value={`${avgVigor}%`} 
          icon="fa-heartbeat" 
          color="text-emerald-500"
          bg="bg-emerald-50"
          progress={avgVigor}
        />
        <KPICard 
          label="Pests Detected" 
          value={totalPests.toString()} 
          icon="fa-bug" 
          color="text-red-500"
          bg="bg-red-50"
          subtext="Total insect count"
        />
        <KPICard 
          label="Yellowing" 
          value={`${avgYellowing}%`} 
          icon="fa-leaf" 
          color="text-amber-500"
          bg="bg-amber-50"
          progress={avgYellowing}
        />
        <KPICard 
          label="Browning" 
          value={`${avgBrowning}%`} 
          icon="fa-bolt" 
          color="text-slate-500"
          bg="bg-slate-100"
          progress={avgBrowning}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Vigor Trend Line */}
        <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Biological Vigor Trend</h3>
            <span className="text-[10px] font-bold text-slate-400">LAST 7 ENTRIES</span>
          </div>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorVigor" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} domain={[0, 100]} />
                <Tooltip 
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="vigor" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorVigor)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Health Distribution Chart */}
        <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Health Distribution</h3>
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
          </div>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} layout="vertical" margin={{ left: 20 }}>
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" stroke="#64748b" fontSize={10} width={100} tickLine={false} axisLine={false} />
                <Tooltip 
                  cursor={{ fill: 'transparent' }}
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', fontSize: '12px' }}
                />
                <Bar dataKey="value" radius={[0, 8, 8, 0]} barSize={24}>
                  {barData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[entry.name as HealthStatus] || '#94a3b8'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

const KPICard = ({ label, value, icon, color, bg, progress, subtext }: any) => (
  <div className="bg-white p-5 rounded-[2rem] border border-slate-200 shadow-sm relative overflow-hidden group">
    <div className="flex items-start justify-between mb-3 relative z-10">
      <div className={`${bg} ${color} w-10 h-10 rounded-2xl flex items-center justify-center text-lg transition-transform group-hover:scale-110`}>
        <i className={`fas ${icon}`}></i>
      </div>
      <div className="text-right">
        <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</div>
        <div className={`text-2xl font-black ${color} tracking-tighter`}>{value}</div>
      </div>
    </div>
    
    {progress !== undefined ? (
      <div className="relative h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
        <div 
          className={`absolute top-0 left-0 h-full ${color.replace('text', 'bg')} transition-all duration-1000 ease-out`}
          style={{ width: `${progress}%` }}
        ></div>
      </div>
    ) : subtext ? (
      <div className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter italic">{subtext}</div>
    ) : null}
    
    <div className={`absolute -bottom-4 -right-4 text-6xl opacity-[0.03] ${color}`}>
      <i className={`fas ${icon}`}></i>
    </div>
  </div>
);

export default AnalysisDashboard;
