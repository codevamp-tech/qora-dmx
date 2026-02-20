'use client';

import { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Megaphone, Sparkles, Target, Globe2, Linkedin, Youtube,
    ChevronRight, Download, RotateCcw, Wand2,
} from 'lucide-react';
import { ThinkingLoader, SkeletonCard } from '@/components/ui/ThinkingLoader';
import { CopyButton } from '@/components/ui/CopyButton';
import { MarkdownRenderer } from '@/components/ui/MarkdownRenderer';
import { ExportMenu } from '@/components/ui/ExportMenu';
import { useWorkspaceStore } from '@/lib/store/workspace-store';
import { buildSystemPrompt, modulePrompts } from '@/lib/brain/brain';
import { FunnelStage, CreativityLevel } from '@/types';

const platforms = [
    { id: 'meta', name: 'Meta Ads', icon: Target, color: 'from-blue-500 to-blue-600' },
    { id: 'google', name: 'Google Ads', icon: Globe2, color: 'from-green-500 to-emerald-600' },
    { id: 'linkedin', name: 'LinkedIn Ads', icon: Linkedin, color: 'from-sky-500 to-blue-700' },
    { id: 'youtube', name: 'YouTube Ads', icon: Youtube, color: 'from-red-500 to-red-700' },
];

const funnelStages: { id: FunnelStage; label: string }[] = [
    { id: 'awareness', label: 'Awareness' },
    { id: 'consideration', label: 'Consideration' },
    { id: 'decision', label: 'Decision' },
    { id: 'retention', label: 'Retention' },
];

