import React, { useState, useEffect } from 'react';

const API_BASE = `http://${window.location.hostname}:5000`;

interface CameraViewProps {
  onCapture: (base64: string) => void;
  isProcessing: boolean;
  previewImage?: string | null;
  onClearPreview?: () => void;
}

const CameraView: React.FC<CameraViewProps> = ({ 
  onCapture, 
  isProcessing, 
  previewImage, 
  onClearPreview 
}) => {
  const [cameraStatus, setCameraStatus] = useState<'loading' | 'active' | 'error'>('loading');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    testCameraConnection();
  }, [retryCount]);

  const testCameraConnection = async () => {
    try {
      setCameraStatus('loading');
      const res = await fetch(`${API_BASE}/api/test`);
      if (res.ok) {
        setCameraStatus('active');
      } else {
        setCameraStatus('error');
      }
    } catch (err) {
      console.error("Camera connection failed:", err);
      setCameraStatus('error');
    }
  };

  const handleCapture = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/capture`, { 
        method: "POST",
        headers: {
          'Content-Type': 'application/json',
        }
      });
      
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      
      const data = await res.json();
      if (data.image) {
        onCapture(data.image);
      } else if (data.error) {
        console.error("Server error:", data.error);
        alert(`Capture failed: ${data.error}`);
      } else {
        console.error("No image returned", data);
        alert("Capture failed: No image returned from server");
      }
    } catch (err) {
      console.error("Error capturing image", err);
      alert("Failed to capture image. Check if camera server is running.");
    }
  };

  const handleRetry = () => {
    setRetryCount(prev => prev + 1);
  };

  const videoFeedUrl = `${API_BASE}/api/video_feed?t=${Date.now()}`;

  return (
    <div className="relative overflow-hidden rounded-[2rem] md:rounded-3xl bg-slate-900 aspect-video shadow-2xl group border-4 border-slate-200">
      {previewImage && previewImage.length > 50 ? (
        <div className="w-full h-full relative">
          <img 
            src={previewImage.startsWith('data:image') ? previewImage : `data:image/jpeg;base64,${previewImage}`} 
            alt="Captured Plant" 
            className="w-full h-full object-cover" 
          />
          <div className="absolute inset-0 bg-black/20"></div>
          
          {onClearPreview && !isProcessing && (
            <button 
              onClick={onClearPreview}
              className="absolute top-4 right-4 z-30 w-12 h-12 bg-black/60 backdrop-blur-md text-white rounded-full flex items-center justify-center hover:bg-red-500 transition-all border border-white/10 hover:scale-110 active:scale-95"
              title="Retake photo"
            >
              <i className="fas fa-redo text-sm"></i>
            </button>
          )}
        </div>
      ) : (
        <div className="w-full h-full relative">
          {cameraStatus === 'error' ? (
            <div className="w-full h-full flex flex-col items-center justify-center bg-slate-800 text-white p-6">
              <div className="text-6xl mb-4 text-red-500">
                <i className="fas fa-video-slash"></i>
              </div>
              <h3 className="text-xl font-bold mb-2">Camera Offline</h3>
              <p className="text-slate-300 text-center mb-6 max-w-md">
                Unable to connect to the camera server. Make sure the Python server is running on port 5000.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={handleRetry}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 rounded-lg font-medium flex items-center gap-2 transition-all"
                >
                  <i className="fas fa-sync-alt"></i>
                  Retry Connection
                </button>
                <button
                  onClick={() => window.open(`${API_BASE}/api/test`, '_blank')}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg font-medium flex items-center gap-2 transition-all"
                >
                  <i className="fas fa-external-link-alt"></i>
                  Test Server
                </button>
              </div>
            </div>
          ) : (
            <>
              <img
                src={videoFeedUrl}
                alt="Live Feed"
                className={`w-full h-full object-cover ${cameraStatus === 'loading' ? 'opacity-50' : 'opacity-100'}`}
                onLoad={() => setCameraStatus('active')}
                onError={(e) => {
                  console.error("Video feed error");
                  setCameraStatus('error');
                  (e.target as HTMLImageElement).src = "https://via.placeholder.com/640x360/1e293b/94a3b8?text=Camera+Offline";
                }}
              />
              
              <div className={`absolute top-4 left-4 backdrop-blur-md text-white px-3 py-1.5 rounded-full text-[8px] md:text-[10px] font-mono flex items-center gap-2 border z-10 transition-all ${
                cameraStatus === 'active' 
                  ? 'bg-emerald-500/60 border-emerald-400/30' 
                  : cameraStatus === 'loading'
                  ? 'bg-amber-500/60 border-amber-400/30'
                  : 'bg-red-500/60 border-red-400/30'
              }`}>
                <span className={`w-2 h-2 rounded-full ${
                  cameraStatus === 'active' 
                    ? 'bg-emerald-400 animate-pulse' 
                    : cameraStatus === 'loading'
                    ? 'bg-amber-400 animate-pulse'
                    : 'bg-red-400'
                }`}></span>
                {cameraStatus === 'active' 
                  ? 'RASPBERRY_PI_LIVE' 
                  : cameraStatus === 'loading'
                  ? 'CONNECTING...'
                  : 'CAMERA_OFFLINE'
                }
              </div>
              
              {cameraStatus === 'loading' && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-900/80">
                  <div className="text-white text-center">
                    <i className="fas fa-spinner fa-spin text-3xl mb-3"></i>
                    <p className="text-sm">Connecting to camera...</p>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {isProcessing && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
          <div className="absolute top-0 left-0 w-full h-[3px] bg-emerald-400 shadow-[0_0_20px_rgba(52,211,153,1)] animate-[scan_1.5s_ease-in-out_infinite]"></div>
          <div className="absolute inset-0 bg-emerald-400/10 backdrop-blur-[1px]"></div>
        </div>
      )}

      {!previewImage && cameraStatus === 'active' && (
        <div className="absolute bottom-4 md:bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-4 z-10">
          <button
            onClick={handleCapture}
            disabled={isProcessing || cameraStatus !== 'active'}
            className={`w-14 h-14 md:w-16 md:h-16 rounded-full border-4 border-white/30 flex items-center justify-center bg-white shadow-xl transform transition-all ${
              isProcessing 
                ? 'opacity-50 cursor-not-allowed grayscale' 
                : 'hover:scale-105 active:scale-95 hover:shadow-2xl cursor-pointer'
            }`}
            title={isProcessing ? "Processing..." : "Capture Image"}
          >
            <div className={`w-10 h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center text-white text-base md:text-xl ${
              isProcessing ? 'bg-amber-600' : 'bg-emerald-600 hover:bg-emerald-700'
            }`}>
              {isProcessing ? (
                <i className="fas fa-spinner animate-spin"></i>
              ) : (
                <i className="fas fa-camera"></i>
              )}
            </div>
          </button>
        </div>
      )}

      <style>{`
        @keyframes scan {
          0% { top: 0%; opacity: 0; }
          20% { opacity: 1; }
          80% { opacity: 1; }
          100% { top: 100%; opacity: 0; }
        }
      `}</style>
    </div>
  );
};

export default CameraView;