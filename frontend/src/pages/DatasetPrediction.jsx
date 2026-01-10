import React, { useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, FileText, CheckCircle, AlertTriangle, Play, Loader2, X, Sparkles, Brain, Activity } from 'lucide-react';
import { Button } from '../components/ui/button';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, ReferenceLine, Label } from 'recharts';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';

const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8000';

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

const DatasetPrediction = () => {
    const navigate = useNavigate();
    const [file, setFile] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [parseStats, setParseStats] = useState(null);
    const [results, setResults] = useState(null);
    const [error, setError] = useState(null);
    const fileInputRef = useRef(null);

    // Drag & Drop handlers
    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        const droppedFile = e.dataTransfer.files[0];
        if (droppedFile && droppedFile.name.endsWith('.csv')) {
            handleFileSelect(droppedFile);
        } else {
            setError("Please upload a valid .csv file");
        }
    };

    const handleFileSelect = (selectedFile) => {
        setFile(selectedFile);
        setError(null);
        setResults(null);

        const reader = new FileReader();
        reader.onload = (e) => {
            const text = e.target.result;
            const lines = text.split('\n').filter(line => line.trim() !== '');
            if (lines.length > 0) {
                const headers = lines[0].split(',');
                setParseStats({ rows: lines.length - 1, cols: headers.length });
            }
        };
        reader.readAsText(selectedFile);
    };

    const runPrediction = async () => {
        if (!file) return;

        setIsUploading(true);
        setError(null);

        const formData = new FormData();
        formData.append('file', file);

        try {
            const response = await axios.post(`${API_URL}/api/predict`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            const data = response.data;
            if (data.error) throw new Error(data.error);

            const cm = data.confusion_matrix || [[0, 0], [0, 0]];
            const tn = cm[0][0];
            const fp = cm[0][1];
            const fn = cm[1][0];
            const tp = cm[1][1];

            const adaptedResults = {
                test_metrics: {
                    accuracy: data.accuracy || 0,
                    precision: data.precision || 0,
                    recall: data.recall || 0,
                    f1: data.f1 || 0,
                    roc_auc: data.auc || 0,
                    tn: tn, fp: fp, fn: fn, tp: tp,
                    fpr: data.fpr || [0, 1],
                    tpr: data.tpr || [0, 1]
                },
                usage_log: data.usage_log || [],
                n_rows: (data.focused || 0) + (data.distracted || 0),
                columns: new Array(8).fill('feature'),
                predictions: []
            };

            setResults(adaptedResults);
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.detail || err.message || "An error occurred during prediction.");
        } finally {
            setIsUploading(false);
        }
    };

    const resetUpload = () => {
        setFile(null);
        setParseStats(null);
        setResults(null);
        setError(null);
    };

    const floatAnim = {
        animate: {
            y: [0, -20, 0],
            transition: { duration: 4, ease: "easeInOut", repeat: Infinity }
        }
    };

    const pulseGlow = {
        animate: {
            boxShadow: [
                "0px 0px 20px rgba(99, 102, 241, 0.2)",
                "0px 0px 40px rgba(99, 102, 241, 0.5)",
                "0px 0px 20px rgba(99, 102, 241, 0.2)"
            ],
            transition: { duration: 3, repeat: Infinity, ease: "easeInOut" }
        }
    };

    return (
        <div className="min-h-screen bg-black text-white p-6 md:p-12 relative overflow-hidden font-sans selection:bg-indigo-500/30">
            {/* Ambient Background */}
            <div className="fixed inset-0 z-0 pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full blur-[120px] opacity-20 bg-indigo-600 animate-pulse" style={{ animationDuration: '8s' }} />
                <div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full blur-[120px] opacity-20 bg-purple-600 animate-pulse" style={{ animationDuration: '10s', animationDelay: '1s' }} />
                <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[40vw] h-[40vw] rounded-full blur-[100px] opacity-10 bg-blue-500 transition-opacity duration-1000 ${isUploading ? 'opacity-30' : 'opacity-10'}`} />
            </div>

            <div className="max-w-7xl mx-auto space-y-8 relative z-10">
                {/* Header */}
                <GlassCard className="p-6 flex flex-col md:flex-row justify-between items-center">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-indigo-500/20 rounded-2xl border border-indigo-500/20">
                            <Brain className="w-8 h-8 text-indigo-400" />
                        </div>
                        <div>
                            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
                                Prediction Tool
                            </h1>
                            <p className="text-gray-400 text-sm mt-1 flex items-center gap-2">
                                <Sparkles className="w-3 h-3 text-yellow-500" />
                                AI-Powered Drift Analysis
                            </p>
                        </div>
                    </div>
                    <div className="mt-4 md:mt-0">
                        {/* Exit button moved to footer */}
                    </div>
                </GlassCard>

                {/* Upload Section */}
                <div className="relative">
                    <AnimatePresence mode="wait">
                        {!file ? (
                            <motion.div
                                key="idle"
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                transition={{ duration: 0.5 }}
                                className={`w-full h-96 flex flex-col justify-center items-center rounded-3xl border-2 border-dashed transition-all cursor-pointer overflow-hidden backdrop-blur-sm ${isDragging ? 'border-indigo-500 bg-indigo-500/10' : 'border-white/20 bg-white/5 hover:bg-white/10 hover:border-white/30'}`}
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                                onDrop={handleDrop}
                                onClick={() => fileInputRef.current?.click()}
                            >
                                <motion.div variants={floatAnim} animate="animate" className="relative z-10 flex flex-col items-center">
                                    <motion.div
                                        variants={pulseGlow}
                                        animate="animate"
                                        className="w-24 h-24 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center mb-6 shadow-2xl ring-4 ring-white/10"
                                    >
                                        <Upload className="w-10 h-10 text-white" />
                                    </motion.div>
                                    <h3 className="text-2xl font-semibold text-white">Upload Dataset</h3>
                                    <p className="text-gray-400 mt-2">Drag & drop your CSV file here</p>
                                </motion.div>
                            </motion.div>
                        ) : (
                            <GlassCard className="p-8">
                                <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                                    <div className="flex items-center gap-4">
                                        <div className="w-16 h-16 rounded-2xl bg-indigo-500/20 flex items-center justify-center text-indigo-400 border border-indigo-500/20">
                                            <FileText className="w-8 h-8" />
                                        </div>
                                        <div>
                                            <h3 className="text-xl font-bold text-white mb-1">{file.name}</h3>
                                            <div className="flex items-center gap-4 text-xs font-mono text-gray-400 uppercase tracking-widest">
                                                <span>{(file.size / 1024).toFixed(2)} KB</span>
                                                {parseStats && (
                                                    <>
                                                        <span>•</span>
                                                        <span>{parseStats.rows} Rows</span>
                                                        <span>•</span>
                                                        <span>{parseStats.cols} Cols</span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <Button variant="ghost" onClick={resetUpload} className="text-gray-400 hover:text-white hover:bg-white/5">
                                            Change File
                                        </Button>
                                        <Button
                                            onClick={runPrediction}
                                            disabled={isUploading}
                                            className="bg-white text-black hover:bg-gray-200 px-8 py-6 text-lg rounded-xl shadow-lg transition-all hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100 font-bold"
                                        >
                                            {isUploading ? (
                                                <div className="flex items-center">
                                                    <Loader2 className="w-5 h-5 mr-3 animate-spin" />
                                                    Processing
                                                </div>
                                            ) : (
                                                <div className="flex items-center">
                                                    <Play className="w-5 h-5 mr-3 fill-current" />
                                                    Run Model
                                                </div>
                                            )}
                                        </Button>
                                    </div>
                                </div>

                                {isUploading && (
                                    <div className="mt-8">
                                        <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden">
                                            <motion.div
                                                className="h-full bg-indigo-500"
                                                initial={{ width: "0%" }}
                                                animate={{ width: "100%" }}
                                                transition={{ duration: 2, ease: "easeInOut" }}
                                            />
                                        </div>
                                        <div className="flex justify-between mt-3 text-xs text-indigo-300 font-mono uppercase tracking-widest">
                                            <span className="animate-pulse">Analyzing patterns...</span>
                                            <span>Processing</span>
                                        </div>
                                    </div>
                                )}

                                {error && (
                                    <div className="mt-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 text-red-200">
                                        <AlertTriangle className="w-5 h-5 shrink-0" />
                                        {error}
                                    </div>
                                )}
                            </GlassCard>
                        )}
                    </AnimatePresence>
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
                        accept=".csv"
                        className="hidden"
                    />
                </div>

                {/* Prediction Output Section */}
                {results && (
                    <motion.div
                        initial={{ opacity: 0, y: 40 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        className="space-y-6"
                    >
                        {/* Metrics Cards */}
                        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                            <MetricCard label="Accuracy" value={results.test_metrics.accuracy} color="text-blue-400" delay={0.1} />
                            <MetricCard label="Precision" value={results.test_metrics.precision} color="text-purple-400" delay={0.2} />
                            <MetricCard label="Recall" value={results.test_metrics.recall} color="text-pink-400" delay={0.3} />
                            <MetricCard label="F1 Score" value={results.test_metrics.f1} color="text-indigo-400" delay={0.4} />
                            <MetricCard label="ROC AUC" value={results.test_metrics.roc_auc} color="text-emerald-400" delay={0.5} />
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* Confusion Matrix */}
                            <GlassCard className="p-8" delay={0.6}>
                                <h3 className="text-lg font-bold mb-8 flex items-center gap-2 text-white/80">
                                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full box-content border-2 border-emerald-500/20" />
                                    Confusion Matrix
                                </h3>
                                <div className="flex flex-col items-center justify-center h-64">
                                    <div className="grid grid-cols-2 gap-3 text-center">
                                        <div className="bg-white/5 p-6 rounded-2xl border border-white/5 backdrop-blur-sm">
                                            <div className="text-emerald-400/50 text-xs uppercase tracking-widest font-bold mb-2">True Neg</div>
                                            <div className="text-3xl font-bold text-white">{results.test_metrics.tn}</div>
                                        </div>
                                        <div className="bg-red-500/10 p-6 rounded-2xl border border-red-500/20 backdrop-blur-sm">
                                            <div className="text-red-400/50 text-xs uppercase tracking-widest font-bold mb-2">False Pos</div>
                                            <div className="text-3xl font-bold text-red-400">{results.test_metrics.fp}</div>
                                        </div>
                                        <div className="bg-yellow-500/10 p-6 rounded-2xl border border-yellow-500/20 backdrop-blur-sm">
                                            <div className="text-yellow-400/50 text-xs uppercase tracking-widest font-bold mb-2">False Neg</div>
                                            <div className="text-3xl font-bold text-yellow-400">{results.test_metrics.fn}</div>
                                        </div>
                                        <div className="bg-emerald-500/10 p-6 rounded-2xl border border-emerald-500/20 backdrop-blur-sm">
                                            <div className="text-emerald-400/50 text-xs uppercase tracking-widest font-bold mb-2">True Pos</div>
                                            <div className="text-3xl font-bold text-emerald-400">{results.test_metrics.tp}</div>
                                        </div>
                                    </div>
                                </div>
                            </GlassCard>

                            {/* ROC Curve */}
                            <GlassCard className="p-8" delay={0.7}>
                                <h3 className="text-lg font-bold mb-8 flex items-center gap-2 text-white/80">
                                    <div className="w-1.5 h-1.5 bg-purple-500 rounded-full box-content border-2 border-purple-500/20" />
                                    ROC Analysis (AUC: {results.test_metrics.roc_auc.toFixed(3)})
                                </h3>
                                <div className="h-64 w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <AreaChart data={results.test_metrics.fpr.map((f, i) => ({ fpr: f, tpr: results.test_metrics.tpr[i] }))} margin={{ top: 10, right: 30, left: 0, bottom: 20 }}>
                                            <defs>
                                                <linearGradient id="colorRoc" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.8} />
                                                    <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                            <XAxis
                                                dataKey="fpr"
                                                type="number"
                                                domain={[0, 1]}
                                                stroke="rgba(255,255,255,0.1)"
                                                tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }}
                                            >
                                                <Label value="False Positive Rate (1 - Specificity)" offset={-15} position="insideBottom" fill="rgba(255,255,255,0.3)" fontSize={10} />
                                            </XAxis>
                                            <YAxis
                                                dataKey="tpr"
                                                type="number"
                                                domain={[0, 1]}
                                                stroke="rgba(255,255,255,0.1)"
                                                tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }}
                                            >
                                                <Label value="True Positive Rate (Sensitivity)" angle={-90} position="insideLeft" fill="rgba(255,255,255,0.3)" fontSize={10} style={{ textAnchor: 'middle' }} />
                                            </YAxis>
                                            <RechartsTooltip
                                                contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', borderColor: 'rgba(255,255,255,0.1)', color: '#fff', borderRadius: '12px', backdropFilter: 'blur(10px)' }}
                                                itemStyle={{ color: '#A78BFA' }}
                                                formatter={(val) => val.toFixed(3)}
                                                labelFormatter={() => ''}
                                            />
                                            <ReferenceLine segment={[{ x: 0, y: 0 }, { x: 1, y: 1 }]} stroke="rgba(255,255,255,0.2)" strokeDasharray="3 3" />
                                            <Area
                                                type="monotone"
                                                dataKey="tpr"
                                                stroke="#8B5CF6"
                                                strokeWidth={3}
                                                fillOpacity={1}
                                                fill="url(#colorRoc)"
                                                activeDot={{ r: 6, fill: "#fff", stroke: "#8B5CF6", strokeWidth: 2 }}
                                            />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </div>
                            </GlassCard>
                        </div>

                        {/* Usage Log Table */}
                        {results.usage_log && results.usage_log.length > 0 && (
                            <GlassCard className="p-8" delay={0.8}>
                                <h3 className="text-lg font-bold mb-6 flex items-center gap-2 text-white/80">
                                    <div className="w-1.5 h-1.5 bg-blue-500 rounded-full box-content border-2 border-blue-500/20" />
                                    Activity Log
                                </h3>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="border-b border-white/10 text-white/40 text-xs uppercase tracking-wider">
                                                <th className="p-4 font-medium">Timestamp</th>
                                                <th className="p-4 font-medium">Target</th>
                                                <th className="p-4 font-medium text-right">Duration</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-white/5 text-sm text-gray-300">
                                            {results.usage_log.map((log, i) => (
                                                <tr key={i} className="hover:bg-white/5 transition-colors">
                                                    <td className="p-4 font-mono text-white/60">{log.timestamp}</td>
                                                    <td className="p-4 font-medium text-white">{log.website}</td>
                                                    <td className="p-4 text-right font-mono text-indigo-300">{log.duration.toFixed(1)}s</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </GlassCard>
                        )}

                        {/* Prediction Summary */}
                        <GlassCard className="p-8" delay={0.9}>
                            <h3 className="text-lg font-bold mb-6 text-white/80">Analysis Summary</h3>
                            <div className="flex flex-col sm:flex-row gap-8">
                                <div className="flex-1 space-y-4">
                                    <div className="bg-white/5 p-4 rounded-xl flex items-center justify-between border border-white/5">
                                        <span className="text-gray-400 text-sm">Total Records</span>
                                        <span className="text-xl font-mono font-bold text-white">{results.n_rows}</span>
                                    </div>
                                    <div className="bg-white/5 p-4 rounded-xl flex items-center justify-between border border-white/5">
                                        <span className="text-gray-400 text-sm">Features</span>
                                        <span className="text-xl font-mono font-bold text-indigo-300">{results.columns.length}</span>
                                    </div>
                                </div>

                                {/* Distribution Bar */}
                                <div className="flex-1 flex flex-col justify-center">
                                    <div className="flex justify-between mb-3 text-xs font-bold uppercase tracking-widest">
                                        <span className="text-red-400 flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-red-500" />Distracted</span>
                                        <span className="text-emerald-400 flex items-center gap-2">Focused <div className="w-2 h-2 rounded-full bg-emerald-500" /></span>
                                    </div>
                                    <div className="h-3 w-full bg-white/10 rounded-full overflow-hidden flex">
                                        <div
                                            className="h-full bg-red-400 shadow-[0_0_15px_rgba(248,113,113,0.5)]"
                                            style={{ width: `${(results.test_metrics.tp + results.test_metrics.fn) / (results.test_metrics.tp + results.test_metrics.tn + results.test_metrics.fp + results.test_metrics.fn) * 100}%` }}
                                        />
                                        <div
                                            className="h-full bg-emerald-400 shadow-[0_0_15px_rgba(52,211,153,0.5)]"
                                            style={{ flex: 1 }}
                                        />
                                    </div>
                                    <div className="flex justify-between mt-3 text-xs text-white/30 font-mono">
                                        <span>{(results.test_metrics.tp + results.test_metrics.fn)} High Drift</span>
                                        <span>{(results.test_metrics.tn + results.test_metrics.fp)} Low Drift</span>
                                    </div>
                                </div>
                            </div>
                        </GlassCard>

                    </motion.div>
                )}

                {/* Footer Exit Button */}
                <div className="flex justify-center pb-8 pt-4">
                    <motion.button
                        onClick={() => navigate('/')}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="group relative px-8 py-3 rounded-full bg-black/40 backdrop-blur-xl border border-white/10 overflow-hidden transition-all hover:border-white/30 hover:shadow-[0_0_20px_rgba(255,255,255,0.1)]"
                    >
                        <div className="absolute inset-0 bg-gradient-to-r from-red-500/10 via-purple-500/10 to-blue-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                        <div className="relative flex items-center gap-3">
                            <span className="font-medium text-white/70 group-hover:text-white transition-colors tracking-wide">EXIT TOOL</span>
                        </div>
                    </motion.button>
                </div>
            </div>
        </div>
    );
};

const MetricCard = ({ label, value, color, delay }) => (
    <GlassCard delay={delay} className="p-6 relative overflow-hidden group">
        <div className={`absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity ${color}`}>
            <Activity className="w-8 h-8" />
        </div>
        <div className="text-white/40 text-xs font-bold uppercase tracking-widest mb-2">{label}</div>
        <div className={`text-4xl font-bold ${color} drop-shadow-sm`}>
            {(value * 100).toFixed(1)}<span className="text-lg opacity-50">%</span>
        </div>
    </GlassCard>
);

export default DatasetPrediction;
