'use client';

import { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Share2, Instagram, Facebook, Twitter, Linkedin, Hash, RefreshCcw, Download, ChevronRight, Wand2, RotateCcw, Film } from 'lucide-react';
import { ThinkingLoader } from '@/components/ui/ThinkingLoader';
import { CopyButton } from '@/components/ui/CopyButton';
import { MarkdownRenderer } from '@/components/ui/MarkdownRenderer';
import { ExportMenu } from '@/components/ui/ExportMenu';
import { useWorkspaceStore } from '@/lib/store/workspace-store';
import { buildSystemPrompt, modulePrompts } from '@/lib/brain/brain';

const socialPlatforms = [
    { id: 'instagram', name: 'Instagram', icon: Instagram, color: 'from-pink-500 to-purple-600' },
    { id: 'facebook', name: 'Facebook', icon: Facebook, color: 'from-blue-500 to-blue-700' },
    { id: 'linkedin', name: 'LinkedIn', icon: Linkedin, color: 'from-sky-500 to-blue-700' },
    { id: 'twitter', name: 'Twitter/X', icon: Twitter, color: 'from-gray-600 to-gray-800' },
    { id: 'reel', name: 'Reel Script', icon: Film, color: 'from-orange-500 to-pink-600' },
];

export default function SocialMediaPage() {
    const { activeWorkspace } = useWorkspaceStore();
    const [selectedPlatform, setSelectedPlatform] = useState('instagram');
    const [objective, setObjective] = useState('');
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
                channel: selectedPlatform,
                creativityLevel: 'high',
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

            const prompt = modulePrompts.SOCIAL_MEDIA_EXECUTOR(context);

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
    }, [objective, selectedPlatform, activeWorkspace]);

    return (
        <div className="max-w-6xl space-y-6">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-1">
                <div className="flex items-center gap-2 text-sm text-[var(--foreground-muted)]">
                    <Share2 className="w-4 h-4" />
                    <span>Content Suite</span>
                    <ChevronRight className="w-3 h-3" />
                    <span className="text-white">Social Media</span>
                </div>
                <h1 className="text-2xl font-bold text-white">Social Media Executor</h1>
                <p className="text-sm text-[var(--foreground-muted)]">Create engaging posts for any social platform</p>
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6">
                <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="space-y-5">
                    {/* Platform Selection */}
                    <div className="card-glass p-5 space-y-4">
                        <h3 className="text-sm font-semibold text-white">Platform</h3>
                        <div className="space-y-2">
                            {socialPlatforms.map((p) => (
                                <button
                                    key={p.id}
                                    onClick={() => setSelectedPlatform(p.id)}
                                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${selectedPlatform === p.id
                                        ? `bg-gradient-to-r ${p.color} text-white shadow-lg`
                                        : 'bg-white/[0.03] text-[var(--foreground-muted)] hover:bg-white/[0.06] border border-white/[0.06]'
                                        }`}
                                >
                                    <p.icon className="w-5 h-5" />
                                    {p.name}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Topic */}
                    <div className="card-glass p-5 space-y-4">
                        <h3 className="text-sm font-semibold text-white">Post Topic / Objective</h3>
                        <textarea
                            value={objective}
                            onChange={(e) => setObjective(e.target.value)}
                            placeholder="e.g., Announce our new AI/ML course launch with early bird pricing..."
                            className="w-full h-28 bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3 text-sm text-white placeholder:text-[var(--foreground-subtle)] focus:outline-none focus:border-purple-500/50 resize-none"
                        />
                    </div>

                    <button
                        onClick={handleGenerate}
                        disabled={isGenerating || !objective.trim()}
                        className="w-full py-3.5 rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 text-white font-semibold text-sm hover:from-pink-500 hover:to-purple-500 transition-all shadow-lg shadow-pink-500/25 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                        {isGenerating ? (
                            <><RotateCcw className="w-4 h-4 animate-spin" /> Generating...</>
                        ) : (
                            <><Wand2 className="w-4 h-4" /> Generate Post</>
                        )}
                    </button>
                </motion.div>

                <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="card-glass p-6 min-h-[500px]">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-pink-400" />
                            Generated Post
                        </h3>
                        {generatedContent && (
                            <div className="flex gap-2">
                                <CopyButton text={generatedContent} />
                                <ExportMenu content={generatedContent} targetRef={contentRef} filename="social-post" />
                            </div>
                        )}
                    </div>

                    <AnimatePresence mode="wait">
                        {isThinking ? (
                            <ThinkingLoader text="Crafting your social post" />
                        ) : generatedContent ? (
                            <motion.div ref={contentRef} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                                <MarkdownRenderer content={generatedContent} />
                            </motion.div>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-80 text-center">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-pink-500/20 to-purple-500/20 flex items-center justify-center mb-4 animate-float">
                                    <Share2 className="w-7 h-7 text-pink-400" />
                                </div>
                                <p className="text-sm text-[var(--foreground-muted)]">Select a platform and describe your post</p>
                                <p className="text-xs text-[var(--foreground-subtle)] mt-1">AI generates caption, hashtags, and hooks</p>
                            </div>
                        )}
                    </AnimatePresence>
                </motion.div>
            </div>
        </div>
    );
}
