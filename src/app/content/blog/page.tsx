'use client';

import { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, FileText, Settings, Download, RotateCcw, ChevronRight, Hash, Link as LinkIcon, Wand2, BookOpen, HelpCircle, ArrowLeftRight, Layers } from 'lucide-react';
import { ThinkingLoader } from '@/components/ui/ThinkingLoader';
import { CopyButton } from '@/components/ui/CopyButton';
import { MarkdownRenderer } from '@/components/ui/MarkdownRenderer';
import { ExportMenu } from '@/components/ui/ExportMenu';
import { useWorkspaceStore } from '@/lib/store/workspace-store';
import { buildSystemPrompt, modulePrompts } from '@/lib/brain/brain';

const blogTypes = [
    { id: 'blog', name: 'SEO Blog', icon: BookOpen, desc: 'Full SEO-optimized article' },
    { id: 'faq', name: 'FAQ Article', icon: HelpCircle, desc: 'Question & answer format' },
    { id: 'comparison', name: 'Comparison', icon: ArrowLeftRight, desc: 'X vs Y analysis' },
    { id: 'pillar', name: 'Pillar Page', icon: Layers, desc: 'Comprehensive topic hub' },
];

export default function BlogSEOPage() {
    const { activeWorkspace } = useWorkspaceStore();
    const [selectedType, setSelectedType] = useState('blog');
    const [topic, setTopic] = useState('');
    const [keywords, setKeywords] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [isThinking, setIsThinking] = useState(false);
    const [generatedContent, setGeneratedContent] = useState('');
    const contentRef = useRef<HTMLDivElement>(null);

    const handleGenerate = useCallback(async () => {
        if (!topic.trim()) return;
        setIsGenerating(true);
        setIsThinking(true);
        setGeneratedContent('');

        try {
            const context = {
                brandName: activeWorkspace?.businessName || 'Brand',
                brandVoice: activeWorkspace?.brand.voice || '',
                targetAudience: activeWorkspace?.targetAudience || '',
                objective: `Write a ${selectedType} article about: ${topic}. ${keywords ? `Target keywords: ${keywords}` : ''}`,
                creativityLevel: 'medium',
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

            const prompt = modulePrompts.BLOG_SEO_EXECUTOR(context);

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
    }, [topic, keywords, selectedType, activeWorkspace]);

    return (
        <div className="max-w-6xl space-y-6">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-1">
                <div className="flex items-center gap-2 text-sm text-[var(--foreground-muted)]">
                    <FileText className="w-4 h-4" /><span>Content Suite</span><ChevronRight className="w-3 h-3" /><span className="text-white">Blog & SEO</span>
                </div>
                <h1 className="text-2xl font-bold text-white">Blog & SEO Executor</h1>
                <p className="text-sm text-[var(--foreground-muted)]">Generate SEO-optimized content with AI</p>
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6">
                <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="space-y-5">
                    {/* Blog Type */}
                    <div className="card-glass p-5 space-y-4">
                        <h3 className="text-sm font-semibold text-white">Content Type</h3>
                        <div className="space-y-2">
                            {blogTypes.map((t) => (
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
                        <h3 className="text-sm font-semibold text-white">Topic</h3>
                        <textarea
                            value={topic}
                            onChange={(e) => setTopic(e.target.value)}
                            placeholder="e.g., Why Full-Stack Development is the most in-demand tech skill in 2025..."
                            className="w-full h-24 bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3 text-sm text-white placeholder:text-[var(--foreground-subtle)] focus:outline-none focus:border-blue-500/50 resize-none"
                        />
                    </div>

                    {/* Keywords */}
                    <div className="card-glass p-5 space-y-4">
                        <h3 className="text-sm font-semibold text-white">Target Keywords (optional)</h3>
                        <input
                            value={keywords}
                            onChange={(e) => setKeywords(e.target.value)}
                            placeholder="full stack development, tech career, coding bootcamp"
                            className="w-full bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3 text-sm text-white placeholder:text-[var(--foreground-subtle)] focus:outline-none focus:border-blue-500/50"
                        />
                    </div>

                    <button
                        onClick={handleGenerate}
                        disabled={isGenerating || !topic.trim()}
                        className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 text-white font-semibold text-sm hover:from-blue-500 hover:to-cyan-500 transition-all shadow-lg shadow-blue-500/25 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                        {isGenerating ? (
                            <><RotateCcw className="w-4 h-4 animate-spin" /> Generating...</>
                        ) : (
                            <><Wand2 className="w-4 h-4" /> Generate Article</>
                        )}
                    </button>
                </motion.div>

                {/* Output */}
                <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="card-glass p-6 min-h-[500px]">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-blue-400" /> Generated Article
                        </h3>
                        {generatedContent && (
                            <div className="flex gap-2">
                                <CopyButton text={generatedContent} />
                                <ExportMenu content={generatedContent} targetRef={contentRef} filename="blog-article" />
                            </div>
                        )}
                    </div>

                    <AnimatePresence mode="wait">
                        {isThinking ? (
                            <ThinkingLoader text="Research & writing in progress" />
                        ) : generatedContent ? (
                            <motion.div ref={contentRef} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                                <MarkdownRenderer content={generatedContent} />
                            </motion.div>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-80 text-center">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 flex items-center justify-center mb-4 animate-float">
                                    <FileText className="w-7 h-7 text-blue-400" />
                                </div>
                                <p className="text-sm text-[var(--foreground-muted)]">Choose a content type and enter your topic</p>
                                <p className="text-xs text-[var(--foreground-subtle)] mt-1">AI generates SEO-optimized articles with meta tags</p>
                            </div>
                        )}
                    </AnimatePresence>
                </motion.div>
            </div>
        </div>
    );
}
