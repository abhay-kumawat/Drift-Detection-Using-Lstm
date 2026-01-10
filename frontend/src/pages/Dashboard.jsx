import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import BreathingExercise from '../components/BreathingExercise';
import axios from 'axios';
import { Button } from '../components/ui/button';
import {
  Brain, Activity, Mouse, Clock, Eye, AlertTriangle, CheckCircle,
  Menu, X, Pause, Play, Trash2, LayoutDashboard, ChevronRight,
  Target, Zap, Moon, Sun, Leaf, Palette, BarChart2, List, Shield, PieChart, Wind
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell,
  AreaChart, Area, Pie, PieChart as RePieChart, Legend
} from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const GlassCard = ({ children, className = "", delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, delay, ease: "easeOut" }}
    className={`bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl shadow-2xl overflow-hidden ${className}`}
  >
    {children}
  </motion.div>
);

const StatCard = ({ icon: Icon, label, value, subtext, color, delay }) => (
  <GlassCard delay={delay} className="p-6 flex flex-col justify-between hover:bg-white/10 transition-colors duration-300">
    <div className="flex items-start justify-between">
      <div className={`p-3 rounded-2xl ${color} bg-opacity-20`}>
        <Icon className={`w-6 h-6 ${color.replace('bg-', 'text-')}`} />
      </div>
      {subtext && <span className="text-xs text-white/40 font-medium tracking-wider uppercase">{subtext}</span>}
    </div>
    <div className="mt-4">
      <h3 className="text-3xl font-bold text-white tracking-tight">{value}</h3>
      <p className="text-sm text-white/60 font-medium mt-1">{label}</p>
    </div>
  </GlassCard>
);

const THEMES = {
  nebula: { label: 'Nebula', bg: 'from-blue-900 via-purple-900 to-black', accent: 'blue' },
  forest: { label: 'Forest', bg: 'from-emerald-900 via-green-900 to-black', accent: 'emerald' },
  midnight: { label: 'Midnight', bg: 'bg-black', accent: 'gray' },
  minimal: { label: 'Minimal', bg: 'bg-neutral-900', accent: 'white' },
};

