import React, { useState, useCallback, useRef } from 'react';
import { Upload, FileText, CheckCircle, AlertTriangle, Play, Loader2, X } from 'lucide-react';
import { Button } from '../components/ui/button';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';

const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8000';

const DatasetPrediction = () => {
    const [file, setFile] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [parseStats, setParseStats] = useState(null); // { rows: 0, cols: 0 }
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

        // Quick parse for row/col count (client-side expectation)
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
            // Using /api/predict as requested
            const response = await axios.post(`${API_URL}/api/predict`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            const data = response.data;

            // Adapter to match the frontend's expected structure
            // Backend returns: { accuracy, precision, recall, f1, auc, focused, distracted, confusion_matrix, attention_weights }
            if (data.error) {
                throw new Error(data.error);
            }

            const cm = data.confusion_matrix || [[0, 0], [0, 0]];
            // Assuming [[TN, FP], [FN, TP]] logic standard or as per backend mock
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
                    tn: tn,
                    fp: fp,
                    fn: fn,
                    tp: tp,
                    // Use ROC curve data from backend
                    fpr: data.fpr || [0, 1],
                    tpr: data.tpr || [0, 1]
                },
                usage_log: data.usage_log || [], // Pass usage log
                n_rows: (data.focused || 0) + (data.distracted || 0),
                columns: new Array(8).fill('feature'), // Mock column count
                predictions: [] // Not used in current UI but good to have if needed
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

    // Anti-Gravity Idle Animation (CSS/Framer variants)
    const floatAnim = {
        animate: {
            y: [0, -20, 0],
            transition: {
                duration: 4,
                ease: "easeInOut",
                repeat: Infinity,
            }
        }
    };

    const pulseGlow = {
        animate: {
            boxShadow: [
                "0px 0px 20px rgba(99, 102, 241, 0.2)",
                "0px 0px 40px rgba(99, 102, 241, 0.5)",
                "0px 0px 20px rgba(99, 102, 241, 0.2)"
            ],
            transition: {
                duration: 3,
                repeat: Infinity,
                ease: "easeInOut"
            }
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-b from-gray-900 via-gray-800 to-gray-900 text-white p-6 md:p-12">
            <div className="max-w-7xl mx-auto space-y-8">

                {/* Header */}
                <div className="flex flex-col md:flex-row justify-between items-center bg-gray-800/50 backdrop-blur-md p-6 rounded-2xl border border-gray-700 shadow-xl">
                    <div>
                        <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-indigo-500">
                            Dataset Upload & Prediction
                        </h1>
                        <p className="text-gray-400 mt-2">Upload your dataset to run inference and view performance metrics.</p>
                    </div>
                    <div className="mt-4 md:mt-0">
                        {/* Optional: Add navigation or status here */}
                    </div>
                </div>

                {/* Upload Section / Anti-Gravity Idle */}
                <div className="relative">
                    <AnimatePresence mode="wait">
                        {!file ? (
                            <motion.div
                                key="idle"
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                transition={{ duration: 0.5 }}
                                className="w-full h-96 flex flex-col justify-center items-center rounded-3xl border-2 border-dashed border-gray-600 bg-gray-800/30 hover:border-indigo-500 hover:bg-gray-800/50 transition-all cursor-pointer overflow-hidden"
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                                onDrop={handleDrop}
                                onClick={() => fileInputRef.current?.click()}
                            >
                                {/* Floating Element */}
                                <motion.div
                                    variants={floatAnim}
                                    animate="animate"
                                    className="relative z-10 flex flex-col items-center"
                                >
                                    <motion.div
                                        variants={pulseGlow}
                                        animate="animate"
                                        className="w-24 h-24 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center mb-6 shadow-2xl"
                                    >
                                        <Upload className="w-10 h-10 text-white" />
                                    </motion.div>
                                    <h3 className="text-2xl font-semibold text-gray-200">Upload a dataset to begin prediction</h3>
                                    <p className="text-gray-400 mt-2">Drag & drop CSV file or click to browse</p>
                                </motion.div>

                                {/* Background Particles/Glow (Decorative) */}
                                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-indigo-500/5 to-transparent pointer-events-none" />
                            </motion.div>
                        ) : (
                            <motion.div
                                key="uploaded"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="w-full bg-gray-800 rounded-2xl p-8 border border-gray-700 shadow-2xl"
                            >
                                <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                                    <div className="flex items-center gap-4">
                                        <div className="w-16 h-16 rounded-xl bg-indigo-500/20 flex items-center justify-center text-indigo-400">
                                            <FileText className="w-8 h-8" />
                                        </div>
                                        <div>
                                            <h3 className="text-xl font-bold text-white mb-1">{file.name}</h3>
                                            <div className="flex items-center gap-4 text-sm text-gray-400">
                                                <span>{(file.size / 1024).toFixed(2)} KB</span>
                                                {parseStats && (
                                                    <>
                                                        <span>•</span>
                                                        <span>{parseStats.rows} Rows</span>
                                                        <span>•</span>
                                                        <span>{parseStats.cols} Columns</span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <Button variant="ghost" onClick={resetUpload} className="text-gray-400 hover:text-white">
                                            Replace File
                                        </Button>
                                        <Button
                                            onClick={runPrediction}
                                            disabled={isUploading}
                                            className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white px-8 py-6 text-lg rounded-xl shadow-lg shadow-indigo-500/20 transition-all hover:scale-105"
                                        >
                                            {isUploading ? (
                                                <>
                                                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                                                    Processing...
                                                </>
                                            ) : (
                                                <>
                                                    <Play className="w-5 h-5 mr-2 fill-current" />
                                                    Run Prediction
                                                </>
                                            )}
                                        </Button>
                                    </div>
                                </div>

                                {isUploading && (
                                    <div className="mt-8">
                                        <div className="h-2 w-full bg-gray-700 rounded-full overflow-hidden">
                                            <motion.div
                                                className="h-full bg-indigo-500"
                                                initial={{ width: "0%" }}
                                                animate={{ width: "100%" }}
                                                transition={{ duration: 2, ease: "easeInOut" }}
                                            />
                                        </div>
                                        <p className="text-center text-gray-400 text-sm mt-2">Analyzing dataset patterns...</p>
                                    </div>
                                )}

                                {error && (
                                    <div className="mt-6 p-4 bg-red-500/10 border border-red-500/50 rounded-xl flex items-center gap-3 text-red-200">
                                        <AlertTriangle className="w-5 h-5 shrink-0" />
                                        {error}
                                    </div>
                                )}
                            </motion.div>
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
                            <MetricCard label="Accuracy" value={results.test_metrics.accuracy} color="text-blue-400" />
                            <MetricCard label="Precision" value={results.test_metrics.precision} color="text-purple-400" />
                            <MetricCard label="Recall" value={results.test_metrics.recall} color="text-pink-400" />
                            <MetricCard label="F1 Score" value={results.test_metrics.f1} color="text-indigo-400" />
                            <MetricCard label="ROC AUC" value={results.test_metrics.roc_auc} color="text-green-400" />
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* Confusion Matrix */}
                            <div className="bg-gray-800/50 backdrop-blur border border-gray-700 rounded-2xl p-6">
                                <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                                    <div className="w-1 h-6 bg-emerald-500 rounded-full" />
                                    Confusion Matrix
                                </h3>
                                <div className="flex flex-col items-center justify-center h-64">
                                    <div className="grid grid-cols-2 gap-2 text-center">
                                        <div className="bg-gray-900/50 p-4 rounded-tl-xl border border-gray-700">
                                            <div className="text-gray-400 text-xs uppercase tracking-wider mb-1">True Neg</div>
                                            <div className="text-2xl font-bold text-white">{results.test_metrics.tn}</div>
                                        </div>
                                        <div className="bg-red-500/10 p-4 rounded-tr-xl border border-red-500/30">
                                            <div className="text-red-300 text-xs uppercase tracking-wider mb-1">False Pos</div>
                                            <div className="text-2xl font-bold text-red-400">{results.test_metrics.fp}</div>
                                        </div>
                                        <div className="bg-yellow-500/10 p-4 rounded-bl-xl border border-yellow-500/30">
                                            <div className="text-yellow-300 text-xs uppercase tracking-wider mb-1">False Neg</div>
                                            <div className="text-2xl font-bold text-yellow-400">{results.test_metrics.fn}</div>
                                        </div>
                                        <div className="bg-emerald-500/10 p-4 rounded-br-xl border border-emerald-500/30">
                                            <div className="text-emerald-300 text-xs uppercase tracking-wider mb-1">True Pos</div>
                                            <div className="text-2xl font-bold text-emerald-400">{results.test_metrics.tp}</div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* ROC Curve */}
                            <div className="bg-gray-800/50 backdrop-blur border border-gray-700 rounded-2xl p-6">
                                <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                                    <div className="w-1 h-6 bg-purple-500 rounded-full" />
                                    ROC Curve (AUC: {results.test_metrics.roc_auc.toFixed(3)})
                                </h3>
                                <div className="h-64 w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <LineChart data={
                                            results.test_metrics.fpr.map((f, i) => ({ fpr: f, tpr: results.test_metrics.tpr[i] }))
                                        }>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                                            <XAxis
                                                dataKey="fpr"
                                                type="number"
                                                label={{ value: 'False Positive Rate', position: 'insideBottom', offset: -5, fill: '#9CA3AF' }}
                                                domain={[0, 1]}
                                            />
                                            <YAxis
                                                dataKey="tpr"
                                                type="number"
                                                label={{ value: 'True Positive Rate', angle: -90, position: 'insideLeft', fill: '#9CA3AF' }}
                                                domain={[0, 1]}
                                            />
                                            <RechartsTooltip
                                                contentStyle={{ backgroundColor: '#1F2937', borderColor: '#374151', color: '#fff' }}
                                                itemStyle={{ color: '#A78BFA' }}
                                                formatter={(val) => val.toFixed(3)}
                                                labelFormatter={() => ''}
                                            />
                                            <ReferenceLine segment={[{ x: 0, y: 0 }, { x: 1, y: 1 }]} stroke="#4B5563" strokeDasharray="3 3" />
                                            <Line type="monotone" dataKey="tpr" stroke="#8B5CF6" strokeWidth={3} dot={false} activeDot={{ r: 6 }} />
                                        </LineChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </div>

                        {/* Usage Log Table */}
                        {results.usage_log && results.usage_log.length > 0 && (
                            <div className="bg-gray-800/50 backdrop-blur border border-gray-700 rounded-2xl p-6 overflow-hidden">
                                <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                                    <div className="w-1 h-6 bg-blue-500 rounded-full" />
                                    Website Usage Log
                                </h3>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="border-b border-gray-700 text-gray-400 text-sm uppercase tracking-wider">
                                                <th className="p-3 font-medium">Timestamp</th>
                                                <th className="p-3 font-medium">Website</th>
                                                <th className="p-3 font-medium text-right">Duration (s)</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-700/50 text-sm text-gray-300">
                                            {results.usage_log.map((log, i) => (
                                                <tr key={i} className="hover:bg-gray-700/30 transition-colors">
                                                    <td className="p-3">{log.timestamp}</td>
                                                    <td className="p-3 font-medium text-white">{log.website}</td>
                                                    <td className="p-3 text-right font-mono text-blue-300">{log.duration.toFixed(1)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* Prediction Summary */}
                        <div className="bg-gray-800 rounded-2xl p-6 border border-gray-700 shadow-xl">
                            <h3 className="text-xl font-bold mb-4">Prediction Summary</h3>
                            <div className="flex flex-col sm:flex-row gap-8">
                                <div className="flex-1 space-y-4">
                                    <div className="bg-gray-900/50 p-4 rounded-xl flex items-center justify-between border border-gray-700">
                                        <span className="text-gray-300">Total Records</span>
                                        <span className="text-xl font-mono font-bold">{results.n_rows}</span>
                                    </div>
                                    <div className="bg-gray-900/50 p-4 rounded-xl flex items-center justify-between border border-gray-700">
                                        <span className="text-gray-300">Features Extracted</span>
                                        <span className="text-xl font-mono font-bold text-blue-400">{results.columns.length}</span>
                                    </div>
                                </div>

                                {/* Distribution Bar */}
                                <div className="flex-1 flex flex-col justify-center">
                                    <div className="flex justify-between mb-2 text-sm font-medium">
                                        <span className="text-red-400 flex items-center gap-1"><AlertTriangle size={14} /> Distracted</span>
                                        <span className="text-emerald-400 flex items-center gap-1"><CheckCircle size={14} /> Focused</span>
                                    </div>
                                    <div className="h-4 w-full bg-gray-700 rounded-full overflow-hidden flex">
                                        {/* Assuming class 1 is Distracted (Drift) and 0 is Focused based on logical naming convention in typical drift detection */}
                                        {/* Wait, usually label 1 = Drift/Distracted. Let's check server.py: label = 1 if is_drifting=True. So 1 is Distracted. */}
                                        <div
                                            className="h-full bg-red-500"
                                            style={{ width: `${(results.test_metrics.tp + results.test_metrics.fn) / (results.test_metrics.tp + results.test_metrics.tn + results.test_metrics.fp + results.test_metrics.fn) * 100}%` }}
                                        />
                                        <div
                                            className="h-full bg-emerald-500"
                                            style={{ flex: 1 }}
                                        />
                                    </div>
                                    <div className="flex justify-between mt-2 text-xs text-gray-400">
                                        <span>{(results.test_metrics.tp + results.test_metrics.fn)} Records</span>
                                        <span>{(results.test_metrics.tn + results.test_metrics.fp)} Records</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                    </motion.div>
                )}
            </div>
        </div>
    );
};

const MetricCard = ({ label, value, color }) => (
    <motion.div
        whileHover={{ y: -5 }}
        className="bg-gray-800/80 backdrop-blur p-5 rounded-2xl border border-gray-700 shadow-lg"
    >
        <div className="text-gray-400 text-sm font-medium mb-1">{label}</div>
        <div className={`text-3xl font-bold ${color}`}>
            {(value * 100).toFixed(1)}%
        </div>
    </motion.div>
);

export default DatasetPrediction;
