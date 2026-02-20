'use client';

import { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RefreshCw, ChevronRight, Sparkles, Wand2, RotateCcw, ArrowDown, ArrowUp, Zap, Feather, Award, Scissors } from 'lucide-react';
import { ThinkingLoader } from '@/components/ui/ThinkingLoader';
import { CopyButton } from '@/components/ui/CopyButton';
import { MarkdownRenderer } from '@/components/ui/MarkdownRenderer';
import { ExportMenu } from '@/components/ui/ExportMenu';
import { useWorkspaceStore } from '@/lib/store/workspace-store';

const transformations = [
    { id: 'shorten', name: 'Shorten', icon: Scissors, desc: 'Make it concise' },
    { id: 'expand', name: 'Expand', icon: ArrowUp, desc: 'Add more detail' },
    { id: 'simplify', name: 'Simplify', icon: ArrowDown, desc: 'Simpler language' },
    { id: 'persuasive', name: 'Persuasive', icon: Zap, desc: 'Make it sell' },
    { id: 'formal', name: 'Formal', icon: Award, desc: 'Professional tone' },
    { id: 'remove_fluff', name: 'Remove Fluff', icon: Feather, desc: 'Cut unnecessary words' },
];

export default function RewriterPage() {
    const [transformation, setTransformation] = useState('shorten');
    const [inputText, setInputText] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [isThinking, setIsThinking] = useState(false);
    const [generatedContent, setGeneratedContent] = useState('');
    const contentRef = useRef<HTMLDivElement>(null);

    const handleGenerate = useCallback(async () => {
        if (!inputText.trim()) return;
        setIsGenerating(true); setIsThinking(true); setGeneratedContent('');
        try {
            const selectedTransform = transformations.find(t => t.id === transformation);
            const prompt = `Rewrite the following content to ${selectedTransform?.desc || transformation}.\n\nOriginal:\n${inputText}\n\nProvide the rewritten version only.`;
            const response = await fetch('/api/ai/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt, workspaceId: activeWorkspace?.id }) });
            setIsThinking(false);
            const reader = response.body?.getReader(); const decoder = new TextDecoder(); let fullText = '';
            if (reader) { while (true) { const { done, value } = await reader.read(); if (done) break; fullText += decoder.decode(value, { stream: true }); setGeneratedContent(fullText); } }
        } catch (error) { console.error(error); } finally { setIsGenerating(false); setIsThinking(false); }
    }, [inputText, transformation]);

    return (
        <div className="max-w-6xl space-y-6">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-1">
                <div className="flex items-center gap-2 text-sm text-[var(--foreground-muted)]">
                    <RefreshCw className="w-4 h-4" /><span>Content Suite</span><ChevronRight className="w-3 h-3" /><span className="text-white">Content Rewriter</span>
                </div>
                <h1 className="text-2xl font-bold text-white">Content Rewriter</h1>
                <p className="text-sm text-[var(--foreground-muted)]">Transform your content with AI-powered rewriting</p>
            </motion.div>

            {/* Transformation Options */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="flex flex-wrap gap-2">
                {transformations.map((t) => (
                    <button key={t.id} onClick={() => setTransformation(t.id)} className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${transformation === t.id ? 'bg-amber-500/15 border border-amber-500/30 text-amber-400' : 'bg-white/[0.03] text-[var(--foreground-muted)] hover:bg-white/[0.06] border border-white/[0.06]'}`}>
                        <t.icon className="w-4 h-4" /> {t.name}
                    </button>
                ))}
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Input */}
                <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                    <h3 className="text-sm font-semibold text-white">Original Content</h3>
                    <textarea value={inputText} onChange={(e) => setInputText(e.target.value)} placeholder="Paste your content here to rewrite..." className="w-full h-[400px] card-glass px-5 py-4 text-sm text-white placeholder:text-[var(--foreground-subtle)] focus:outline-none resize-none" />
                    <button onClick={handleGenerate} disabled={isGenerating || !inputText.trim()} className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 text-white font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 hover:from-amber-500 hover:to-orange-500 transition-all shadow-lg shadow-amber-500/25">
                        {isGenerating ? <><RotateCcw className="w-4 h-4 animate-spin" /> Rewriting...</> : <><Wand2 className="w-4 h-4" /> Rewrite Content</>}
                    </button>
                </motion.div>

                {/* Output */}
                <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-white flex items-center gap-2"><Sparkles className="w-4 h-4 text-amber-400" /> Rewritten</h3>
                    </div>
                    <div className="card-glass p-5 min-h-[400px]">
                        <AnimatePresence mode="wait">
                            {isThinking ? <ThinkingLoader text="Rewriting your content" /> : generatedContent ? (
                                <motion.div ref={contentRef} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                                    <MarkdownRenderer content={generatedContent} />
                                </motion.div>
                            ) : (
                                <div className="flex flex-col items-center justify-center h-80 text-center">
                                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 flex items-center justify-center mb-4 animate-float"><RefreshCw className="w-7 h-7 text-amber-400" /></div>
                                    <p className="text-sm text-[var(--foreground-muted)]">Paste content and select a transformation</p>
                                </div>
                            )}
                        </AnimatePresence>
                    </div>
                    {generatedContent && (
                        <div className="flex gap-2">
                            <CopyButton text={generatedContent} />
                            <ExportMenu content={generatedContent} targetRef={contentRef} filename="rewritten-content" />
                        </div>
                    )}
                </motion.div>
            </div>
        </div>
    );
}
