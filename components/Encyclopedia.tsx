
import React, { useState, useMemo } from 'react';
import { PlantIssue } from '../types';

interface ExtendedPlantIssue extends PlantIssue {
  impact: string;
  farmerTip: string;
  prevention: string;
}

const FIELD_GUIDE: ExtendedPlantIssue[] = [
  {
    id: 'n1',
    name: 'Nitrogen Deficiency',
    category: 'Nutrients',
    symptoms: ['Lower leaves turn pale yellow', 'V-shaped yellowing from leaf tip', 'Stunted stem growth'],
    causes: 'Cold wet soil, low organic matter, or high rainfall leaching nutrients.',
    treatment: 'Top-dress with nitrogen-rich fertilizer (Urea or Ammonium Nitrate).',
    impact: 'Reduces overall biomass and yield potential by 30-50%.',
    farmerTip: 'In greenhouses, check soil pH; high pH can lock nitrogen even if it is present in the soil.',
    prevention: 'Maintain consistent organic mulching and soil testing.'
  },
  {
    id: 'n2',
    name: 'Phosphorus Deficiency',
    category: 'Nutrients',
    symptoms: ['Purplish tints on leaf undersides', 'Dark green but small leaves', 'Delayed flowering'],
    causes: 'Cold soil temperatures (common in early spring greenhouses).',
    treatment: 'Apply Bone meal or Rock Phosphate directly to the root zone.',
    impact: 'Poor root development leads to weak plants that lodge (fall over) easily.',
    farmerTip: 'If leaves turn purple during a cold snap, wait for the soil to warm up before over-fertilizing.',
    prevention: 'Apply phosphate near the seed at planting (starter fertilizer).'
  },
  {
    id: 'p1',
    name: 'Whiteflies',
    category: 'Pests',
    symptoms: ['Clouds of tiny white insects when disturbed', 'Sticky "honeydew" on leaves', 'Black sooty mold'],
    causes: 'High-density planting and lack of natural predators in greenhouses.',
    treatment: 'Use yellow sticky traps and Neem oil sprays every 7 days.',
    impact: 'Vectors for viral diseases that can wipe out an entire greenhouse crop.',
    farmerTip: 'Introduce Encarsia formosa (predatory wasps) for a biological, chemical-free solution.',
    prevention: 'Install fine mesh screens on greenhouse vents.'
  },
  {
    id: 'd1',
    name: 'Botrytis (Gray Mold)',
    category: 'Pathogens',
    symptoms: ['Fuzzy gray spores on stems/fruit', 'Water-soaked spots', 'Rapid wilting of flowers'],
    causes: 'High humidity (>85%) and poor air circulation.',
    treatment: 'Prune infected parts immediately; apply copper-based fungicide.',
    impact: 'Can destroy 80% of soft-fruit crops (tomatoes/strawberries) in days.',
    farmerTip: 'Never water in the evening; leaves must be dry before sunset to prevent spore germination.',
    prevention: 'Increase spacing between plants and use horizontal airflow fans.'
  },
  {
    id: 's1',
    name: 'Heat Stress / Leaf Scorch',
    category: 'Climatic Stress',
    symptoms: ['Leaf edges curling upward', 'Brown crispy margins', 'Flower drop'],
    causes: 'Temperatures exceeding 35°C (95°F) without adequate ventilation.',
    treatment: 'Increase irrigation frequency and apply shade cloth (30-50% opacity).',
    impact: 'Stops fruit setting and causes "blossom end rot" in tomatoes.',
    farmerTip: 'Whitewash greenhouse glass or plastic during peak summer to reflect excess solar radiation.',
    prevention: 'Automate roof vents to trigger at 28°C.'
  },
  {
    id: 'p2',
    name: 'Aphid Infestation',
    category: 'Pests',
    symptoms: ['Curled or distorted new growth', 'Clusters of green/black bugs', 'Presence of ants'],
    causes: 'Excessive nitrogen fertilization makes plants "tasty" and soft for aphids.',
    treatment: 'High-pressure water spray to knock them off or insecticidal soap.',
    impact: 'Stunts growth and attracts ants which protect aphids from predators.',
    farmerTip: 'Ants "farm" aphids. Control the ants to let natural ladybugs do their job.',
    prevention: 'Avoid over-applying nitrogen; use slow-release sources.'
  }
];