export default function AdsPage() {
    const { activeWorkspace } = useWorkspaceStore();
    const [selectedPlatform, setSelectedPlatform] = useState('meta');
    const [objective, setObjective] = useState('');
    const [funnelStage, setFunnelStage] = useState<FunnelStage>('awareness');
    const [creativity, setCreativity] = useState<CreativityLevel>('medium');
    const [isGenerating, setIsGenerating] = useState(false);
    const [isThinking, setIsThinking] = useState(false);
    const [generatedContent, setGeneratedContent] = useState('');
    const contentRef = useRef<HTMLDivElement>(null);

    const handleGenerate = useCallback(async () => {
        if (!objective.trim()) return;

        setIsGenerating(true);
        setIsThinking(true);
        setGeneratedContent('');

        try {
            const context = {
                brandName: activeWorkspace?.businessName || 'Brand',
                brandVoice: activeWorkspace?.brand.voice || '',
                targetAudience: activeWorkspace?.targetAudience || '',
                objective,
                funnelStage,
                creativityLevel: creativity,
                channel: selectedPlatform,
            };

            const systemPrompt = activeWorkspace ? buildSystemPrompt({
                brandName: activeWorkspace.businessName,
                vertical: activeWorkspace.vertical,
                brandVoice: activeWorkspace.brand.voice,
                targetAudience: activeWorkspace.targetAudience,
                toneRules: activeWorkspace.brand.toneRules,
                restrictedClaims: activeWorkspace.brand.restrictedClaims,
                complianceNotes: activeWorkspace.brand.complianceNotes,
            }) : '';

            const prompt = modulePrompts.AD_CREATIVE_EXECUTOR(context);

            const response = await fetch('/api/ai/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt, systemPrompt, workspaceId: activeWorkspace?.id }),
            });

            setIsThinking(false);

            const reader = response.body?.getReader();
            const decoder = new TextDecoder();
            let fullText = '';

            if (reader) {
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    fullText += decoder.decode(value, { stream: true });
                    setGeneratedContent(fullText);
                }
            }
        } catch (error) {
            console.error('Generation error:', error);
        } finally {
            setIsGenerating(false);
            setIsThinking(false);
        }
    }, [objective, selectedPlatform, funnelStage, creativity, activeWorkspace]);

    return (
        <div className="max-w-6xl space-y-6">
            {/* Header */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-1">
                <div className="flex items-center gap-2 text-sm text-[var(--foreground-muted)]">
                    <Megaphone className="w-4 h-4" />
                    <span>Content Suite</span>
                    <ChevronRight className="w-3 h-3" />
                    <span className="text-white">Ad Creator</span>
                </div>
                <h1 className="text-2xl font-bold text-white">Ad Creative Executor</h1>
                <p className="text-sm text-[var(--foreground-muted)]">Generate high-converting ad variants for any platform</p>
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6">
                {/* Left: Config Panel */}
                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="space-y-5"
                >
                    {/* Platform Selection */}
                    <div className="card-glass p-5 space-y-4">
                        <h3 className="text-sm font-semibold text-white">Platform</h3>
                        <div className="grid grid-cols-2 gap-2">
                            {platforms.map((p) => (
                                <button
                                    key={p.id}
                                    onClick={() => setSelectedPlatform(p.id)}
                                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${selectedPlatform === p.id
                                        ? `bg-gradient-to-r ${p.color} text-white shadow-lg`
                                        : 'bg-white/[0.03] text-[var(--foreground-muted)] hover:bg-white/[0.06] border border-white/[0.06]'
                                        }`}
                                >
                                    <p.icon className="w-4 h-4" />
                                    {p.name}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Objective */}
                    <div className="card-glass p-5 space-y-4">
                        <h3 className="text-sm font-semibold text-white">Campaign Objective</h3>
                        <textarea
                            value={objective}
                            onChange={(e) => setObjective(e.target.value)}
                            placeholder="e.g., Drive enrollment for our Full-Stack Development bootcamp targeting working professionals..."
                            className="w-full h-28 bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3 text-sm text-white placeholder:text-[var(--foreground-subtle)] focus:outline-none focus:border-purple-500/50 resize-none"
                        />
                    </div>

                    {/* Funnel Stage */}
                    <div className="card-glass p-5 space-y-4">
                        <h3 className="text-sm font-semibold text-white">Funnel Stage</h3>
                        <div className="flex flex-wrap gap-2">
                            {funnelStages.map((s) => (
                                <button
                                    key={s.id}
                                    onClick={() => setFunnelStage(s.id)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${funnelStage === s.id
                                        ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                                        : 'bg-white/[0.03] text-[var(--foreground-muted)] hover:bg-white/[0.06] border border-white/[0.06]'
                                        }`}
                                >
                                    {s.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Creativity */}
                    <div className="card-glass p-5 space-y-4">
                        <h3 className="text-sm font-semibold text-white">Creativity Level</h3>
                        <div className="flex gap-2">
                            {(['low', 'medium', 'high'] as CreativityLevel[]).map((level) => (
                                <button
                                    key={level}
                                    onClick={() => setCreativity(level)}
                                    className={`flex-1 px-3 py-2 rounded-lg text-xs font-medium capitalize transition-all ${creativity === level
                                        ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                                        : 'bg-white/[0.03] text-[var(--foreground-muted)] hover:bg-white/[0.06] border border-white/[0.06]'
                                        }`}
                                >
                                    {level}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Generate Button */}
                    <button
                        onClick={handleGenerate}
                        disabled={isGenerating || !objective.trim()}
                        className="w-full py-3.5 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 text-white font-semibold text-sm hover:from-purple-500 hover:to-blue-500 transition-all shadow-lg shadow-purple-500/25 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                        {isGenerating ? (
                            <><RotateCcw className="w-4 h-4 animate-spin" /> Generating...</>
                        ) : (
                            <><Wand2 className="w-4 h-4" /> Generate Ad Variants</>
                        )}
                    </button>
                </motion.div>

                {/* Right: Output Panel */}
                <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="card-glass p-6 min-h-[500px]"
                >
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-purple-400" />
                            Generated Output
                        </h3>
                        {generatedContent && (
                            <div className="flex gap-2">
                                <CopyButton text={generatedContent} />
                                <ExportMenu content={generatedContent} targetRef={contentRef} filename="ad-variants" />
                            </div>
                        )}
                    </div>

                    <AnimatePresence mode="wait">
                        {isThinking ? (
                            <ThinkingLoader text="Central Brain is analyzing your objective" />
                        ) : generatedContent ? (
                            <motion.div
                                ref={contentRef}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="text-[var(--foreground-muted)]"
                            >
                                <MarkdownRenderer content={generatedContent} />
                            </motion.div>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-80 text-center">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center mb-4 animate-float">
                                    <Megaphone className="w-7 h-7 text-purple-400" />
                                </div>
                                <p className="text-sm text-[var(--foreground-muted)]">Configure your campaign and click Generate</p>
                                <p className="text-xs text-[var(--foreground-subtle)] mt-1">AI will create 5 optimized ad variants</p>
                            </div>
                        )}
                    </AnimatePresence>
                </motion.div>
            </div>
        </div>
    );
}
