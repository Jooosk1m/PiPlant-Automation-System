
import React, { useState, useMemo, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { AnalysisResult, HealthStatus, DailyHeight } from '../types';
import { analyzePlantImage } from '../geminiService';
import BotanistChat from './BotanistChat';

interface ResultCardProps {
  result: AnalysisResult;
  onDelete?: () => void;
  onUpdate?: (updated: AnalysisResult) => void;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onDelete, onUpdate }) => {
  const [showChat, setShowChat] = useState(false);
  const [isEditingLogs, setIsEditingLogs] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [isEditingDate, setIsEditingDate] = useState(false);
  const [isReanalyzing, setIsReanalyzing] = useState(false);
  const [nickname, setNickname] = useState(result.plantNickname || '');
  const [tempDate, setTempDate] = useState(result.plantingDate ? new Date(result.plantingDate).toISOString().split('T')[0] : '');
  const [tempDailyHeights, setTempDailyHeights] = useState<DailyHeight[]>([]);

  useEffect(() => {
    if (result.dailyHeights) {
      setTempDailyHeights(result.dailyHeights);
    }
    setNickname(result.plantNickname || '');
    setTempDate(result.plantingDate ? new Date(result.plantingDate).toISOString().split('T')[0] : '');
  }, [result]);

  const plantAgeDays = useMemo(() => {
    if (!result.plantingDate) return 0;
    const diff = Date.now() - result.plantingDate;
    return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
  }, [result.plantingDate]);

  const displayDailyData = useMemo(() => {
    const data: DailyHeight[] = [];
    for (let i = 0; i <= plantAgeDays; i++) {
      const existing = tempDailyHeights.find(d => d.day === i);
      data.push({ day: i, value: existing?.value || 0 });
    }
    return data;
  }, [plantAgeDays, tempDailyHeights]);

  const handleTempHeightChange = (day: number, val: string) => {
    const numericVal = parseFloat(val);
    const safeVal = isNaN(numericVal) ? 0 : numericVal;
    
    setTempDailyHeights(prev => {
      const existingIdx = prev.findIndex(d => d.day === day);
      if (existingIdx > -1) {
        const updated = [...prev];
        updated[existingIdx] = { day, value: safeVal };
        return updated;
      } else {
        return [...prev, { day, value: safeVal }].sort((a, b) => a.day - b.day);
      }
    });
  };

  const handleSaveLogs = () => {
    if (!onUpdate) return;
    const sortedLogs = [...tempDailyHeights].sort((a, b) => a.day - b.day);
    const lastEntry = sortedLogs[sortedLogs.length - 1];
    const newCurrentHeight = lastEntry ? lastEntry.value : result.currentHeight;
    const weeks = Math.max(0.1, plantAgeDays / 7);
    const newGrowthRate = parseFloat((newCurrentHeight! / weeks).toFixed(2));

    onUpdate({
      ...result,
      dailyHeights: sortedLogs,
      currentHeight: newCurrentHeight,
      growthRate: newGrowthRate
    });
    setIsEditingLogs(false);
  };

  const handleNameSave = () => {
    if (onUpdate) {
      onUpdate({ ...result, plantNickname: nickname });
    }
    setIsEditingName(false);
  };

  const handleDateSave = () => {
    if (onUpdate && tempDate) {
      onUpdate({ ...result, plantingDate: new Date(tempDate).getTime() });
    }
    setIsEditingDate(false);
  };

  const handleImageUpdate = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && onUpdate) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = (reader.result as string).split(',')[1];
        setIsReanalyzing(true);
        try {
          const newAnalysis = await analyzePlantImage(base64);
          const updatedRecord: AnalysisResult = {
            ...newAnalysis,
            id: result.id,
            plantNickname: result.plantNickname,
            plantingDate: result.plantingDate,
            currentHeight: result.currentHeight,
            dailyHeights: result.dailyHeights,
            growthRate: result.growthRate
          };
          onUpdate(updatedRecord);
        } catch (error) {
          console.error("Re-analysis failed:", error);
          alert("Image analysis failed. Please try a clearer picture.");
        } finally {
          setIsReanalyzing(false);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const getStatusColor = (status: HealthStatus) => {
    switch (status) {
      case HealthStatus.HEALTHY: return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case HealthStatus.DISEASE: return 'bg-red-100 text-red-700 border-red-200';
      case HealthStatus.NUTRIENT_DEFICIENCY: return 'bg-amber-100 text-amber-700 border-amber-200';
      case HealthStatus.STRESS: return 'bg-blue-100 text-blue-700 border-blue-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getPlantAgeText = (timestamp: number) => {
    const diff = Date.now() - timestamp;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days < 0) return "Future";
    if (days < 7) return `${days}d`;
    const weeks = Math.floor(days / 7);
    const remDays = days % 7;
    return `${weeks}w ${remDays}d`;
  };

  return (
    <div className={`space-y-4 md:space-y-6 relative group transition-opacity ${isReanalyzing ? 'opacity-50' : ''}`}>
      {isReanalyzing && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-white/20 backdrop-blur-[2px]">
          <div className="flex flex-col items-center gap-4">
            <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-[10px] font-black text-emerald-700 uppercase tracking-widest bg-white/80 px-4 py-2 rounded-full shadow-lg">Updating...</span>
          </div>
        </div>
      )}

      {showChat && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 md:p-4 bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-md h-[90vh] md:h-[600px] animate-in zoom-in-95 duration-200">
            <BotanistChat diagnosis={result} onClose={() => setShowChat(false)} />
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row gap-4 md:gap-6">
        <div className="w-full md:w-1/3 relative overflow-hidden rounded-2xl border-4 border-white shadow-md group/img">
          <img src={result.imageUrl} alt="Captured Foliage" className="w-full aspect-square object-cover" />
          
          <label className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center text-white opacity-0 group-hover/img:opacity-100 md:opacity-0 md:group-hover/img:opacity-100 transition-opacity cursor-pointer">
            <i className="fas fa-camera text-2xl mb-2"></i>
            <span className="text-[10px] font-black uppercase tracking-widest">Update Photo</span>
            <input type="file" className="hidden" accept="image/*" onChange={handleImageUpdate} />
          </label>

          <div className="absolute top-2 right-2 bg-black/50 backdrop-blur-sm text-white px-2 py-1 rounded text-[7px] font-mono tracking-tighter uppercase">
            ID: {result.id.substring(0,6)}
          </div>
          
          <div className="absolute bottom-2 left-2 flex gap-1">
            {isEditingName ? (
              <div className="bg-white p-1 rounded-lg shadow-lg flex items-center gap-1 border border-emerald-200">
                <input 
                  autoFocus
                  type="text" 
                  value={nickname} 
                  onChange={(e) => setNickname(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleNameSave()}
                  className="bg-slate-50 border-none px-2 py-1 text-[10px] font-bold text-slate-800 outline-none w-24 rounded"
                />
                <button onClick={handleNameSave} className="w-5 h-5 bg-emerald-600 text-white rounded flex items-center justify-center hover:bg-emerald-700">
                  <i className="fas fa-check text-[8px]"></i>
                </button>
              </div>
            ) : (
              <button 
                onClick={() => setIsEditingName(true)}
                className="bg-emerald-600 text-white px-2.5 py-1 rounded-lg text-[10px] font-bold shadow-lg flex items-center gap-2 hover:bg-emerald-700 transition-colors"
              >
                <i className="fas fa-tag"></i>{result.plantNickname || "Add Name"}
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-xl md:text-2xl font-black text-slate-800 leading-none">{result.plantType || "Unidentified"}</h2>
              <p className="text-[10px] md:text-xs text-emerald-700 italic font-medium mt-1">{result.scientificName}</p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setShowChat(true)} className="p-2 md:px-3 md:py-1.5 bg-emerald-600 text-white text-[9px] font-black uppercase rounded-lg shadow-lg shadow-emerald-200 active:scale-95 transition-all">
                <i className="fas fa-comment md:mr-2"></i><span className="hidden md:inline">Consult AI</span>
              </button>
              {onDelete && (
                <button onClick={onDelete} className="p-2 text-slate-300 hover:text-red-500 transition-colors active:scale-90">
                  <i className="fas fa-trash-alt"></i>
                </button>
              )}
            </div>
          </div>
          
          <div className="flex flex-wrap gap-2">
            <span className={`px-3 py-1 rounded-full border text-[9px] font-black uppercase tracking-wider ${getStatusColor(result.status)}`}>
              {result.status}
            </span>
            <span className={`px-3 py-1 rounded-full border text-[9px] font-black uppercase tracking-wider bg-slate-100 text-slate-700 border-slate-200 flex items-center gap-1.5`}>
              <i className="fas fa-heartbeat text-emerald-500"></i>
              Vigor Index: {result.vigorScore}%
            </span>
            <span className={`px-3 py-1 rounded-full border text-[9px] font-black uppercase tracking-wider ${result.insectCount > 0 ? 'bg-red-50 text-red-600 border-red-100' : 'bg-slate-50 text-slate-400 border-slate-100'} flex items-center gap-1.5`}>
              <i className="fas fa-bug"></i>
              Pests Detected: {result.insectCount}
            </span>
          </div>

          <div className="bg-slate-50 rounded-2xl p-3 md:p-4 border border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <i className="fas fa-chart-line text-emerald-500"></i>
                Analytics
              </h3>
              <button onClick={() => setIsEditingLogs(!isEditingLogs)} className="text-[9px] font-black text-emerald-600 uppercase hover:underline transition-all">
                {isEditingLogs ? 'Cancel' : 'Update Logs'}
              </button>
            </div>

            {isEditingLogs ? (
              <div className="space-y-3 animate-in slide-in-from-top-2">
                <div className="grid grid-cols-4 gap-2 max-h-[140px] overflow-y-auto p-1">
                  {displayDailyData.map((d) => (
                    <div key={d.day} className="space-y-1">
                      <label className="text-[7px] font-black text-slate-400 uppercase block text-center">D{d.day}</label>
                      <input 
                        type="number" step="0.1" value={d.value || ''} 
                        onChange={(e) => handleTempHeightChange(d.day, e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg px-1 py-1 text-[10px] text-center font-bold text-slate-800 outline-none" 
                      />
                    </div>
                  ))}
                </div>
                <button 
                  onClick={handleSaveLogs} 
                  className="w-full bg-emerald-600 text-white py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest shadow-xl shadow-emerald-600/20 active:scale-95 transition-all"
                >
                  <i className="fas fa-save mr-2"></i> Save
                </button>
              </div>
            ) : (
              <div className="h-[120px] md:h-[160px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={displayDailyData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorHeight" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="day" hide />
                    <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} axisLine={false} />
                    <Tooltip 
                      contentStyle={{ borderRadius: '8px', fontSize: '9px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}
                      labelFormatter={(day) => `Day ${day}`}
                    />
                    <Area type="monotone" dataKey="value" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorHeight)" dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
            
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
               <div className="text-center">
                  <div className="text-[7px] font-black text-slate-400 uppercase tracking-tighter">Stature</div>
                  <div className="text-[10px] font-black text-slate-800">{result.currentHeight || 0}cm</div>
               </div>
               <div className="text-center">
                  <div className="text-[7px] font-black text-slate-400 uppercase tracking-tighter">Vel.</div>
                  <div className="text-[10px] font-black text-emerald-600">+{result.growthRate || 0}</div>
               </div>
               <div className="text-center cursor-pointer" onClick={() => setIsEditingDate(true)}>
                  <div className="text-[7px] font-black text-slate-400 uppercase tracking-tighter">Age</div>
                  {isEditingDate ? (
                    <div className="flex items-center gap-1 mt-1 justify-center">
                       <input 
                        type="date" value={tempDate} 
                        onChange={(e) => setTempDate(e.target.value)}
                        className="bg-white border border-emerald-200 rounded px-1 py-0.5 text-[8px] font-bold text-slate-800 outline-none"
                       />
                       <button onClick={(e) => { e.stopPropagation(); handleDateSave(); }} className="w-4 h-4 bg-emerald-600 text-white rounded flex items-center justify-center">
                         <i className="fas fa-check text-[6px]"></i>
                       </button>
                    </div>
                  ) : (
                    <div className="text-[10px] font-black text-slate-800">{getPlantAgeText(result.plantingDate || result.timestamp)}</div>
                  )}
               </div>
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
            <p className="text-slate-600 text-xs leading-relaxed italic line-clamp-3 md:line-clamp-none">"{result.analysis}"</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResultCard;