const Dashboard = () => {
  const navigate = useNavigate();
  const [sessionId, setSessionId] = useState(null);
  const [isTracking, setIsTracking] = useState(false);
  const [metrics, setMetrics] = useState({
    activeTime: 0,
    scrolls: 0,
    clicks: 0,
    mouseMovements: 0,
    idleTime: 0,
    tabCount: 1
  });
  const [driftAnalysis, setDriftAnalysis] = useState(null);
  const [recentEvents, setRecentEvents] = useState([]);
  const [paused, setPaused] = useState(false);
  const [sites, setSites] = useState({});
  const [nowTick, setNowTick] = useState(Date.now());

  // Zen Mode State
  const [zenMode, setZenMode] = useState(false);
  const [focusGoal, setFocusGoal] = useState("");
  const [isSettingGoal, setIsSettingGoal] = useState(true);
  const [timerTime, setTimerTime] = useState(25 * 60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [zenTheme, setZenTheme] = useState('minimal');
  const [isBreathing, setIsBreathing] = useState(false);
  const [activeSound, setActiveSound] = useState(null); // 'rain', 'forest', 'white'
  const [zenTasks, setZenTasks] = useState([]);
  const [newTaskInput, setNewTaskInput] = useState("");

  const audioRef = useRef(new Audio());

  useEffect(() => {
    if (activeSound) {
      const urls = {
        rain: "https://actions.google.com/sounds/v1/weather/rain_heavy_loud.ogg",
        forest: "https://actions.google.com/sounds/v1/ambiences/forest_morning.ogg",
        white: "https://actions.google.com/sounds/v1/ambiences/coffee_shop.ogg" // Placeholder for white noise-ish
      };
      audioRef.current.src = urls[activeSound];
      audioRef.current.loop = true;
      audioRef.current.play().catch(e => console.log("Audio play failed", e));
    } else {
      audioRef.current.pause();
    }
  }, [activeSound]);

  const addZenTask = (e) => {
    if (e.key === 'Enter' && newTaskInput.trim()) {
      setZenTasks([...zenTasks, { id: Date.now(), text: newTaskInput.trim(), completed: false }]);
      setNewTaskInput("");
    }
  };

  const toggleZenTask = (id) => {
    setZenTasks(zenTasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  const deleteZenTask = (id) => {
    setZenTasks(zenTasks.filter(t => t.id !== id));
  };

  // Analytics State
  const [analytics, setAnalytics] = useState(null);
  const [isLoadingAnalytics, setIsLoadingAnalytics] = useState(false);

  // --- LOGIC SECTION ---

  const startSession = useCallback(async () => {
    try {
      const response = await axios.post(`${API}/session/start`, {});
      setSessionId(response.data.id);
      setIsTracking(true);
    } catch (error) { console.error(error); }
  }, []);

  const logEvent = useCallback(async (eventType, data = {}) => {
    if (!sessionId) return;
    try {
      await axios.post(`${API}/tracking/event`, { session_id: sessionId, event_type: eventType, data });
    } catch (error) { console.error(error); }
  }, [sessionId]);

  const getDriftAnalysis = useCallback(async () => {
    if (!sessionId) return;
    try {
      const response = await axios.get(`${API}/tracking/analysis/${sessionId}`);
      setDriftAnalysis(response.data);
    } catch (error) { console.error(error); }
  }, [sessionId]);

  const fetchAnalytics = useCallback(async () => {
    try {
      setIsLoadingAnalytics(true);
      const response = await axios.get(`${API}/activity/stats`);
      setAnalytics(response.data);
    } catch (error) {
      console.error("Error fetching analytics:", error);
    } finally {
      setIsLoadingAnalytics(false);
    }
  }, []);

  const generateDemoData = async () => {
    try {
      await axios.post(`${API}/activity/demo`);
      fetchAnalytics(); // Refresh data
    } catch (error) {
      console.error("Error generating demo data:", error);
    }
  };

  useEffect(() => {
    startSession();
    fetchAnalytics();
    const interval = setInterval(fetchAnalytics, 5000);
    return () => clearInterval(interval);
  }, [startSession, fetchAnalytics]);

  // Timer Logic
  useEffect(() => {
    if (!isTracking) return;
    const t = setInterval(() => setMetrics(p => ({ ...p, activeTime: p.activeTime + 1 })), 1000);
    return () => clearInterval(t);
  }, [isTracking]);

  useEffect(() => {
    let interval;
    if (isTimerRunning && timerTime > 0) {
      interval = setInterval(() => setTimerTime(prev => prev - 1), 1000);
    } else if (timerTime === 0) {
      setIsTimerRunning(false);
    }
  }, [isTimerRunning, timerTime]);

  const [liveDuration, setLiveDuration] = useState(0);
  useEffect(() => {
    if (!analytics?.current_visit) return;
    const start = new Date(analytics.current_visit.start_time).getTime();
    const update = () => setLiveDuration(Math.floor((Date.now() - start) / 1000));
    update();
    const i = setInterval(update, 1000);
    return () => clearInterval(i);
  }, [analytics?.current_visit]);


  // Event Listeners (Condensed)
  useEffect(() => {
    if (!isTracking) return;
    const handleEvents = (type, data) => logEvent(type, data);
    const scroll = () => { setMetrics(p => ({ ...p, scrolls: p.scrolls + 1 })); handleEvents('scroll', { y: window.scrollY }); };
    const click = (e) => { setMetrics(p => ({ ...p, clicks: p.clicks + 1 })); handleEvents('click', { x: e.clientX, y: e.clientY }); };

    let moveTimeout, moveCount = 0;
    const move = () => {
      moveCount++; clearTimeout(moveTimeout);
      moveTimeout = setTimeout(() => {
        if (moveCount > 5) { setMetrics(p => ({ ...p, mouseMovements: p.mouseMovements + 1 })); handleEvents('mousemove', { count: moveCount }); }
        moveCount = 0;
      }, 500);
    };

    window.addEventListener('scroll', scroll);
    document.addEventListener('click', click);
    document.addEventListener('mousemove', move);

    return () => {
      window.removeEventListener('scroll', scroll);
      document.removeEventListener('click', click);
      document.removeEventListener('mousemove', move);
    };
  }, [isTracking, logEvent]);

  // Idle & Drift Checks
  useEffect(() => {
    if (!isTracking || !sessionId) return;
    const driftInterval = setInterval(getDriftAnalysis, 10000);
    return () => clearInterval(driftInterval);
  }, [isTracking, sessionId, getDriftAnalysis]);

  useEffect(() => {
    if (!isTracking || !sessionId || paused) return;
    const fetchEvents = async () => {
      try {
        const response = await axios.get(`${API}/tracking/events/${sessionId}`);
        setRecentEvents(response.data.events || []);
      } catch (error) { }
    };
    const t = setInterval(fetchEvents, 2000);
    fetchEvents();
    return () => clearInterval(t);
  }, [isTracking, sessionId, paused]);

  // Site Timers
  const siteKey = () => `${window.location.hostname}${window.location.pathname}`;
  const updateSiteTime = useCallback((key, action) => {
    setSites(prev => {
      const cur = prev[key] || { total: 0, lastStart: Date.now() };
      if (action === 'start') return { ...prev, [key]: { ...cur, lastStart: Date.now() } };
      const elapsed = cur.lastStart ? Math.floor((Date.now() - cur.lastStart) / 1000) : 0;
      return { ...prev, [key]: { ...cur, total: (cur.total || 0) + elapsed, lastStart: null } };
    });
  }, []);

  useEffect(() => {
    const k = siteKey(); updateSiteTime(k, 'start');
    const hV = () => updateSiteTime(k, document.hidden ? 'stop' : 'start');
    document.addEventListener('visibilitychange', hV);
    return () => { updateSiteTime(k, 'stop'); document.removeEventListener('visibilitychange', hV); };
  }, [updateSiteTime]);

  useEffect(() => { const t = setInterval(() => setNowTick(Date.now()), 1000); return () => clearInterval(t); }, []);

  // --- UI ---
  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const chartData = useMemo(() => Object.entries(sites).map(([k, v]) => ({
    name: k.slice(-15), seconds: (v.total || 0) + (v.lastStart ? Math.floor((Date.now() - v.lastStart) / 1000) : 0)
  })).sort((a, b) => b.seconds - a.seconds).slice(0, 5), [sites, nowTick]);

  const driftScore = driftAnalysis?.drift_score || 0;
  const isDrifting = driftAnalysis?.is_drifting || false;

  const currentTheme = THEMES[zenTheme];

  return (
    <div className={`min-h-screen text-white font-sans selection:bg-blue-500/30 overflow-hidden relative transition-colors duration-1000 ${currentTheme.bg.startsWith('bg') ? currentTheme.bg : 'bg-black'}`}>

      {/* Dynamic Background Gradients */}
      {!currentTheme.bg.startsWith('bg') && (
        <div className={`fixed inset-0 z-0 bg-gradient-to-br ${currentTheme.bg} opacity-50`} />
      )}

      {/* Ambient Orbs */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className={`absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full blur-[120px] opacity-20 transition-all duration-1000 ${isDrifting ? 'bg-red-600' : (zenTheme === 'forest' ? 'bg-green-600' : 'bg-blue-600')}`} />
        <div className={`absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full blur-[120px] opacity-20 transition-all duration-1000 ${zenTheme === 'forest' ? 'bg-emerald-600' : 'bg-purple-600'}`} />
      </div>

      {/* Main Container */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 py-10 flex flex-col min-h-screen">

        {/* Header */}
        <header className={`flex items-center justify-between mb-12 transition-opacity duration-500 ${zenMode ? 'opacity-0 hover:opacity-100' : 'opacity-100'}`}>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/5 shadow-inner">
              <Brain className={`w-7 h-7 ${isDrifting ? 'text-red-400' : 'text-blue-400'}`} />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">DriftDetect</h1>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button onClick={() => navigate('/')} className="text-sm font-medium text-white/60 hover:text-white transition-colors">Back</button>
            <button
              onClick={() => setZenMode(!zenMode)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all border ${zenMode ? 'bg-white text-black border-white' : 'bg-white/10 text-white border-white/20'}`}
            >
              {zenMode ? 'Exit Zen' : 'Zen Mode'}
            </button>
          </div>
        </header>

        {/* Dashboard Content */}
        <AnimatePresence mode="wait">
          {!zenMode ? (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 space-y-8"
            >
              {/* TOP SECTION: LIVE METRICS */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Stats Column */}
                <div className="lg:col-span-12 flex flex-col gap-6">
                  {/* Hero Card */}
                  <GlassCard className="p-8 relative overflow-hidden min-h-[300px] flex items-center justify-between">
                    <div className="relative z-10 max-w-lg">
                      <h2 className={`text-5xl font-bold mb-4 ${isDrifting ? 'text-red-100' : 'text-white'}`}>{isDrifting ? 'Drift Detected' : 'Deep Focus'}</h2>
                      <p className="text-lg text-white/60 mb-8">{driftAnalysis?.recommendation || "Monitoring focus levels..."}</p>
                      <div className="flex gap-4">
                        <div className="px-5 py-2 rounded-xl bg-white/10 border border-white/10">
                          <p className="text-xs text-white/40 uppercase font-bold">Score</p>
                          <p className="text-xl font-mono font-bold">{100 - Math.round(driftScore)}</p>
                        </div>
                        <div className="px-5 py-2 rounded-xl bg-white/10 border border-white/10">
                          <p className="text-xs text-white/40 uppercase font-bold">Time</p>
                          <p className="text-xl font-mono font-bold">{formatTime(metrics.activeTime)}</p>
                        </div>
                      </div>
                    </div>
                  </GlassCard>

                  {/* Metrics Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <StatCard icon={Mouse} label="Clicks" value={metrics.clicks} color="bg-pink-500" delay={0.1} />
                    <StatCard icon={Activity} label="Scrolls" value={metrics.scrolls} color="bg-emerald-500" delay={0.2} />
                    <StatCard icon={Eye} label="Idle" value={`${metrics.idleTime}s`} color="bg-orange-500" delay={0.3} />
                    <StatCard icon={LayoutDashboard} label="Tabs" value={metrics.tabCount} color="bg-indigo-500" delay={0.4} />
                  </div>
                </div>
              </div>

              {/* BOTTOM SECTION: ANALYTICS */}
              <div className="border-t border-white/10 pt-8">
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h2 className="text-2xl font-bold flex items-center gap-2">
                      <BarChart2 className="w-6 h-6 text-blue-400" /> Usage Analytics
                    </h2>
                    <p className="text-white/40 text-sm mt-1">Detailed breakdown of website usage, focus patterns, and history.</p>
                  </div>
                </div>

                {analytics ? (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Hourly Chart */}
                    <GlassCard className="lg:col-span-2 p-6 h-[400px]">
                      <h3 className="font-bold text-lg mb-6">Hourly Usage Pattern</h3>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.hourly} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                          <XAxis dataKey="hour" stroke="rgba(255,255,255,0.2)" fontSize={12} tickLine={false} axisLine={false} />
                          <YAxis stroke="rgba(255,255,255,0.2)" fontSize={12} tickLine={false} axisLine={false} />
                          <Tooltip
                            contentStyle={{ backgroundColor: '#000', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                            itemStyle={{ color: '#fff' }}
                          />
                          <Legend wrapperStyle={{ paddingTop: '20px' }} />
                          <Bar dataKey="focus" name="Focus Work" stackId="a" fill="#3b82f6" radius={[0, 0, 4, 4]} />
                          <Bar dataKey="distraction" name="Distraction" stackId="a" fill="#ef4444" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </GlassCard>

                    {/* Focus Gauge & Summary */}
                    <div className="flex flex-col gap-6">
                      <GlassCard className="p-6 flex-1 flex flex-col items-center justify-center text-center">
                        <h3 className="font-bold text-lg mb-4 text-white/50">Focus Ratio</h3>
                        <div className="relative w-48 h-48 flex items-center justify-center">
                          <ResponsiveContainer width="100%" height="100%">
                            <RePieChart>
                              <Pie
                                data={[
                                  { name: 'Focus', value: analytics.summary.total_focus_min },
                                  { name: 'Distraction', value: analytics.summary.total_distraction_min }
                                ]}
                                cx="50%" cy="50%"
                                innerRadius={60}
                                outerRadius={80}
                                paddingAngle={5}
                                dataKey="value"
                              >
                                <Cell fill="#3b82f6" />
                                <Cell fill="#ef4444" />
                              </Pie>
                            </RePieChart>
                          </ResponsiveContainer>
                          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                            <span className="text-3xl font-bold text-white">{analytics.summary.focus_ratio}%</span>
                            <span className="text-xs text-white/40 uppercase tracking-wider">Productive</span>
                          </div>
                        </div>
                        <div className="w-full grid grid-cols-2 gap-4 mt-6">
                          <div className="bg-blue-500/10 p-3 rounded-xl border border-blue-500/20">
                            <p className="text-xs text-blue-300">Focus Time</p>
                            <p className="text-xl font-bold">{Math.round(analytics.summary.total_focus_min)}m</p>
                          </div>
                          <div className="bg-red-500/10 p-3 rounded-xl border border-red-500/20">
                            <p className="text-xs text-red-300">Distraction</p>
                            <p className="text-xl font-bold">{Math.round(analytics.summary.total_distraction_min)}m</p>
                          </div>
                        </div>
                      </GlassCard>
                    </div>

                    {/* Visit Log Table */}
                    <GlassCard className="lg:col-span-3 p-6">
                      <h3 className="font-bold text-lg mb-4">Recent Website Visits</h3>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="text-xs uppercase text-white/40 border-b border-white/10">
                              <th className="py-3 font-medium">Domain</th>
                              <th className="py-3 font-medium">Path</th>
                              <th className="py-3 font-medium">Category</th>
                              <th className="py-3 font-medium">Time Range</th>
                              <th className="py-3 font-medium text-right">Duration</th>
                            </tr>
                          </thead>
                          <tbody className="text-sm">
                            {/* Live Visit Row */}
                            {analytics.current_visit && (
                              <tr className="border-b border-blue-500/30 bg-blue-500/10 animate-pulse">
                                <td className="py-3 text-white font-medium flex items-center gap-2">
                                  <div className="w-2 h-2 rounded-full bg-green-500 animate-ping" />
                                  <img src={`https://www.google.com/s2/favicons?domain=${analytics.current_visit.domain}&sz=32`} className="w-4 h-4 rounded-sm opacity-70" alt="" />
                                  {analytics.current_visit.domain}
                                  <span className="text-[10px] bg-blue-500 text-white px-1.5 py-0.5 rounded uppercase font-bold tracking-wider ml-2">Live</span>
                                </td>
                                <td className="py-3 text-white/50 truncate max-w-[200px]">{analytics.current_visit.url}</td>
                                <td className="py-3">
                                  <span className={`px-2 py-1 rounded text-[10px] uppercase font-bold tracking-wider ${analytics.current_visit.category === 'focus' ? 'bg-blue-500/20 text-blue-300' :
                                    analytics.current_visit.category === 'distraction' ? 'bg-red-500/20 text-red-300' : 'bg-white/10 text-white/50'
                                    }`}>
                                    {analytics.current_visit.category}
                                  </span>
                                </td>
                                <td className="py-3 text-blue-300 font-bold font-mono text-xs">
                                  {new Date(analytics.current_visit.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })} - Now
                                </td>
                                <td className="py-3 text-right font-mono text-blue-300 font-bold">
                                  {liveDuration < 60 ? `${liveDuration}s` : `${Math.floor(liveDuration / 60)}m ${liveDuration % 60}s`}
                                </td>
                              </tr>
                            )}
                            {analytics.visits.map((visit) => (
                              <tr key={visit.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                                <td className="py-3 text-white font-medium flex items-center gap-2">
                                  <img src={`https://www.google.com/s2/favicons?domain=${visit.domain}&sz=32`} className="w-4 h-4 rounded-sm opacity-70" alt="" />
                                  {visit.domain}
                                </td>
                                <td className="py-3 text-white/50 truncate max-w-[200px]">{visit.url}</td>
                                <td className="py-3">
                                  <span className={`px-2 py-1 rounded text-[10px] uppercase font-bold tracking-wider ${visit.category === 'focus' ? 'bg-blue-500/20 text-blue-300' :
                                    visit.category === 'distraction' ? 'bg-red-500/20 text-red-300' : 'bg-white/10 text-white/50'
                                    }`}>
                                    {visit.category}
                                  </span>
                                </td>
                                <td className="py-3 text-white/60 font-mono text-xs">
                                  {new Date(visit.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })} - {new Date(visit.end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                </td>
                                <td className="py-3 text-right font-mono text-white/60">
                                  {visit.duration < 60 ? `${Math.round(visit.duration)}s` : `${Math.round(visit.duration / 60)}m`}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </GlassCard>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-20 bg-white/5 rounded-3xl border border-white/10">
                    <BarChart2 className="w-12 h-12 text-white/20 mb-4" />
                    <h3 className="text-xl font-bold mb-2">No Analytics Data</h3>
                    <p className="text-white/40 mb-6 max-w-md text-center">Generate demo data to see the visual breakdown of focus vs distraction and hourly usage patterns.</p>
                    <button
                      onClick={generateDemoData}
                      disabled={isLoadingAnalytics}
                      className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-full font-bold transition-all shadow-lg shadow-blue-500/25"
                    >
                      Generate Demo Data
                    </button>
                  </div>
                )}
              </div>
            </motion.div>

          ) : (

            /* --- ZEN MODE --- */
            <motion.div
              key="zen"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex-1 flex flex-col items-center justify-center relative"
            >
              <AnimatePresence>
                {isBreathing && <BreathingExercise onClose={() => setIsBreathing(false)} />}
              </AnimatePresence>

              {/* Focus Goal Input */}
              {isSettingGoal ? (
                <motion.div layoutId="goal-input" className="w-full max-w-xl text-center">
                  <h2 className="text-3xl font-light text-white/80 mb-8">What is your main focus?</h2>
                  <input
                    autoFocus
                    type="text"
                    value={focusGoal}
                    onChange={(e) => setFocusGoal(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && setIsSettingGoal(false)}
                    placeholder="e.g., Finish Research Report..."
                    className="w-full bg-transparent border-b-2 border-white/20 text-4xl text-center py-4 focus:outline-none focus:border-white/60 transition-colors placeholder:text-white/20"
                  />
                  <button
                    onClick={() => setIsSettingGoal(false)}
                    className="mt-8 px-8 py-2 rounded-full bg-white/10 hover:bg-white/20 transition-all text-sm uppercase tracking-widest"
                  >
                    Begin
                  </button>
                </motion.div>
              ) : (
                <div className="text-center w-full max-w-4xl relative z-10 transition-all flex flex-col items-center">
                  {/* Main Goal Display */}
                  <motion.div layoutId="goal-input" className="mb-12 cursor-pointer" onClick={() => setIsSettingGoal(true)}>
                    <h3 className="text-white/40 uppercase tracking-[0.2em] text-sm mb-4">Current Focus</h3>
                    <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-white drop-shadow-2xl">{focusGoal || "Deep Work"}</h1>
                  </motion.div>

                  {/* Timer & Session Stats */}
                  <div className="flex flex-col md:flex-row items-center justify-center gap-12 md:gap-24 mb-12">

                    {/* Countdown Timer */}
                    <div className="text-center group">
                      <div className="relative w-64 h-64 flex items-center justify-center">
                        {/* Ring SVG */}
                        <svg className="absolute inset-0 w-full h-full -rotate-90">
                          <circle cx="128" cy="128" r="120" stroke="currentColor" strokeWidth="4" className="text-white/5" fill="none" />
                          <motion.circle
                            cx="128" cy="128" r="120" stroke="currentColor" strokeWidth="4"
                            className="text-white" fill="none"
                            initial={{ pathLength: 1 }}
                            animate={{ pathLength: timerTime / (25 * 60) }}
                            transition={{ duration: 1, ease: 'linear' }}
                            strokeLinecap="round"
                          />
                        </svg>
                        <div className="text-6xl font-mono font-light tracking-tighter">{formatTime(timerTime)}</div>
                      </div>

                      {/* Timer Controls */}
                      <div className="flex items-center justify-center gap-4 mt-6 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => setTimerTime(25 * 60)} className="px-3 py-1 rounded bg-white/10 text-xs hover:bg-white/20">25m</button>
                        <button onClick={() => setTimerTime(50 * 60)} className="px-3 py-1 rounded bg-white/10 text-xs hover:bg-white/20">50m</button>
                        <button onClick={() => setIsTimerRunning(!isTimerRunning)} className="p-2 rounded-full bg-white text-black hover:scale-110 transition-transform">
                          {isTimerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                        </button>
                      </div>
                    </div>

                    {/* Session Stats */}
                    <div className="flex flex-col gap-8 opacity-60 hover:opacity-100 transition-opacity text-left">
                      <div>
                        <p className="text-xs uppercase tracking-wider text-white/50 mb-1">Session Duration</p>
                        <p className="text-4xl font-light">{formatTime(metrics.activeTime)}</p>
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-wider text-white/50 mb-1">Focus Score</p>
                        <p className={`text-4xl font-light ${isDrifting ? 'text-red-300' : 'text-blue-300'}`}>{100 - Math.round(driftScore)}</p>
                      </div>
                    </div>
                  </div>

                  {/* Zen Tasks */}
                  <div className="w-full max-w-md">
                    <div className="flex items-center border-b border-white/10 pb-2 mb-4">
                      <input
                        type="text"
                        placeholder="Add a sub-task..."
                        value={newTaskInput}
                        onChange={(e) => setNewTaskInput(e.target.value)}
                        onKeyDown={addZenTask}
                        className="bg-transparent w-full text-white placeholder:text-white/20 focus:outline-none"
                      />
                    </div>
                    <div className="space-y-2">
                      {zenTasks.map(task => (
                        <div key={task.id} className="group flex items-center justify-between text-left p-2 rounded hover:bg-white/5 transition-colors">
                          <div className="flex items-center gap-3 cursor-pointer" onClick={() => toggleZenTask(task.id)}>
                            <div className={`w-4 h-4 rounded-full border border-white/30 flex items-center justify-center ${task.completed ? 'bg-white/50 border-transparent' : ''}`}>
                              {task.completed && <div className="w-2 h-2 bg-white rounded-full" />}
                            </div>
                            <span className={`text-sm ${task.completed ? 'opacity-30 line-through' : 'opacity-80'}`}>{task.text}</span>
                          </div>
                          <button onClick={() => deleteZenTask(task.id)} className="opacity-0 group-hover:opacity-50 hover:opacity-100 text-white/40">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>
              )}

              {/* Theme & Tool Controls (Bottom) */}
              <div className="absolute bottom-8 flex gap-2 p-2 rounded-full bg-black/40 backdrop-blur-md border border-white/5 items-center">
                {/* Sound Controls */}
                <div className="flex gap-1 pr-4 border-r border-white/10 mr-2">
                  <button onClick={() => setActiveSound(prev => prev ? null : 'rain')} className={`p-2 rounded-full transition-all ${activeSound ? 'bg-white text-black' : 'text-white/40 hover:text-white'}`}>
                    {activeSound ? <Activity className="w-4 h-4" /> : <Activity className="w-4 h-4 opacity-50" />}
                  </button>
                  {activeSound && (
                    <>
                      <button onClick={() => setActiveSound('rain')} className={`text-xs px-2 rounded-full ${activeSound === 'rain' ? 'bg-white/20' : ''}`}>Rain</button>
                      <button onClick={() => setActiveSound('forest')} className={`text-xs px-2 rounded-full ${activeSound === 'forest' ? 'bg-white/20' : ''}`}>Forest</button>
                      <button onClick={() => setActiveSound('white')} className={`text-xs px-2 rounded-full ${activeSound === 'white' ? 'bg-white/20' : ''}`}>White</button>
                    </>
                  )}
                </div>

                {/* Breathing Toggle */}
                <button onClick={() => setIsBreathing(true)} className="p-2 text-white/40 hover:text-white transition-colors" title="Breathe">
                  <Wind className="w-4 h-4" />
                </button>

                <div className="w-px bg-white/10 mx-2 h-4" />

                {Object.entries(THEMES).map(([key, theme]) => (
                  <button
                    key={key}
                    onClick={() => setZenTheme(key)}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${zenTheme === key ? 'bg-white text-black scale-110' : 'text-white/40 hover:text-white'}`}
                    title={theme.label}
                  >
                    <div className={`w-3 h-3 rounded-full ${zenTheme === key ? 'bg-current' : ''}`} style={{ backgroundColor: zenTheme === key ? undefined : (key === 'nebula' ? '#3b82f6' : key === 'forest' ? '#10b981' : '#fff') }} />
                  </button>
                ))}

                <div className="w-px bg-white/10 mx-2 h-4" />

                <button onClick={() => setZenMode(false)} className="px-4 text-xs font-medium text-white/60 hover:text-white transition-colors">Exit Zen</button>
              </div>

            </motion.div>
          )}
        </AnimatePresence>

        {/* Global Drift Alert */}
        <AnimatePresence>
          {isDrifting && !zenMode && (
            <motion.div
              initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }}
              className="fixed bottom-10 left-1/2 -translate-x-1/2 px-8 py-4 bg-red-500/10 backdrop-blur-xl border border-red-500/30 rounded-full flex items-center gap-3 cursor-pointer hover:bg-red-500/20 z-50"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            >
              <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span className="text-red-200 font-medium">Drift Detected</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 4px; }
      `}</style>
    </div>
  );
};

export default Dashboard;