const Encyclopedia: React.FC = () => {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const categories = ['All', ...Array.from(new Set(FIELD_GUIDE.map(i => i.category)))];

  const filteredIssues = useMemo(() => {
    return FIELD_GUIDE.filter(issue => {
      const matchesSearch = 
        issue.name.toLowerCase().includes(search.toLowerCase()) ||
        issue.symptoms.some(s => s.toLowerCase().includes(search.toLowerCase())) ||
        issue.treatment.toLowerCase().includes(search.toLowerCase());
      
      const matchesCategory = !activeCategory || activeCategory === 'All' || issue.category === activeCategory;
      
      return matchesSearch && matchesCategory;
    });
  }, [search, activeCategory]);

  return (
    <div className="space-y-6">
      {/* Search and Filter Header */}
      <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1">
            <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
            <input 
              type="text" 
              placeholder="Search symptoms (e.g. 'yellowing', 'spots', 'wilting')..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 pl-12 pr-4 text-sm focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                  (activeCategory === cat || (!activeCategory && cat === 'All'))
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200'
                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
          {filteredIssues.length} Practical Solutions Found for your crops
        </p>
      </div>

      {/* Results Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredIssues.map(issue => (
          <div key={issue.id} className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden flex flex-col hover:shadow-xl transition-all duration-300 group">
            {/* Header */}
            <div className="p-6 pb-4 flex justify-between items-start border-b border-slate-50">
              <div>
                <span className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest mb-2 inline-block ${
                  issue.category === 'Nutrients' ? 'bg-blue-50 text-blue-600' :
                  issue.category === 'Pests' ? 'bg-red-50 text-red-600' :
                  issue.category === 'Pathogens' ? 'bg-amber-50 text-amber-600' :
                  'bg-orange-50 text-orange-600'
                }`}>
                  {issue.category}
                </span>
                <h3 className="text-xl font-black text-slate-800 leading-tight group-hover:text-emerald-700 transition-colors">{issue.name}</h3>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-300 group-hover:bg-emerald-50 group-hover:text-emerald-500 transition-all">
                <i className={`fas ${
                  issue.category === 'Nutrients' ? 'fa-vial' :
                  issue.category === 'Pests' ? 'fa-bug' :
                  issue.category === 'Pathogens' ? 'fa-microbe' :
                  'fa-wind'
                }`}></i>
              </div>
            </div>

            {/* Content Body */}
            <div className="p-6 space-y-6 flex-1">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <i className="fas fa-eye text-emerald-500"></i> Quick Diagnosis
                  </span>
                  <ul className="space-y-1">
                    {issue.symptoms.map((s, idx) => (
                      <li key={idx} className="text-xs text-slate-600 flex items-start gap-2 font-medium">
                        <span className="mt-1.5 w-1 h-1 bg-slate-300 rounded-full flex-shrink-0"></span>
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-2">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <i className="fas fa-chart-line text-red-500"></i> Yield Impact
                  </span>
                  <p className="text-xs text-slate-600 leading-relaxed font-medium italic">{issue.impact}</p>
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Immediate Field Action</span>
                <p className="text-sm text-slate-700 font-bold">{issue.treatment}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-emerald-50/50 rounded-2xl border border-emerald-100 relative overflow-hidden">
                  <i className="fas fa-lightbulb absolute -bottom-2 -right-2 text-emerald-100 text-4xl"></i>
                  <span className="text-[9px] font-black text-emerald-600 uppercase tracking-widest block mb-1">Farmer's Strategy</span>
                  <p className="text-xs text-emerald-800 font-medium relative z-10 leading-relaxed">{issue.farmerTip}</p>
                </div>
                <div className="p-4 bg-blue-50/50 rounded-2xl border border-blue-100 relative overflow-hidden">
                  <i className="fas fa-shield-alt absolute -bottom-2 -right-2 text-blue-100 text-4xl"></i>
                  <span className="text-[9px] font-black text-blue-600 uppercase tracking-widest block mb-1">Long-term Prevention</span>
                  <p className="text-xs text-blue-800 font-medium relative z-10 leading-relaxed">{issue.prevention}</p>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-slate-50/50 border-t border-slate-50 flex items-center justify-between">
              <p className="text-[9px] text-slate-400 font-medium italic">Identification Key: {issue.id}</p>
              <button className="text-[9px] font-black text-emerald-600 uppercase tracking-widest hover:underline flex items-center gap-1">
                Full Protocol <i className="fas fa-arrow-right text-[7px]"></i>
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredIssues.length === 0 && (
        <div className="text-center py-20 bg-white rounded-[3rem] border-4 border-dashed border-slate-100">
          <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-200 text-3xl">
            <i className="fas fa-search-minus"></i>
          </div>
          <h3 className="text-xl font-bold text-slate-400">No matching issues found</h3>
          <p className="text-sm text-slate-300 mt-2">Try searching for broader symptoms like 'yellow' or 'spots'.</p>
        </div>
      )}
    </div>
  );
};

export default Encyclopedia;
