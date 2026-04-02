'use client';

import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/lib/supabase';

// Simplified UI Components for the Premium Dashboard
const GlassCard = ({ children, className = '' }: any) => (
  <div className={`glass-panel p-6 ${className}`}>{children}</div>
);

const Metric = ({ label, value, trend, color }: any) => (
  <GlassCard className="metric-card border-l-4" style={{ borderColor: color }}>
    <p className="text-sm opacity-50 uppercase tracking-widest">{label}</p>
    <h2 className="text-4xl font-bold mt-1 tracking-tight">{value}</h2>
    <p className={`text-xs mt-2 ${trend.includes('+') ? 'text-green-400' : 'text-primary'}`}>
      {trend} vs last 24h
    </p>
  </GlassCard>
);

const InsightCard = ({ title, detail, urgency }: any) => {
  const color = urgency === 'High' ? 'var(--accent)' : 'var(--primary)';
  return (
    <div className="p-4 rounded-xl mb-3 bg-white/5 border border-white/10 hover:bg-white/[0.08] transition-colors cursor-pointer group">
      <div className="flex items-center gap-3">
        <div className="w-2 h-10 rounded-full" style={{ background: color }}></div>
        <div>
          <h4 className="font-bold text-sm tracking-wide group-hover:text-primary transition-colors">{title}</h4>
          <p className="text-xs opacity-70 mt-1 max-w-[280px]">{detail}</p>
        </div>
      </div>
    </div>
  );
};

