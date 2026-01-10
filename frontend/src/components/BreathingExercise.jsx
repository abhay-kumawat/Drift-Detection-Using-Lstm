import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

const BreathingExercise = ({ onClose }) => {
    const [step, setStep] = useState(0); // 0: Inhale, 1: Hold (Full), 2: Exhale, 3: Hold (Empty)

    useEffect(() => {
        const interval = setInterval(() => {
            setStep(s => (s + 1) % 4);
        }, 4000);
        return () => clearInterval(interval);
    }, []);

    const getInstructions = (s) => {
        switch (s) {
            case 0: return { text: "Inhale", scale: 1.5, opacity: 0.8 };
            case 1: return { text: "Hold", scale: 1.5, opacity: 0.8 };
            case 2: return { text: "Exhale", scale: 1.0, opacity: 0.4 };
            case 3: return { text: "Hold", scale: 1.0, opacity: 0.4 };
            default: return { text: "", scale: 1 };
        }
    };

    const { text, scale, opacity } = getInstructions(step);

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 backdrop-blur-xl"
            onClick={onClose}
        >
            <div className="relative flex items-center justify-center pointer-events-none">
                {/* Glow */}
                <motion.div
                    animate={{ scale, opacity }}
                    transition={{ duration: 4, ease: "easeInOut" }}
                    className="absolute inset-0 bg-blue-500/30 blur-[100px] rounded-full w-96 h-96"
                />

                {/* Ring */}
                <motion.div
                    className="w-64 h-64 rounded-full border border-white/20 flex items-center justify-center relative z-10"
                    animate={{ scale, borderColor: step === 1 || step === 3 ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.2)' }}
                    transition={{ duration: 4, ease: "easeInOut" }}
                >
                    <motion.span
                        key={text}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="text-5xl font-extralight text-white tracking-[0.2em] uppercase"
                    >
                        {text}
                    </motion.span>
                </motion.div>
            </div>

            <p className="absolute bottom-20 text-white/30 text-xs uppercase tracking-widest">Click to end session</p>
        </motion.div>
    );
};

export default BreathingExercise;
