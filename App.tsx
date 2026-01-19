
import React, { useState, useEffect } from 'react';
import CameraView from './components/CameraView';
import ResultCard from './components/ResultCard';
import AnalysisDashboard from './components/AnalysisDashboard';
import Encyclopedia from './components/Encyclopedia';
import SensorPanel from './components/SensorPanel';
import Login from './components/Login';
import { analyzePlantImage } from './geminiService';
import { AnalysisResult, HealthStatus } from './types';
import { db } from './db';

const App: React.FC = () => {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => sessionStorage.getItem('flora_auth') === 'true');
  const [history, setHistory] = useState<AnalysisResult[]>([]);
  const [currentResult, setCurrentResult] = useState<AnalysisResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [view, setView] = useState<'scan' | 'dashboard' | 'history' | 'encyclopedia' | 'data'>('scan');
  
  const [nicknameInput, setNicknameInput] = useState('');
  const [plantingDateInput, setPlantingDateInput] = useState('');
  const [heightInput, setHeightInput] = useState('');
  const [filterNickname, setFilterNickname] = useState<string | null>(null);
  const [dataSyncStatus, setDataSyncStatus] = useState<string | null>(null);

  useEffect(() => {
    if (isLoggedIn) {
      db.getAllRecords().then(setHistory);
    }
  }, [isLoggedIn]);

  const handleLogin = (success: boolean) => {
    if (success) {
      sessionStorage.setItem('flora_auth', 'true');
      setIsLoggedIn(true);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('flora_auth');
    setIsLoggedIn(false);
  };

  const handleCapture = async (base64: string) => {
    setIsProcessing(true);
    setCurrentResult(null);

    const imageWithPrefix = base64.startsWith('data:image') 
      ? base64 
      : `data:image/jpeg;base64,${base64}`;
      
    setPreviewImage(imageWithPrefix);

    try {
      const result = await analyzePlantImage(base64);
      setCurrentResult(result);
    } catch (error) {
      console.error("Analysis failed:", error);
      alert("AI analysis failed. Please try a clearer image.");
      setPreviewImage(null);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = (reader.result as string).split(',')[1];
        handleCapture(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDbImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const json = event.target?.result as string;
        const success = await db.importDatabase(json);
        if (success) {
          setDataSyncStatus("Database Synced Successfully");
          const updated = await db.getAllRecords();
          setHistory(updated);
          setTimeout(() => setDataSyncStatus(null), 3000);
        } else {
          alert("Invalid archive file format.");
        }
      };
      reader.readAsText(file);
    }
  };

  const resetScanner = () => {
    setCurrentResult(null);
    setPreviewImage(null);
    setNicknameInput('');
    setPlantingDateInput('');
    setHeightInput('');
  };

  const finalizeResult = async () => {
    if (!currentResult) return;
    const height = parseFloat(heightInput);
    const plantingTime = plantingDateInput ? new Date(plantingDateInput).getTime() : undefined;
    const daysSince = plantingTime ? Math.floor((Date.now() - plantingTime) / 86400000) : 0;
    
    const finalResult: AnalysisResult = { 
      ...currentResult, 
      plantNickname: nicknameInput || 'Unnamed Plant',
      plantingDate: plantingTime,
      currentHeight: isNaN(height) ? undefined : height,
      growthRate: 0,
      dailyHeights: !isNaN(height) ? [{ day: daysSince, value: height }] : []
    };

    await db.saveRecord(finalResult);
    const updatedHistory = await db.getAllRecords();
    setHistory(updatedHistory);
    
    resetScanner();
    setView('history');
  };

  const handleUpdateRecord = async (updated: AnalysisResult) => {
    await db.saveRecord(updated);
    const updatedHistory = await db.getAllRecords();
    setHistory(updatedHistory);
  };

  const handleDeleteRecord = async (id: string) => {
    if (window.confirm("Delete record from database?")) {
      await db.deleteRecord(id);
      const updatedHistory = await db.getAllRecords();
      setHistory(updatedHistory);
    }
  };

  const uniquePlantNicknames = Array.from(new Set(history.map(h => h.plantNickname).filter(Boolean))) as string[];
  const filteredHistory = filterNickname ? history.filter(item => item.plantNickname === filterNickname) : history;

  if (!isLoggedIn) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row pb-20 md:pb-0">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 bg-white border-r border-slate-200 flex-shrink-0 z-20 flex-col h-screen sticky top-0 shadow-sm">
        <div className="p-6 flex-1 overflow-y-auto">
          <div className="flex items-center gap-3 mb-8 cursor-pointer group" onClick={() => {setFilterNickname(null); setView('scan'); resetScanner();}}>
            <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white text-xl shadow-lg shadow-emerald-200">
              <i className="fas fa-leaf"></i>
            </div>
            <h1 className="text-xl font-black text-slate-800 tracking-tight">FloraGuard AI</h1>
          </div>

          <nav className="space-y-2">
            <NavItem active={view === 'scan'} onClick={() => {setFilterNickname(null); setView('scan');}} icon="fa-camera" label="Health Monitor" />
            <NavItem active={view === 'dashboard'} onClick={() => {setFilterNickname(null); setView('dashboard');}} icon="fa-chart-pie" label="Insights" />
            <NavItem active={view === 'history' && !filterNickname} onClick={() => {setFilterNickname(null); setView('history');}} icon="fa-history" label="Biological Logs" />
            <NavItem active={view === 'encyclopedia'} onClick={() => {setFilterNickname(null); setView('encyclopedia');}} icon="fa-book-open" label="Knowledge" />
          </nav>

          <div className="mt-8">
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 px-4">Managed Plants</h4>
            <div className="space-y-1">
              {uniquePlantNicknames.map(name => (
                <button key={name} onClick={() => {setFilterNickname(name); setView('history');}} className={`w-full text-left px-4 py-2 text-xs font-medium rounded-lg truncate ${filterNickname === name ? 'bg-emerald-50 text-emerald-700 font-bold' : 'text-slate-600 hover:bg-slate-50'}`}>
                  <i className="fas fa-tag mr-2 opacity-30"></i>{name}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8">
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 px-4">Data Management</h4>
            <div className="px-4 space-y-2">
              <button 
                onClick={() => db.exportDatabase()}
                className="w-full flex items-center gap-2 text-[10px] font-black text-emerald-600 uppercase tracking-widest hover:bg-emerald-50 p-2 rounded-lg transition-all"
              >
                <i className="fas fa-download"></i> Export JSON
              </button>
              <label className="w-full flex items-center gap-2 text-[10px] font-black text-blue-600 uppercase tracking-widest hover:bg-blue-50 p-2 rounded-lg transition-all cursor-pointer">
                <i className="fas fa-upload"></i> Import Archive
                <input type="file" className="hidden" accept=".json" onChange={handleDbImport} />
              </label>
              {dataSyncStatus && (
                <div className="mt-2 text-[9px] font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded animate-pulse">
                  {dataSyncStatus}
                </div>
              )}
            </div>
          </div>

          <div className="mt-8 px-4">
             <SensorPanel />
          </div>
        </div>

        <div className="p-6 border-t border-slate-100">
           <button onClick={handleLogout} className="w-full py-3 rounded-xl text-xs font-black text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all uppercase tracking-widest flex items-center justify-center gap-2">
             <i className="fas fa-sign-out-alt"></i> Logout Session
           </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="md:hidden bg-white border-b border-slate-200 p-4 sticky top-0 z-30 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center text-white text-sm">
            <i className="fas fa-leaf"></i>
          </div>
          <span className="font-black text-slate-800 text-sm tracking-tighter">FloraGuard AI</span>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setView('data')} className={`p-2 rounded-full ${view === 'data' ? 'bg-emerald-50 text-emerald-600' : 'text-slate-400'}`}>
            <i className="fas fa-database"></i>
          </button>
          <button onClick={handleLogout} className="text-slate-400 text-lg p-1">
            <i className="fas fa-sign-out-alt"></i>
          </button>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-xl border-t border-slate-200 flex justify-around p-3 z-40 pb-safe-offset-3 shadow-[0_-10px_40px_rgba(0,0,0,0.05)]">
        <MobileNavItem active={view === 'scan'} onClick={() => setView('scan')} icon="fa-camera" label="Scan" />
        <MobileNavItem active={view === 'history'} onClick={() => setView('history')} icon="fa-history" label="Logs" />
        <MobileNavItem active={view === 'dashboard'} onClick={() => setView('dashboard')} icon="fa-chart-pie" label="Stats" />
        <MobileNavItem active={view === 'encyclopedia'} onClick={() => setView('encyclopedia')} icon="fa-book-open" label="Learn" />
      </nav>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-4 md:p-8">
        <div className="max-w-5xl mx-auto pb-10">
          {view === 'data' && (
            <div className="md:hidden space-y-6 animate-in fade-in slide-in-from-bottom-4">
               <h2 className="text-2xl font-black text-slate-800 tracking-tight">Data Hub</h2>
               <div className="grid grid-cols-1 gap-4">
                  <button onClick={() => db.exportDatabase()} className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm flex items-center gap-4 active:bg-slate-50 transition-all">
                    <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center text-xl">
                      <i className="fas fa-file-download"></i>
                    </div>
                    <div className="text-left">
                       <div className="text-sm font-black text-slate-800 uppercase tracking-widest">Download Database</div>
                       <div className="text-[10px] text-slate-400 font-medium italic">Save as portable JSON archive</div>
                    </div>
                  </button>
                  <label className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm flex items-center gap-4 active:bg-slate-50 transition-all cursor-pointer">
                    <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center text-xl">
                      <i className="fas fa-file-upload"></i>
                    </div>
                    <div className="text-left flex-1">
                       <div className="text-sm font-black text-slate-800 uppercase tracking-widest">Restore Archive</div>
                       <div className="text-[10px] text-slate-400 font-medium italic">Upload and merge JSON logs</div>
                       <input type="file" className="hidden" accept=".json" onChange={handleDbImport} />
                    </div>
                  </label>
                  {dataSyncStatus && (
                    <div className="bg-emerald-600 text-white p-4 rounded-2xl text-center text-xs font-black uppercase tracking-widest animate-in zoom-in-90">
                      {dataSyncStatus}
                    </div>
                  )}
               </div>
            </div>
          )}

          {view === 'scan' && (
            <div className="space-y-6 md:space-y-8 animate-in fade-in duration-500">
              <header className="hidden md:flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-3xl font-black text-slate-800 tracking-tight">Health Monitor</h2>
                  <p className="text-slate-500 mt-1">AI-driven botanical analysis portal.</p>
                </div>
                <div className="flex items-center gap-2">
                   <label className="cursor-pointer bg-white border border-slate-300 px-4 py-2.5 rounded-xl text-slate-800 text-xs font-black uppercase tracking-wider hover:bg-slate-50 transition-all flex items-center gap-2 shadow-sm active:scale-95">
                    <i className="fas fa-file-upload text-emerald-600"></i>
                    Upload Picture
                    <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
                  </label>
                </div>
              </header>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 md:gap-8">
                <div className="xl:col-span-7">
                  <CameraView onCapture={handleCapture} isProcessing={isProcessing} previewImage={previewImage} onClearPreview={() => setPreviewImage(null)} />
                </div>
                
                <div className="xl:col-span-5">
                  {!currentResult && !isProcessing && (
                    <div className="h-full flex flex-col justify-center text-center p-8 md:p-12 bg-white rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden group min-h-[200px]">
                      <div className="absolute top-0 left-0 w-full h-1 bg-emerald-500"></div>
                      <div className="w-16 h-16 md:w-20 md:h-20 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600 mx-auto mb-4 md:mb-6 text-2xl md:text-3xl transition-transform group-hover:scale-110">
                        <i className="fas fa-leaf"></i>
                      </div>
                      <h3 className="text-lg md:text-xl font-bold text-slate-800 mb-2">Initialize Inference</h3>
                      <p className="text-slate-500 text-xs md:text-sm">Position leaves clearly in frame or upload an existing biological capture.</p>
                    </div>
                  )}

                  {isProcessing && (
                    <div className="h-full flex flex-col justify-center p-10 bg-white rounded-3xl border border-slate-200 shadow-sm text-center min-h-[200px]">
                      <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-6"></div>
                      <h3 className="text-lg font-black text-slate-800 uppercase tracking-tighter">Analyzing...</h3>
                    </div>
                  )}

                  {currentResult && !isProcessing && (
                    <div className="bg-white p-5 md:p-6 rounded-3xl border border-slate-200 shadow-xl animate-in zoom-in-95 ring-4 ring-emerald-500/5">
                      <div className="flex items-center justify-between mb-6">
                        <div className="text-[10px] font-black text-emerald-600 uppercase tracking-widest px-2 py-1 bg-emerald-50 rounded">Assessment Ready</div>
                        <button onClick={resetScanner} className="text-slate-400 hover:text-red-500 transition-colors"><i className="fas fa-times-circle text-xl"></i></button>
                      </div>
                      <div className="space-y-5">
                        <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                           <div className={`w-12 h-12 md:w-14 md:h-14 rounded-2xl flex items-center justify-center text-lg md:text-xl ${currentResult.status === HealthStatus.HEALTHY ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white shadow-lg'}`}>
                              <i className={`fas ${currentResult.status === HealthStatus.HEALTHY ? 'fa-check-circle' : 'fa-exclamation-triangle'}`}></i>
                           </div>
                           <div>
                              <div className="text-[10px] text-slate-500 font-bold uppercase">Classification</div>
                              <div className="text-lg md:text-xl font-black text-slate-900 leading-none">{currentResult.status}</div>
                           </div>
                        </div>

                        <div className="space-y-4 pt-2 border-t border-slate-100">
                          <div className="space-y-2">
                            <label className="text-[10px] text-slate-500 uppercase font-black px-1">Plant Tag / Nickname</label>
                            <input 
                              type="text" 
                              placeholder="e.g. Living Room Fern" 
                              value={nicknameInput} 
                              onChange={(e) => setNicknameInput(e.target.value)} 
                              className="w-full bg-white border border-slate-300 rounded-xl px-4 py-3 text-sm text-slate-900 font-bold outline-none focus:ring-2 focus:ring-emerald-500 transition-all placeholder:text-slate-300" 
                            />
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <label className="text-[10px] text-slate-500 uppercase font-black px-1">Initial Planting</label>
                              <input 
                                type="date" 
                                value={plantingDateInput} 
                                onChange={(e) => setPlantingDateInput(e.target.value)} 
                                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold outline-none focus:ring-2 focus:ring-emerald-500 transition-all" 
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-[10px] text-slate-500 uppercase font-black px-1">Height (cm)</label>
                              <input 
                                type="number" 
                                placeholder="0.0" 
                                value={heightInput} 
                                onChange={(e) => setHeightInput(e.target.value)} 
                                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold outline-none focus:ring-2 focus:ring-emerald-500 transition-all placeholder:text-slate-300" 
                              />
                            </div>
                          </div>
                        </div>

                        <button onClick={finalizeResult} className="w-full bg-emerald-600 text-white font-black py-4 rounded-2xl shadow-xl shadow-emerald-600/20 hover:bg-emerald-700 active:scale-[0.98] transition-all uppercase tracking-widest text-[10px] md:text-xs">
                          Commit to Database
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {view === 'history' && (
            <div className="animate-in fade-in duration-500 space-y-6 md:space-y-8">
              <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <h2 className="text-2xl md:text-3xl font-black text-slate-800 tracking-tight">{filterNickname ? `Profile: ${filterNickname}` : 'Biological Logs'}</h2>
                {filterNickname && <button onClick={() => setFilterNickname(null)} className="text-[10px] font-black text-emerald-600 bg-emerald-50 px-3 py-2 rounded-lg hover:bg-emerald-100 transition-colors uppercase">SHOW ALL RECORDS</button>}
              </header>

              <div className="space-y-6 md:space-y-8">
                {filteredHistory.length === 0 ? (
                  <div className="text-center p-16 md:p-20 bg-white border-2 border-dashed rounded-3xl text-slate-400 font-bold uppercase tracking-widest text-[10px]">No entries in secure database</div>
                ) : (
                  filteredHistory.map((item) => (
                    <div key={item.id} className="bg-white p-4 md:p-8 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-xl transition-all duration-300">
                      <ResultCard 
                        result={item} 
                        onDelete={() => handleDeleteRecord(item.id)}
                        onUpdate={handleUpdateRecord}
                      />
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {view === 'dashboard' && <AnalysisDashboard history={history} />}
          {view === 'encyclopedia' && <Encyclopedia />}
        </div>
      </main>
    </div>
  );
};

const NavItem = ({ active, onClick, icon, label }: any) => (
  <button onClick={onClick} className={`w-full flex items-center gap-3 px-5 py-3.5 rounded-xl transition-all duration-300 group active:scale-95 ${active ? 'bg-emerald-600 text-white font-black shadow-lg shadow-emerald-200 scale-105' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'}`}>
    <i className={`fas ${icon} ${active ? 'text-white' : 'text-slate-400 group-hover:text-emerald-500'}`}></i>
    <span className="text-sm tracking-tight font-bold">{label}</span>
  </button>
);

const MobileNavItem = ({ active, onClick, icon, label }: any) => (
  <button onClick={onClick} className={`flex flex-col items-center gap-1 transition-all ${active ? 'text-emerald-600' : 'text-slate-400'}`}>
    <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${active ? 'bg-emerald-50 text-emerald-600' : ''}`}>
      <i className={`fas ${icon} text-lg`}></i>
    </div>
    <span className={`text-[9px] font-black uppercase tracking-wider ${active ? 'opacity-100' : 'opacity-60'}`}>{label}</span>
  </button>
);

export default App;
