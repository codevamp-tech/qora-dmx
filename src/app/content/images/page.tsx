'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Image, ChevronRight, Wand2, RotateCcw, Download, RefreshCw, Expand } from 'lucide-react';

export default function ImageGenPage() {
    const [prompt, setPrompt] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [images, setImages] = useState<string[]>([]);

    const handleGenerate = () => {
        if (!prompt.trim()) return;
        setIsGenerating(true);
        // Simulate image generation with placeholder
        setTimeout(() => {
            setImages(prev => [
                ...prev,
                `https://placehold.co/512x512/1a1a24/a78bfa?text=${encodeURIComponent(prompt.slice(0, 20))}`,
            ]);
            setIsGenerating(false);
        }, 2000);
    };

    return (
        <div className="max-w-6xl space-y-6">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-1">
                <div className="flex items-center gap-2 text-sm text-[var(--foreground-muted)]">
                    <Image className="w-4 h-4" /><span>AI Tools</span><ChevronRight className="w-3 h-3" /><span className="text-white">Image Generator</span>
                </div>
                <h1 className="text-2xl font-bold text-white">AI Image Generator</h1>
                <p className="text-sm text-[var(--foreground-muted)]">Generate marketing visuals with AI prompts</p>
            </motion.div>

            {/* Prompt Input */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="card-glass p-5">
                <div className="flex gap-3">
                    <textarea
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        placeholder="Describe the image you want to generate... e.g., 'Professional tech education banner with futuristic elements, dark theme, purple gradients'"
                        className="flex-1 h-20 bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3 text-sm text-white placeholder:text-[var(--foreground-subtle)] focus:outline-none focus:border-purple-500/50 resize-none"
                    />
                    <button
                        onClick={handleGenerate}
                        disabled={isGenerating || !prompt.trim()}
                        className="px-6 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 hover:from-cyan-500 hover:to-blue-500 transition-all shadow-lg shadow-cyan-500/25"
                    >
                        {isGenerating ? <><RotateCcw className="w-4 h-4 animate-spin" /> Generating</> : <><Wand2 className="w-4 h-4" /> Generate</>}
                    </button>
                </div>
            </motion.div>

            {/* Gallery */}
            {images.length > 0 ? (
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                    <h3 className="text-sm font-semibold text-white mb-4">Generated Images</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {images.map((img, i) => (
                            <motion.div
                                key={i}
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="card-glass overflow-hidden group"
                            >
                                <div className="relative aspect-square">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={img} alt={`Generated ${i + 1}`} className="w-full h-full object-cover" />
                                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                                        <button className="w-10 h-10 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors">
                                            <Download className="w-5 h-5" />
                                        </button>
                                        <button className="w-10 h-10 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors">
                                            <RefreshCw className="w-5 h-5" />
                                        </button>
                                        <button className="w-10 h-10 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors">
                                            <Expand className="w-5 h-5" />
                                        </button>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </motion.div>
            ) : (
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="flex flex-col items-center justify-center py-20 text-center">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 flex items-center justify-center mb-5 animate-float">
                        <Image className="w-8 h-8 text-cyan-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-white mb-2">Generate Marketing Visuals</h3>
                    <p className="text-sm text-[var(--foreground-muted)] max-w-md">Describe your vision and AI will create stunning visuals for your ads and social posts</p>
                </motion.div>
            )}
        </div>
    );
}
