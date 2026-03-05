'use client';

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Mail, RotateCcw, ChevronRight, Wand2, Download, Copy, LayoutTemplate } from 'lucide-react';
import { ThinkingLoader } from '@/components/ui/ThinkingLoader';
import { SaveDraftButton } from '@/components/ui/SaveDraftButton';
import { useWorkspaceStore } from '@/lib/store/workspace-store';
import { buildSystemPrompt } from '@/lib/brain/brain';
import { useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

const emailTypes = [
    { id: 'promotional', name: 'Promotional', icon: Wand2, desc: 'Sales, discounts, and product launches' },
    { id: 'newsletter', name: 'Newsletter', icon: Mail, desc: 'Regular company updates and content' },
    { id: 'welcome', name: 'Welcome Series', icon: Sparkles, desc: 'Onboarding new subscribers' },
    { id: 'transactional', name: 'Transactional', icon: LayoutTemplate, desc: 'Receipts, confirmations, updates' },
];

const toneOptions = [
    { id: 'Professional', name: 'Professional' },
    { id: 'Friendly', name: 'Friendly' },
    { id: 'Urgent', name: 'Urgent' },
    { id: 'Playful', name: 'Playful' },
    { id: 'Luxurious', name: 'Luxurious' },
    { id: 'Empathetic', name: 'Empathetic' },
];

export default function EmailLandingPage() {
    const { activeWorkspace } = useWorkspaceStore();
    const [selectedType, setSelectedType] = useState('promotional');
    const [topic, setTopic] = useState('');
    const [tone, setTone] = useState('');
    const [actionUrl, setActionUrl] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [isThinking, setIsThinking] = useState(false);

    const [generatedHtml, setGeneratedHtml] = useState('');
    const [hasContent, setHasContent] = useState(false);

    const searchParams = useSearchParams();
    const draftId = searchParams.get('draftId');

    useEffect(() => {
        if (draftId && activeWorkspace && !hasContent) {
            const loadDraft = async () => {
                try {
                    const res = await fetch(`/api/drafts/${draftId}`);
                    if (res.ok) {
                        const data = await res.json();
                        if (data.success && data.draft) {
                            setTopic(data.draft.title.replace('Email: ', ''));
                            setGeneratedHtml(data.draft.content);
                            setHasContent(true);
                        }
                    }
                } catch (err) {
                    console.error('Failed to load draft:', err);
                }
            };
            loadDraft();
        }
    }, [draftId, activeWorkspace, hasContent]);

    const handleGenerate = useCallback(async () => {
        if (!topic.trim()) return;

        setIsGenerating(true);
        setHasContent(false);
        setGeneratedHtml('');
        setIsThinking(true);

        try {
            const systemPrompt = activeWorkspace ? buildSystemPrompt({
                brandName: activeWorkspace.businessName,
                vertical: activeWorkspace.vertical,
                brandVoice: activeWorkspace.brand.voice,
                targetAudience: activeWorkspace.targetAudience,
                toneRules: activeWorkspace.brand.toneRules,
                restrictedClaims: activeWorkspace.brand.restrictedClaims,
                complianceNotes: activeWorkspace.brand.complianceNotes,
            }) : '';

            const response = await fetch('/api/content/email-landing', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    topic,
                    type: selectedType,
                    systemPrompt,
                    tone: tone || undefined,
                    actionUrl: actionUrl.trim() || undefined,
                    workspaceId: activeWorkspace?.id,
                    workspaceData: activeWorkspace ? {
                        business_name: activeWorkspace.businessName,
                        brand_name: activeWorkspace.brand?.name,
                        vertical: activeWorkspace.vertical,
                        target_audience: activeWorkspace.targetAudience,
                        brand_voice: activeWorkspace.brand?.voice,
                        brand_tone_rules: activeWorkspace.brand?.toneRules,
                        brand_restricted_claims: activeWorkspace.brand?.restrictedClaims,
                        brand_compliance_notes: activeWorkspace.brand?.complianceNotes,
                        brand_colors: activeWorkspace.brand?.colors,
                    } : undefined
                }),
            });

            setIsThinking(false);
            setHasContent(true);

            const reader = response.body?.getReader();
            const decoder = new TextDecoder();
            let fullHtml = '';

            if (reader) {
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    let chunkText = decoder.decode(value, { stream: true });

                    // Sometimes models wrap raw HTML outputs in markdown blocks despite instructions
                    chunkText = chunkText.replace(/\`\`\`html/gi, '').replace(/\`\`\`/g, '');

                    fullHtml += chunkText;
                    setGeneratedHtml(fullHtml);
                }
            }

        } catch (error) {
            console.error('Generation error:', error);
        } finally {
            setIsGenerating(false);
            setIsThinking(false);
        }
    }, [topic, selectedType, activeWorkspace]);

    const handleCopyHtml = () => {
        navigator.clipboard.writeText(generatedHtml);
        // Could add a toast notification here
    };

    const handleDownloadHtml = () => {
        const blob = new Blob([generatedHtml], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'email-template.html';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    return (
        <div className="max-w-7xl mx-auto space-y-6">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-1">
                <div className="flex items-center gap-2 text-sm text-[var(--foreground-muted)]">
                    <Mail className="w-4 h-4" /><span>Content Suite</span><ChevronRight className="w-3 h-3" /><span className="text-white">Email Landing</span>
                </div>
                <h1 className="text-2xl font-bold text-white">Email Template Generator</h1>
                <p className="text-sm text-[var(--foreground-muted)]">Generate production-ready HTML email templates with AI</p>
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6">
                <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="space-y-5">
                    {/* Email Type */}
                    <div className="card-glass p-5 space-y-4">
                        <h3 className="text-sm font-semibold text-white">Email Type</h3>
                        <div className="space-y-2">
                            {emailTypes.map((t) => (
                                <button
                                    key={t.id}
                                    onClick={() => setSelectedType(t.id)}
                                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all ${selectedType === t.id
                                        ? 'bg-blue-500/15 border border-blue-500/30 text-white'
                                        : 'bg-white/[0.03] text-[var(--foreground-muted)] hover:bg-white/[0.06] border border-white/[0.06]'
                                        }`}
                                >
                                    <t.icon className={`w-5 h-5 ${selectedType === t.id ? 'text-blue-400' : ''}`} />
                                    <div>
                                        <p className="text-sm font-medium">{t.name}</p>
                                        <p className="text-xs text-[var(--foreground-subtle)]">{t.desc}</p>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Topic */}
                    <div className="card-glass p-5 space-y-4">
                        <h3 className="text-sm font-semibold text-white">Topic / Context</h3>
                        <textarea
                            value={topic}
                            onChange={(e) => setTopic(e.target.value)}
                            placeholder="e.g., Announcing our new Summer Collection with a 20% off early bird discount..."
                            className="w-full h-32 bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3 text-sm text-white placeholder:text-[var(--foreground-subtle)] focus:outline-none focus:border-blue-500/50 resize-none"
                        />
                    </div>

                    {/* Tone & Action URL */}
                    <div className="card-glass p-5 space-y-4">
                        <div className="space-y-2">
                            <h3 className="text-sm font-semibold text-white">Brand Tone Override</h3>
                            <select
                                value={tone}
                                onChange={(e) => setTone(e.target.value)}
                                className="w-full bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500/50 appearance-none cursor-pointer"
                            >
                                {toneOptions.map(t => (
                                    <option key={t.id} value={t.id} className="bg-gray-900 text-white">{t.name}</option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-2">
                            <h3 className="text-sm font-semibold text-white">Action URL (CTA Link)</h3>
                            <input
                                type="url"
                                value={actionUrl}
                                onChange={(e) => setActionUrl(e.target.value)}
                                placeholder="e.g., https://example.com/checkout"
                                className="w-full bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3 text-sm text-white placeholder:text-[var(--foreground-subtle)] focus:outline-none focus:border-blue-500/50"
                            />
                        </div>
                    </div>

                    <button
                        onClick={handleGenerate}
                        disabled={isGenerating || !topic.trim()}
                        className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 text-white font-semibold text-sm hover:from-blue-500 hover:to-cyan-500 transition-all shadow-lg shadow-blue-500/25 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                        {isGenerating ? (
                            <><RotateCcw className="w-4 h-4 animate-spin" /> Generating...</>
                        ) : (
                            <><Wand2 className="w-4 h-4" /> Generate Email</>
                        )}
                    </button>
                </motion.div>

                {/* Output Preview */}
                <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="card-glass p-6 h-[800px] flex flex-col">
                    <div className="flex items-center justify-between mb-4 shrink-0">
                        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                            <LayoutTemplate className="w-4 h-4 text-blue-400" /> Template Preview
                        </h3>
                        {hasContent && (
                            <div className="flex gap-2 items-center">
                                <SaveDraftButton
                                    workspaceId={activeWorkspace?.id}
                                    title={`Email: ${topic}`}
                                    content={generatedHtml}
                                    type="email-landing"
                                />
                                <button
                                    onClick={handleCopyHtml}
                                    className="flex items-center gap-2 px-3 py-2 shrink-0 rounded-xl text-sm font-medium transition-colors bg-white/[0.03] text-[var(--foreground-muted)] hover:text-white hover:bg-white/[0.1] border border-white/[0.05]"
                                    title="Copy HTML"
                                >
                                    <Copy className="w-4 h-4" />
                                    <span className="hidden sm:inline">Copy HTML</span>
                                </button>
                                <button
                                    onClick={handleDownloadHtml}
                                    className="flex items-center gap-2 px-3 py-2 shrink-0 rounded-xl text-sm font-medium transition-colors bg-white/[0.03] text-[var(--foreground-muted)] hover:text-white hover:bg-white/[0.1] border border-white/[0.05]"
                                    title="Download HTML"
                                >
                                    <Download className="w-4 h-4" />
                                    <span className="hidden sm:inline">Download .html</span>
                                </button>
                                <div className="w-px h-6 bg-white/[0.1] mx-1" />
                                <button
                                    onClick={handleGenerate}
                                    disabled={isGenerating}
                                    className="flex items-center gap-2 px-3 py-2 shrink-0 rounded-xl text-sm font-medium transition-colors bg-white/[0.03] text-[var(--foreground-muted)] hover:text-white hover:bg-white/[0.1] border border-white/[0.05]"
                                    title="Regenerate"
                                >
                                    <RotateCcw className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
                                </button>
                            </div>
                        )}
                    </div>

                    <AnimatePresence mode="wait">
                        {isThinking ? (
                            <ThinkingLoader text="Designing & coding your email template" />
                        ) : hasContent ? (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex-1 flex flex-col min-h-0 relative bg-white rounded-xl overflow-hidden border border-white/[0.1]">
                                {/* Render raw HTML in an isolated iframe for accurate preview */}
                                <iframe
                                    srcDoc={generatedHtml}
                                    className="w-full h-full border-none bg-white"
                                    title="Email Preview"
                                    sandbox="allow-same-origin"
                                />
                            </motion.div>
                        ) : (
                            <div className="flex flex-col items-center justify-center flex-1 my-auto text-center py-20">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 flex items-center justify-center mb-4 animate-float">
                                    <Mail className="w-7 h-7 text-blue-400" />
                                </div>
                                <p className="text-sm text-[var(--foreground-muted)]">Choose an email type and enter your topic</p>
                                <p className="text-xs text-[var(--foreground-subtle)] mt-1">AI generates responsive HTML Email Templates instantly</p>
                            </div>
                        )}
                    </AnimatePresence>
                </motion.div>
            </div>
        </div>
    );
}
