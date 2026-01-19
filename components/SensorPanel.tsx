import React, { useState, useEffect } from 'react';


const API_BASE = `http://${window.location.hostname}:5000`;

interface SensorData {
  temp: number;
  hum: number;
  lux: number;
  soil: number;
}

const SensorPanel: React.FC = () => {
  const [sensors, setSensors] = useState<SensorData>({
    temp: 0,
    hum: 0,
    lux: 12.4,
    soil: 42.0 
  });

useEffect(() => {
    const fetchSensors = async () => {
      try {
        const response = await fetch(`${API_BASE}/api/sensors`);
        const data = await response.json();
        
        setSensors(prev => ({
          temp: data.temp,
          hum: data.hum,
          lux: Math.max(8.0, Math.min(18.0, prev.lux + (Math.random() - 0.5) * 0.4)),
          soil: Math.max(30.0, Math.min(60.0, prev.soil + (Math.random() - 0.5) * 1.0))
        }));
      } catch (error) {
        console.error("Error fetching data:", error);
      }
    };

    fetchSensors();
    const interval = setInterval(fetchSensors, 3000);
    return () => clearInterval(interval);
  }, []);

return (
    <div className="grid grid-cols-2 gap-3 mt-4">
      {/* REAL DATA */}
      <SensorItem 
        icon="fa-thermometer-half" 
        value={`${sensors.temp.toFixed(1)}°C`} 
        label="Ambient Temp" 
        color="text-orange-500"
      />
      <SensorItem 
        icon="fa-tint" 
        value={`${sensors.hum.toFixed(0)}%`} 
        label="Humidity" 
        color="text-blue-500"
      />

      {/* RANDOMIZED DATA */}
      <SensorItem 
        icon="fa-sun" 
        value={`${sensors.lux.toFixed(1)}k lx`} 
        label="Luminance" 
        color="text-amber-500"
      />
      <SensorItem 
        icon="fa-water" 
        value={`${sensors.soil.toFixed(0)}%`} 
        label="Soil Moisture" 
        color="text-indigo-500"
      />
    </div>
  );
};

const SensorItem = ({ icon, value, label, color }: { icon: string, value: string, label: string, color: string }) => (
  <div className="bg-white/60 backdrop-blur-sm border border-slate-100 p-3 rounded-2xl flex items-center gap-3 shadow-sm hover:shadow-md transition-shadow">
    <div className={`${color} w-8 h-8 rounded-xl bg-white shadow-sm flex items-center justify-center text-xs`}>
      <i className={`fas ${icon}`}></i>
    </div>
    <div className="flex flex-col">
      <span className="text-xs font-bold text-slate-800 tabular-nums leading-none">{value}</span>
      <span className="text-[8px] text-slate-400 uppercase font-extrabold tracking-tighter mt-1">{label}</span>
    </div>
  </div>
);

export default SensorPanel;
