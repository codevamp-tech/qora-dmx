'use client';

import { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, ChevronRight, Wand2, RotateCcw, AlertTriangle, CheckCircle } from 'lucide-react';
import { ThinkingLoader } from '@/components/ui/ThinkingLoader';
import { CopyButton } from '@/components/ui/CopyButton';
import { MarkdownRenderer } from '@/components/ui/MarkdownRenderer';
import { ExportMenu } from '@/components/ui/ExportMenu';
import { SaveDraftButton } from '@/components/ui/SaveDraftButton';
import { useWorkspaceStore } from '@/lib/store/workspace-store';
import { useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

export default function CompliancePage() {
    const { activeWorkspace } = useWorkspaceStore();
    const [inputText, setInputText] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [isThinking, setIsThinking] = useState(false);
    const [generatedContent, setGeneratedContent] = useState('');
    const contentRef = useRef<HTMLDivElement>(null);

    const searchParams = useSearchParams();
    const draftId = searchParams.get('draftId');

    useEffect(() => {
        if (draftId && activeWorkspace && !generatedContent) {
            const loadDraft = async () => {
                try {
                    const res = await fetch(`/api/drafts/${draftId}`);
                    if (res.ok) {
                        const data = await res.json();
                        if (data.success && data.draft) {
                            setInputText(data.draft.title.replace('Compliance Check: ', ''));
                            setGeneratedContent(data.draft.content);
                        }
                    }
                } catch (err) {
                    console.error('Failed to load draft:', err);
                }
            };
            loadDraft();
        }
    }, [draftId, activeWorkspace, generatedContent]);

    const handleCheck = useCallback(async () => {
        if (!inputText.trim()) return;
        setIsGenerating(true); setIsThinking(true); setGeneratedContent('');
        try {
            const response = await fetch('/api/content/compliance', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: inputText, workspaceData: activeWorkspace })
            });
            setIsThinking(false);
            const reader = response.body?.getReader(); const decoder = new TextDecoder(); let fullText = '';
            if (reader) { while (true) { const { done, value } = await reader.read(); if (done) break; fullText += decoder.decode(value, { stream: true }); setGeneratedContent(fullText); } }
        } catch (error) { console.error(error); } finally { setIsGenerating(false); setIsThinking(false); }
    }, [inputText, activeWorkspace]);

    return (
        <div className="max-w-6xl space-y-6">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-1">
                <div className="flex items-center gap-2 text-sm text-[var(--foreground-muted)]">
                    <ShieldCheck className="w-4 h-4" /><span>Content Suite</span><ChevronRight className="w-3 h-3" /><span className="text-white">Compliance Check</span>
                </div>
                <h1 className="text-2xl font-bold text-white">Compliance & Risk Checker</h1>
                <p className="text-sm text-[var(--foreground-muted)]">Scan content for medical, legal, and policy violations</p>
            </motion.div>

            {/* Vertical Badge */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="flex items-center gap-3">
                <span className="px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-medium flex items-center gap-2">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Vertical: {activeWorkspace?.vertical || 'General'}
                </span>
                <span className="px-3 py-1.5 rounded-lg bg-green-500/10 border border-green-500/20 text-green-400 text-xs font-medium flex items-center gap-2">
                    <CheckCircle className="w-3.5 h-3.5" />
                    {activeWorkspace?.brand.restrictedClaims.length || 0} Restricted Claims Active
                </span>
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                    <h3 className="text-sm font-semibold text-white">Content to Review</h3>
                    <textarea value={inputText} onChange={(e) => setInputText(e.target.value)} placeholder="Paste your marketing content here for compliance review..." className="w-full h-[400px] card-glass px-5 py-4 text-sm text-white placeholder:text-[var(--foreground-subtle)] focus:outline-none resize-none" />
                    <button onClick={handleCheck} disabled={isGenerating || !inputText.trim()} className="w-full py-3.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 text-white font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 hover:from-red-500 hover:to-rose-500 transition-all shadow-lg shadow-red-500/25">
                        {isGenerating ? <><RotateCcw className="w-4 h-4 animate-spin" /> Checking...</> : <><ShieldCheck className="w-4 h-4" /> Run Compliance Check</>}
                    </button>
                </motion.div>

                <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                    <h3 className="text-sm font-semibold text-white">Compliance Report</h3>
                    <div className="card-glass p-5 min-h-[400px]">
                        <AnimatePresence mode="wait">
                            {isThinking ? <ThinkingLoader text="Analyzing content for compliance" /> : generatedContent ? (
                                <motion.div ref={contentRef} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                                    <MarkdownRenderer content={generatedContent} />
                                </motion.div>
                            ) : (
                                <div className="flex flex-col items-center justify-center h-80 text-center">
                                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-red-500/20 to-rose-500/20 flex items-center justify-center mb-4 animate-float"><ShieldCheck className="w-7 h-7 text-red-400" /></div>
                                    <p className="text-sm text-[var(--foreground-muted)]">Paste content and run compliance check</p>
                                    <p className="text-xs text-[var(--foreground-subtle)] mt-1">AI flags risky claims with explanations</p>
                                </div>
                            )}
                        </AnimatePresence>
                    </div>
                    {generatedContent && (
                        <div className="flex gap-2">
                            <SaveDraftButton
                                workspaceId={activeWorkspace?.id}
                                title={`Compliance Check: ${inputText.substring(0, 30)}...`}
                                content={generatedContent}
                                type="compliance"
                            />
                            <CopyButton text={generatedContent} />
                            <ExportMenu content={generatedContent} targetRef={contentRef} filename="compliance-check" />
                        </div>
                    )}
                </motion.div>
            </div>
        </div>
    );
}
