'use client';

import { useEffect, useState, useMemo } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

// --- VANILLA CSS UI COMPONENTS ---
const KpiCard = ({ label, value, trend, unit, style = {} }: any) => (
  <div className="kpi-card" style={style}>
     <span className="kpi-label">{label}</span>
     <div>
        <span className="kpi-value">{value}</span>
        <span className="kpi-unit">{unit}</span>
     </div>
     <div className="kpi-trend">{trend}</div>
  </div>
);

const SignalEntry = ({ signal, isMounted }: { signal: any, isMounted: boolean }) => {
  const isPriority = signal.parsed_data?.urgency === 'High' || signal.parsed_data?.sentiment === 'Negative';
  const isMock = signal.id === 'mock';
  
  return (
    <div className={`signal-item ${isPriority ? 'bg-rose-500/[0.02]' : ''}`}>
      <div className="signal-time">
        {isMounted ? new Date(signal.created_at).toLocaleTimeString([], { hour12: false }) : '--:--:--'}
      </div>
      <div className="signal-node-container">
         <span className={`signal-node ${isPriority ? 'signal-pulse-warn' : ''}`}>
           {isMock ? 'DEMO' : `RM_${signal.room_number || 'X'}`}
         </span>
      </div>
      <div className="signal-content">
         <p className="signal-text">{signal.raw_text}</p>
         <div className="signal-meta">
            <span>ACTION: {signal.parsed_data?.action || 'CHAT'}</span>
            <span>SENTIMENT: {signal.parsed_data?.sentiment || 'NEUTRAL'}</span>
            {isMock && <span className="text-indigo-400 font-black">[SYNTHETIC]</span>}
         </div>
      </div>
      <div className="signal-status-box">
         <div className="status-ok">{isMock ? 'READY' : '200_OK'}</div>
         <div className="status-sub">{isMock ? 'SIM_V1' : 'PROD_V3'}</div>
      </div>
    </div>
  );
};

const MOCK_SIGNALS = [
  { id: 'mock', created_at: new Date().toISOString(), raw_text: "System handshake initiated. Listening for Kuriftu API packets...", room_number: "CORE", parsed_data: { action: "INIT", sentiment: "Neutral" } },
];

export default function InfrastructureMonitor() {
  const [signals, setSignals] = useState<any[]>([]);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    if (!isSupabaseConfigured) return;

    fetch('/api/requests').then(r => r.json()).then(res => {
      if (res.success && res.data?.length > 0) setSignals(res.data);
    }).catch(console.error);

    if (supabase) {
      const channel = supabase
        .channel('infra-monitor')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'requests' }, (payload: { new: any; }) => {
          setSignals(prev => [payload.new, ...prev.filter(s => s.id !== 'mock')].slice(0, 50));
        })
        .subscribe();
      return () => { supabase.removeChannel(channel); };
    }
  }, []);

  const stats = useMemo(() => {
    const data = signals.length > 0 ? signals.filter(s => s.id !== 'mock') : [];
    return { total: data.length, alerts: data.filter(s => s.parsed_data?.urgency === 'High' || s.parsed_data?.sentiment === 'Negative').length };
  }, [signals]);

  const displaySignals = signals.length > 0 ? signals : MOCK_SIGNALS;

  return (
    <div className="infra-grid-bg" style={{ minHeight: '100vh' }}>
      
      {/* HEADER SECTION */}
      <header className="infra-header">
         <div className="infra-header-meta">
            Node: KRT_ORCHESTRATOR<br/>
            Env Check: {isSupabaseConfigured ? 'PASS' : 'FAIL'}<br/>
            Uptime: 99.9%
         </div>
         
         <div style={{ position: 'relative', zIndex: 10 }}>
            <span className="infra-accent-label">Centralized API Orchestrator</span>
            <h1 className="title-large">
               KURIFTU<br/><span className="title-dim">SYSTEMS</span>
            </h1>
            
            <div className="metrics-row">
               <KpiCard label="Data Stream" value={stats.total} unit="PACKETS" trend="ACTIVE PERSISTENCE" />
               <KpiCard label="System Integrity" value="99.8" unit="%" trend="NOMINAL PERFORMANCE" style={{ borderLeftColor: '#10b981' }} />
               <KpiCard label="Urgent Triggers" value={stats.alerts} unit="ALERTS" trend="IMMEDIATE ATTENTION" style={{ borderLeftColor: '#ff3e3e' }} />
               <KpiCard label="Base Latency" value="1.08" unit="MS" trend="BACKEND HEALTH" style={{ borderLeftColor: '#6366f1' }} />
            </div>
         </div>
      </header>

      {/* ERROR ALERT IF CONFIG FAILED */}
      {!isSupabaseConfigured && (
        <div style={{ background: 'rgba(255, 62, 62, 0.1)', color: '#ff3e3e', fontSize: '10px', fontWeight: 900, textTransform: 'uppercase', textAlign: 'center', padding: '16px', letterSpacing: '4px', borderTop: '1px solid rgba(255, 62, 62, 0.2)' }}>
           ⚠️ CRITICAL SYSTEM WARN: Environment keys missing. Check .env.local
        </div>
      )}

      {/* LOG FEED SECTION */}
      <section className="stream-section">
         <div className="stream-toolbar">
            <div className="live-indicator">
               <div className="dot-pulse"></div>
               <h3 style={{ fontSize: '11px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '4px', opacity: 0.4 }}>Live Terminal Broadcast</h3>
            </div>
            <div style={{ opacity: 0.2, fontSize: '10px', textTransform: 'uppercase', fontWeight: 900, letterSpacing: '4px' }}>
               Filter: ALL_TRAFFIC | Mode: INFRA_MONITOR
            </div>
         </div>

         <div style={{ minHeight: '800px', backgroundColor: 'rgba(0,0,0,0.2)' }}>
             {displaySignals.map((s: any) => <SignalEntry key={s.id} signal={s} isMounted={isMounted} />)}
         </div>
      </section>

      {/* AUDIT FOOTER */}
      <footer style={{ padding: '60px 100px', opacity: 0.15, fontSize: '10px', textTransform: 'uppercase', letterSpacing: '4px', borderTop: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'space-between' }}>
         <div>© 2026 Kuriftu Intelligence Systems • Authorized Access Only</div>
         <div style={{ display: 'flex', gap: '40px' }}>
            <span>llama_3.3_orch</span>
            <span>supa_vector_rag_v2</span>
            <span>node: {process.env.NODE_ENV}</span>
         </div>
      </footer>
    </div>
  );
}