export default function Dashboard() {
  const [metrics, setMetrics] = useState({ openIssues: 0, pendingOrders: 0, successfulBookings: 0, avgSentiment: 'Optimal' });
  const [requests, setRequests] = useState<any[]>([]);
  const [strategies, setStrategies] = useState<any>(null);
  const [revenue, setRevenue] = useState<any>(null);
  const [predictions, setPredictions] = useState<any>(null);
  const [copilotQuery, setCopilotQuery] = useState('');
  const [analysis, setAnalysis] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  // 1. Realtime Subscription for Live Feed
  useEffect(() => {
    const channel = supabase
      .channel('requests-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'requests' }, (payload) => {
        if (payload.eventType === 'INSERT') {
          setRequests((prev) => [payload.new, ...prev]);
        } else if (payload.eventType === 'UPDATE') {
          setRequests((prev) => prev.map(r => r.id === payload.new.id ? payload.new : r));
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  // Fetch initial data
  useEffect(() => {
    async function fetchData() {
      try {
        const [mRes, rRes, sRes, revRes, pRes] = await Promise.all([
          fetch('/api/metrics').then(r => r.json()),
          fetch('/api/requests').then(r => r.json()),
          fetch('/api/feedback-strategy').then(r => r.json()),
          fetch('/api/revenue-strategy').then(r => r.json()),
          fetch('/api/predictive').then(r => r.json()),
        ]);
        if (mRes.success) {
          const reqs = rRes.data || [];
          const neg = reqs.filter((r: any) => r.parsed_data.sentiment === 'Negative').length;
          setMetrics({ ...mRes.metrics, avgSentiment: neg > 2 ? 'Caution' : 'Optimal' });
        }
        if (rRes.success) setRequests(rRes.data);
        if (sRes.success) setStrategies(sRes.strategy);
        if (revRes.success) setRevenue(revRes.strategy);
        if (pRes.success) setPredictions(pRes.predictions);
      } catch (e) { console.error('Load error:', e); }
    }
    fetchData();
  }, []);

  const handleCopilotAnalysis = async (e: any) => {
    e.preventDefault();
    if (!copilotQuery) return;
    setLoading(true);
    try {
      const res = await fetch('/api/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: copilotQuery }),
      });
      const data = await res.json();
      if (data.success) setAnalysis(data.analysis);
    } catch (e) { console.error('Copilot error:', e); }
    setLoading(false);
  };

  const handleTaskComplete = async (req: any) => {
    try {
      const statusRes = await fetch('/api/complete-task', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId: req.id, type: 'request', roomNumber: req.room_number, originalMessage: req.raw_text }),
      });
      const statusData = await statusRes.json();
      if (statusData.success) {
        alert(`Service Recovery Triggered!\nAI Follow-up Sent to Room ${req.room_number}: "${statusData.followUp}"`);
        // Refresh local items
        setRequests(requests.map((r: any) => r.id === req.id ? { ...r, status: 'Completed' } : r));
      }
    } catch (e) { console.error('Complete error:', e); }
  };

  return (
    <div className="min-h-screen p-8 max-w-[1600px] mx-auto">
      {/* Header */}
      <header className="flex justify-between items-center mb-10">
        <div>
          <h1 className="text-5xl font-black tracking-tighter gold-text leading-tight">KURIFTU AI COPILOT</h1>
          <p className="text-sm opacity-60 tracking-[0.3em] font-medium mt-1">OPERATIONS DASHBOARD V2.5</p>
        </div>
        <div className="flex gap-4">
          <div className="glass-panel px-4 py-2 text-xs font-semibold flex items-center gap-2 border-primary/30 shadow-[0_0_15px_rgba(203,162,76,0.15)]">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span> SYSTEM LIVE: CONCIERGE ENGINE
          </div>
        </div>
      </header>

      <div className="grid grid-cols-12 gap-8">
        
        {/* Left Column: Metrics & Feed */}
        <div className="col-span-8 flex flex-col gap-8">
          
          {/* Top Metrics Row */}
          <div className="grid grid-cols-4 gap-6">
            <Metric label="Active Tasks" value={metrics.openIssues} trend="+12%" color="var(--accent)" />
            <Metric label="Orders" value={metrics.pendingOrders} trend="-5%" color="var(--primary)" />
            <Metric label="Exp. Score" value="98%" trend="+2%" color="#4dffb8" />
            <Metric label="Sentiment" value={metrics.avgSentiment} trend="Analysis" color={metrics.avgSentiment === 'Caution' ? 'var(--accent)' : 'var(--primary)'} />
          </div>

          {/* Operational Feed */}
          <GlassCard className="flex-1 overflow-hidden flex flex-col min-h-[400px]">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-bold text-lg tracking-widest opacity-80 uppercase">Live Task Feed</h3>
              <button className="text-[10px] text-primary border border-primary/40 px-3 py-1 rounded hover:bg-primary/10 transition-all uppercase font-bold">LIVE SYNC ON</button>
            </div>
            <div className="overflow-y-auto max-h-[400px] space-y-4 pr-2 custom-scrollbar">
              {requests.filter((r:any) => r.parsed_data.type !== 'feedback').map((req: any) => (
                <div key={req.id} className="p-4 bg-white/5 border border-white/5 rounded-xl flex items-center justify-between hover:bg-white/[0.08] transition-all group">
                  <div className="flex items-center gap-4">
                     <div className={`w-2 h-2 rounded-full ${req.parsed_data.sentiment === 'Negative' ? 'bg-accent shadow-[0_0_8px_var(--accent)]' : 'bg-green-400'}`}></div>
                     <div className="flex flex-col">
                        <span className="text-[10px] opacity-40 font-bold mb-1">ROOM {req.room_number} • {new Date(req.created_at).toLocaleTimeString()}</span>
                        <p className="text-sm font-medium pr-4">{req.raw_text}</p>
                        {/* AI DEPARTMENT DIRECTIVE */}
                        {req.parsed_data.provider_recommendation && req.status === 'Pending' && (
                          <div className="mt-2 p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-lg max-w-[400px]">
                             <p className="text-[9px] font-black uppercase text-indigo-300 mb-1 flex items-center gap-1">
                                <span className="text-xs">🛠️</span> AI DEPARTMENT DIRECTIVE
                             </p>
                             <p className="text-[10px] font-bold text-indigo-100 italic">"{req.parsed_data.provider_recommendation}"</p>
                          </div>
                        )}
                     </div>
                  </div>
                  <div className="flex gap-4">
                    <span className="px-3 py-1 bg-primary/20 text-primary text-[10px] rounded-md font-black uppercase tracking-tighter">
                      {req.parsed_data.category}
                    </span>
                    <button 
                      onClick={() => handleTaskComplete(req)}
                      disabled={req.status === 'Completed'}
                      className={`px-4 py-1 text-[10px] rounded-md font-black uppercase tracking-tighter transition-all ${req.status === 'Pending' ? 'bg-accent/20 text-accent group-hover:bg-accent group-hover:text-black cursor-pointer' : 'bg-gray-700/50 text-gray-400 cursor-not-allowed'}`}
                    >
                      {req.status === 'Pending' ? 'Mark Complete' : 'Finished'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Guest Voice Feed (QUALITATIVE) */}
          <GlassCard className="border-t-4 border-primary/20">
             <h3 className="font-bold text-sm tracking-widest opacity-80 uppercase mb-6 flex items-center gap-2">
                <span className="text-xl text-primary">🎙️</span> The Guest Voice
             </h3>
             <div className="grid grid-cols-2 gap-4">
                {requests.filter((r:any) => r.parsed_data.type === 'feedback').slice(0, 4).map((f: any) => (
                  <div key={f.id} className="p-4 bg-white/3 rounded-xl border border-white/5 flex flex-col gap-2 hover:border-primary/20 transition-all">
                    <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-widest opacity-40">
                       <span>Room {f.room_number}</span>
                       <span className={f.parsed_data.sentiment === 'Positive' ? 'text-green-400' : 'text-accent'}>{f.parsed_data.sentiment}</span>
                    </div>
                    <p className="text-xs italic opacity-95 leading-relaxed">"{f.raw_text}"</p>
                  </div>
                ))}
                {requests.filter((r:any) => r.parsed_data.type === 'feedback').length === 0 && <p className="col-span-2 text-center py-6 opacity-30 text-xs italic">Analyzing guest feedback logs...</p>}
             </div>
          </GlassCard>

          {/* Revenue & Strategy Engine: Dynamic Pricing & AI Rewards */}
          <div className="grid grid-cols-12 gap-8 mt-4">
             {/* 1. Dynamic Pricing Card */}
             <div className="col-span-5">
                <GlassCard className="border-t-4 border-indigo-400 h-full">
                   <div className="flex justify-between items-center mb-6">
                      <h3 className="font-bold text-[10px] tracking-widest opacity-80 uppercase">Room Pricing Engine</h3>
                      <span className="text-[10px] font-black text-indigo-300">ACTIVE: DEMAND ALGO</span>
                   </div>
                   <div className="flex flex-col items-center justify-center py-6 border-y border-white/5 bg-white/5 rounded-xl">
                      <div className="text-[10px] opacity-40 uppercase font-black mb-1">multiplier</div>
                      <div className="text-5xl font-black text-indigo-400 tracking-tighter">
                         {revenue?.dynamic_pricing_engine?.room_price_multiplier || "x1.0"}
                      </div>
                      <div className="text-[11px] font-bold mt-2 text-white/70">
                         Suggested Rate: {revenue?.dynamic_pricing_engine?.suggested_room_rate || "$250"}
                      </div>
                   </div>
                   <p className="text-[9px] opacity-40 text-center mt-4 italic">Adjusting rates based on {revenue?.dynamic_pricing_engine?.current_occupancy || "0%"} real-time occupancy.</p>
                </GlassCard>
             </div>

             {/* 2. AI Service Recovery Rewards (CRITICAL FOR LOYALTY) */}
             <div className="col-span-7">
                <GlassCard className="border-t-4 border-accent h-full">
                   <div className="flex justify-between items-center mb-6">
                      <h3 className="font-bold text-[10px] tracking-widest opacity-80 uppercase">AI Service Recovery Rewards</h3>
                      <div className="w-2 h-2 rounded-full bg-accent animate-ping"></div>
                   </div>
                   <div className="grid grid-cols-2 gap-4">
                      {revenue?.service_recovery_rewards?.slice(0, 4).map((reward: any, i: number) => (
                        <div key={i} className="p-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all cursor-pointer">
                           <div className="flex justify-between items-center mb-1">
                              <span className="text-[10px] font-black text-accent uppercase">ROOM {reward.room_number}</span>
                              <span className="text-[9px] opacity-40 font-bold">{reward.impact} PRIORITY</span>
                           </div>
                           <p className="text-[9px] opacity-70 mb-2 truncate">Issue: {reward.issue}</p>
                           <div className="p-2 bg-accent/20 rounded-md text-[10px] font-bold text-accent text-center border border-accent/20">
                              🎁 Reward: {reward.suggested_reward}
                           </div>
                        </div>
                      ))}
                      {!revenue?.service_recovery_rewards && <div className="col-span-2 text-center py-10 opacity-20 text-xs italic">Analyzing guest sentiment for recovery needs...</div>}
                   </div>
                </GlassCard>
             </div>
          </div>
        </div>

        {/* Right Column: AI Analyst Chat */}
        <div className="col-span-4 flex flex-col gap-8">
          <GlassCard className="sticky top-8 border-t-4 border-green-500 flex flex-col h-[85vh]">
            <div className="flex justify-between items-center mb-6">
               <h3 className="font-bold text-sm tracking-widest opacity-80 uppercase">AI Operational Analyst</h3>
               <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_10px_var(--green-500)]"></div>
            </div>
            
            <div className="flex-1 bg-black/40 rounded-2xl p-5 overflow-y-auto mb-6 custom-scrollbar border border-white/5 border-inset font-medium leading-relaxed">
               {!analysis ? (
                  <div className="h-full flex flex-col items-center justify-center gap-4 text-center">
                     <span className="text-4xl animate-bounce">🤖</span>
                     <p className="max-w-[200px] text-xs opacity-50 uppercase tracking-[0.2em] font-black italic">Awaiting query on staffing or sentiment...</p>
                  </div>
               ) : (
                  <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                     <div>
                        <span className="text-[10px] font-black text-green-400 uppercase tracking-widest mb-2 block">Manager Report</span>
                        <p className="text-sm opacity-90">{analysis.explanation}</p>
                     </div>
                     <div className="p-4 bg-green-500/10 rounded-xl border border-green-500/20">
                        <span className="text-[10px] font-black text-green-400 uppercase tracking-widest mb-2 block">AI Action Directive</span>
                        <p className="text-sm font-bold text-white leading-snug">{analysis.recommendation}</p>
                     </div>
                  </div>
               )}
            </div>

            <form onSubmit={handleCopilotAnalysis} className="relative mt-auto">
               <input 
                  type="text" 
                  value={copilotQuery}
                  onChange={(e) => setCopilotQuery(e.target.value)}
                  placeholder="Ask about staffing or guest mood..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-4 px-6 text-sm focus:outline-none focus:border-green-500/50 transition-all pr-24 shadow-inner"
               />
               <button 
                  disabled={loading}
                  className="absolute right-2 top-2 bg-green-500 hover:bg-green-400 text-black font-black uppercase text-[10px] tracking-widest py-2 px-5 rounded-lg h-10 transition-all shadow-lg active:scale-95 disabled:grayscale"
               >
                  {loading ? 'WAIT' : 'QUERY'}
               </button>
            </form>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
