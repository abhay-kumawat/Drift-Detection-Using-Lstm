import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '../components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../components/ui/dialog";
import { Brain, Activity, Zap, Target, Shield, Lock, Eye, Sparkles, LayoutDashboard } from 'lucide-react';

// Shared Ambient Background Component
const AmbientBackground = () => (
  <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
    <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-500/10 rounded-full blur-[120px] animate-pulse" />
    <div className="absolute top-[20%] right-[-10%] w-[30%] h-[30%] bg-blue-500/10 rounded-full blur-[100px] animate-pulse delay-700" />
    <div className="absolute bottom-[-10%] left-[20%] w-[50%] h-[50%] bg-indigo-500/10 rounded-full blur-[140px] animate-pulse delay-1000" />
  </div>
);

const FeatureCard = ({ icon: Icon, title, desc, delay, testId, color }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ duration: 0.5, delay }}
    className="group relative bg-white/5 backdrop-blur-xl p-8 rounded-3xl border border-white/10 hover:bg-white/10 transition-all hover:scale-105 hover:shadow-2xl hover:shadow-blue-500/10"
    data-testid={testId}
  >
    <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-3xl" />
    <div className={`w-14 h-14 rounded-2xl ${color} bg-opacity-20 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}>
      <Icon className={`w-7 h-7 ${color.replace('bg-', 'text-')}`} />
    </div>
    <h3 className="text-xl font-bold mb-3 text-white group-hover:text-blue-200 transition-colors">{title}</h3>
    <p className="text-gray-400 group-hover:text-gray-300 leading-relaxed">
      {desc}
    </p>
  </motion.div>
);

const LandingPage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white relative overflow-hidden">
      <AmbientBackground />

      {/* Header */}
      <header className="relative z-10 container mx-auto px-6 py-8">
        <div className="flex items-center justify-between">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-3"
          >
            <div className="p-2 bg-blue-500/20 rounded-xl">
              <Brain className="w-8 h-8 text-blue-400" />
            </div>
            <span className="text-2xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">DriftDetect</span>
          </motion.div>

          <motion.button
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            onClick={() => navigate('/prediction')}
            className="group relative px-6 py-2.5 rounded-full overflow-hidden bg-white/5 border border-white/10 hover:border-blue-500/50 hover:bg-blue-500/10 transition-all"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <span className="relative flex items-center gap-2 font-medium text-blue-300 group-hover:text-blue-200">
              <Sparkles className="w-4 h-4" />
              Prediction Tool
            </span>
          </motion.button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative z-10 container mx-auto px-4 py-32 text-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <h1 className="text-6xl md:text-8xl font-bold mb-8 tracking-tight">
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-purple-400 to-indigo-400 animate-gradient">
              Intelligent Focus
            </span>
            <br />
            <span className="text-white">Drift Detection</span>
          </h1>
          <p className="text-xl md:text-2xl text-gray-400 mb-12 max-w-3xl mx-auto leading-relaxed">
            AI-powered flow state monitoring that adapts your environment in real-time.
          </p>

          <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
            <motion.button
              onClick={() => navigate('/dashboard')}
              className="group relative px-8 py-4 rounded-2xl bg-blue-600 overflow-hidden shadow-lg shadow-blue-500/25 transition-all w-full sm:w-auto"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              data-testid="view-dashboard-button"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-blue-400 via-blue-500 to-blue-600 opacity-0 group-hover:opacity-100 transition-opacity" />
              <span className="relative flex items-center justify-center gap-3 text-lg font-bold text-white">
                <LayoutDashboard className="w-5 h-5" />
                View Dashboard
              </span>
            </motion.button>

            <Dialog>
              <DialogTrigger asChild>
                <motion.button
                  className="group relative px-8 py-4 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 overflow-hidden hover:bg-white/10 transition-all w-full sm:w-auto"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  data-testid="learn-more-button"
                >
                  <span className="relative flex items-center justify-center gap-3 text-lg font-medium text-gray-300 group-hover:text-white">
                    <Sparkles className="w-5 h-5 text-purple-400" />
                    How It Works
                  </span>
                </motion.button>
              </DialogTrigger>
              <DialogContent className="bg-[#0f111a] border-white/10 text-gray-100 max-w-2xl backdrop-blur-2xl">
                <DialogHeader>
                  <DialogTitle className="text-2xl font-bold flex items-center gap-3">
                    <div className="p-2 bg-blue-500/20 rounded-lg">
                      <Brain className="w-6 h-6 text-blue-400" />
                    </div>
                    About DriftDetect
                  </DialogTitle>
                  <DialogDescription className="text-gray-400 text-lg pt-2">
                    Understanding how we help you maintain focus.
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-6 mt-6">
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
                    <h4 className="text-lg font-semibold text-blue-300 flex items-center gap-2 mb-2">
                      <Shield className="w-5 h-5" /> Privacy First
                    </h4>
                    <p className="text-sm text-gray-400 leading-relaxed">
                      All processing happens locally on your device. The AI model runs directly in your browser.
                    </p>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
                      <h4 className="text-lg font-semibold text-purple-300 flex items-center gap-2 mb-2">
                        <Eye className="w-5 h-5" /> Analysis
                      </h4>
                      <p className="text-sm text-gray-400">
                        Tracks mouse velocity, scroll patterns, and tab switching frequency.
                      </p>
                    </div>
                    <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
                      <h4 className="text-lg font-semibold text-green-300 flex items-center gap-2 mb-2">
                        <Activity className="w-5 h-5" /> Nudging
                      </h4>
                      <p className="text-sm text-gray-400">
                        Subtle interface adaptations guide you back to deep work.
                      </p>
                    </div>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </motion.div>
      </section>

      {/* Features Grid */}
      <section className="relative z-10 container mx-auto px-6 py-24">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          <FeatureCard
            icon={Brain}
            title="LSTM Architecture"
            desc="Advanced neural network trained on 5,000+ real user sessions."
            color="bg-blue-500"
            delay={0.1}
            testId="feature-lstm"
          />
          <FeatureCard
            icon={Activity}
            title="Real-Time Tracking"
            desc="Monitors scrolls, clicks, and attention metrics every 5 seconds."
            color="bg-green-500"
            delay={0.2}
            testId="feature-tracking"
          />
          <FeatureCard
            icon={Zap}
            title="Dynamic Adaptation"
            desc="UI automatically adjusts to reduce cognitive load when drift is detected."
            color="bg-yellow-500"
            delay={0.3}
            testId="feature-adaptation"
          />
          <FeatureCard
            icon={Target}
            title="87% Accuracy"
            desc="Proven performance with continuous on-device learning."
            color="bg-purple-500"
            delay={0.4}
            testId="feature-accuracy"
          />
        </div>
      </section>

      {/* Technical Details */}
      <section className="relative z-10 container mx-auto px-6 py-24 border-t border-white/5">
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="grid md:grid-cols-2 gap-12 max-w-6xl mx-auto"
        >
          <div className="bg-gradient-to-br from-blue-900/20 to-transparent p-10 rounded-3xl border border-blue-500/20">
            <h3 className="text-3xl font-bold mb-8 text-blue-200">Input Features</h3>
            <ul className="space-y-4">
              {[
                { label: 'usage_seconds', desc: 'Active session duration' },
                { label: 'tabs_open', desc: 'Browser cognitive load' },
                { label: 'cpu_usage', desc: 'System resource strain' },
                { label: 'scroll_events', desc: 'Interaction intensity' }
              ].map((item, i) => (
                <li key={i} className="flex items-center gap-4 text-gray-300">
                  <div className="w-2 h-2 rounded-full bg-blue-400" />
                  <span><strong className="text-white">{item.label}</strong> - {item.desc}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-gradient-to-br from-purple-900/20 to-transparent p-10 rounded-3xl border border-purple-500/20">
            <h3 className="text-3xl font-bold mb-8 text-purple-200">Model Architecture</h3>
            <ul className="space-y-4">
              {[
                { label: 'LSTM Layer 1', desc: '64 units, tanh activation' },
                { label: 'Dropout', desc: '20% regularization' },
                { label: 'LSTM Layer 2', desc: '32 units, tanh activation' },
                { label: 'Output', desc: 'Sigmoid probability' }
              ].map((item, i) => (
                <li key={i} className="flex items-center gap-4 text-gray-300">
                  <div className="w-2 h-2 rounded-full bg-purple-400" />
                  <span><strong className="text-white">{item.label}</strong> - {item.desc}</span>
                </li>
              ))}
            </ul>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 container mx-auto px-6 py-8 text-center text-gray-500/60 text-sm">
        <p>DriftDetect v2.0 • Powered by On-Device Intelligence</p>
      </footer>
    </div>
  );
};

export default LandingPage;