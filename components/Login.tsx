
import React, { useState } from 'react';

interface LoginProps {
  onLogin: (success: boolean) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    // Simulate API delay
    setTimeout(() => {
      if (username === 'admin' && password === 'admin123') {
        onLogin(true);
      } else {
        setError('Invalid biological clearance. Check credentials.');
        setIsLoading(false);
      }
    }, 800);
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-emerald-950">
      {/* Background Decorative Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-500/20 blur-[120px] rounded-full"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-emerald-400/10 blur-[120px] rounded-full"></div>
      
      <div className="w-full max-w-md p-8 relative z-10">
        <div className="bg-white/10 backdrop-blur-2xl border border-white/20 rounded-[2.5rem] p-8 shadow-2xl shadow-black/40 animate-in fade-in zoom-in duration-500">
          <div className="text-center mb-10">
            <div className="w-20 h-20 bg-emerald-500 rounded-3xl flex items-center justify-center text-white text-3xl mx-auto mb-6 shadow-xl shadow-emerald-500/20 rotate-3">
              <i className="fas fa-leaf"></i>
            </div>
            <h1 className="text-3xl font-black text-white tracking-tight">FloraGuard <span className="text-emerald-400">AI</span></h1>
            <p className="text-emerald-100/60 text-sm mt-2 font-medium">Biological Monitoring System v2.5</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-emerald-300 uppercase tracking-[0.2em] px-1">Username</label>
              <div className="relative">
                <i className="fas fa-user absolute left-4 top-1/2 -translate-y-1/2 text-emerald-400 z-10"></i>
                <input 
                  type="text" 
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-black/30 border border-white/30 rounded-2xl py-4 pl-12 pr-4 text-white placeholder-emerald-100/40 outline-none focus:ring-2 focus:ring-emerald-400 focus:bg-black/50 transition-all font-bold"
                  placeholder="Enter administrator ID"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-emerald-300 uppercase tracking-[0.2em] px-1">Clearance Key</label>
              <div className="relative">
                <i className="fas fa-lock absolute left-4 top-1/2 -translate-y-1/2 text-emerald-400 z-10"></i>
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-black/30 border border-white/30 rounded-2xl py-4 pl-12 pr-4 text-white placeholder-emerald-100/40 outline-none focus:ring-2 focus:ring-emerald-400 focus:bg-black/50 transition-all font-bold"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            {error && (
              <div className="bg-red-500/20 border border-red-500/50 text-red-200 text-xs py-3 px-4 rounded-xl flex items-center gap-3 animate-in slide-in-from-top-2">
                <i className="fas fa-exclamation-triangle"></i>
                {error}
              </div>
            )}

            <button 
              type="submit" 
              disabled={isLoading}
              className="w-full bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-black py-4 rounded-2xl shadow-xl shadow-emerald-500/20 transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-3 uppercase tracking-widest text-sm"
            >
              {isLoading ? (
                <>
                  <i className="fas fa-spinner animate-spin"></i>
                  Authenticating...
                </>
              ) : (
                <>
                  Establish Connection
                  <i className="fas fa-arrow-right"></i>
                </>
              )}
            </button>
          </form>

          <div className="mt-8 text-center">
            <p className="text-[10px] text-emerald-100/40 uppercase font-bold tracking-widest">
              Secure Terminal Access Only
            </p>
          </div>
        </div>
        
        <div className="text-center mt-8 space-y-2">
           <p className="text-emerald-100/20 text-[10px] font-bold uppercase tracking-widest">
             Encrypted via FloraGuard SecureLayer
           </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
