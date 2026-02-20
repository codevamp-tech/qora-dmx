'use client';

import { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Globe, ChevronRight, Sparkles, Wand2, RotateCcw, Download, UserPlus, Tag, Video, Package, LayoutTemplate, Settings } from 'lucide-react';
import { ThinkingLoader } from '@/components/ui/ThinkingLoader';
import { CopyButton } from '@/components/ui/CopyButton';
import { MarkdownRenderer } from '@/components/ui/MarkdownRenderer';
import { ExportMenu } from '@/components/ui/ExportMenu';
import { useWorkspaceStore } from '@/lib/store/workspace-store';
import { buildSystemPrompt, modulePrompts } from '@/lib/brain/brain';

const pageTypes = [
    { id: 'lead_gen', name: 'Lead Gen Page', icon: UserPlus, desc: 'Capture leads with forms' },
    { id: 'offer', name: 'Offer Page', icon: Tag, desc: 'Promotional landing page' },
    { id: 'webinar', name: 'Webinar Page', icon: Video, desc: 'Event registration page' },
    { id: 'product', name: 'Product Page', icon: Package, desc: 'Product showcase page' },
];

export default function LandingPage() {
    const { activeWorkspace } = useWorkspaceStore();
    const [selectedType, setSelectedType] = useState('lead_gen');
    const [objective, setObjective] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [isThinking, setIsThinking] = useState(false);
    const [generatedContent, setGeneratedContent] = useState('');
    const contentRef = useRef<HTMLDivElement>(null);

    const handleGenerate = useCallback(async () => {
        if (!objective.trim()) return;
        setIsGenerating(true); setIsThinking(true); setGeneratedContent('');
        try {
            const context = {
                brandName: activeWorkspace?.businessName || 'Brand',
                brandVoice: activeWorkspace?.brand.voice || '',
                targetAudience: activeWorkspace?.targetAudience || '',
                objective: `Create a ${selectedType} landing page: ${objective}`,
            };
            const systemPrompt = activeWorkspace ? buildSystemPrompt({ brandName: activeWorkspace.businessName, vertical: activeWorkspace.vertical, brandVoice: activeWorkspace.brand.voice, targetAudience: activeWorkspace.targetAudience, toneRules: activeWorkspace.brand.toneRules, restrictedClaims: activeWorkspace.brand.restrictedClaims, complianceNotes: activeWorkspace.brand.complianceNotes }) : '';
            const prompt = modulePrompts.LANDING_PAGE_EXECUTOR(context);
            const response = await fetch('/api/ai/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt, systemPrompt, workspaceId: activeWorkspace?.id }) });
            setIsThinking(false);
            const reader = response.body?.getReader(); const decoder = new TextDecoder(); let fullText = '';
            if (reader) { while (true) { const { done, value } = await reader.read(); if (done) break; fullText += decoder.decode(value, { stream: true }); setGeneratedContent(fullText); } }
        } catch (error) { console.error(error); } finally { setIsGenerating(false); setIsThinking(false); }
    }, [objective, selectedType, activeWorkspace]);

    return (
        <div className="max-w-6xl space-y-6">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-1">
                <div className="flex items-center gap-2 text-sm text-[var(--foreground-muted)]">
                    <Globe className="w-4 h-4" /><span>Content Suite</span><ChevronRight className="w-3 h-3" /><span className="text-white">Landing Pages</span>
                </div>
                <h1 className="text-2xl font-bold text-white">Landing Page Generator</h1>
                <p className="text-sm text-[var(--foreground-muted)]">Generate structured landing page copy</p>
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6">
                <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="space-y-5">
                    <div className="card-glass p-5 space-y-4">
                        <h3 className="text-sm font-semibold text-white">Page Type</h3>
                        <div className="grid grid-cols-2 gap-2">
                            {pageTypes.map((t) => (
                                <button key={t.id} onClick={() => setSelectedType(t.id)} className={`flex flex-col items-center gap-2 px-3 py-4 rounded-xl text-center transition-all ${selectedType === t.id ? 'bg-violet-500/15 border border-violet-500/30 text-white' : 'bg-white/[0.03] text-[var(--foreground-muted)] hover:bg-white/[0.06] border border-white/[0.06]'}`}>
                                    <t.icon className={`w-5 h-5 ${selectedType === t.id ? 'text-violet-400' : ''}`} />
                                    <span className="text-xs font-medium">{t.name}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="card-glass p-5 space-y-4">
                        <h3 className="text-sm font-semibold text-white">Page Objective</h3>
                        <textarea value={objective} onChange={(e) => setObjective(e.target.value)} placeholder="e.g., Landing page for free webinar on AI career opportunities..." className="w-full h-28 bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3 text-sm text-white placeholder:text-[var(--foreground-subtle)] focus:outline-none focus:border-violet-500/50 resize-none" />
                    </div>
                    <button onClick={handleGenerate} disabled={isGenerating || !objective.trim()} className="w-full py-3.5 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 text-white font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 hover:from-violet-500 hover:to-purple-500 transition-all shadow-lg shadow-violet-500/25">
                        {isGenerating ? <><RotateCcw className="w-4 h-4 animate-spin" /> Generating...</> : <><Wand2 className="w-4 h-4" /> Generate Page</>}
                    </button>
                </motion.div>

                <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="card-glass p-6 min-h-[500px]">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-semibold text-white flex items-center gap-2"><Sparkles className="w-4 h-4 text-violet-400" /> Generated Landing Page</h3>
                        {generatedContent && (
                            <div className="flex gap-2">
                                <CopyButton text={generatedContent} />
                                <ExportMenu content={generatedContent} targetRef={contentRef} filename="landing-page" />
                            </div>
                        )}
                    </div>
                    <AnimatePresence mode="wait">
                        {isThinking ? <ThinkingLoader text="Building your landing page" /> : generatedContent ? (
                            <motion.div ref={contentRef} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                                <MarkdownRenderer content={generatedContent} />
                            </motion.div>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-80 text-center">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500/20 to-purple-500/20 flex items-center justify-center mb-4 animate-float"><Globe className="w-7 h-7 text-violet-400" /></div>
                                <p className="text-sm text-[var(--foreground-muted)]">Select a page type and describe your offer</p>
                                <p className="text-xs text-[var(--foreground-subtle)] mt-1">AI generates hero, benefits, FAQ, and CTA sections</p>
                            </div>
                        )}
                    </AnimatePresence>
                </motion.div>
            </div>
        </div>
    );
}
