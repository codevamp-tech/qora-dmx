'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { Zap, ArrowRight, ArrowLeft, Upload, Check, Building2, Palette, Users, FileUp, Image, Link as LinkIcon, Plus, Loader2 } from 'lucide-react';
import { useWorkspaceStore } from '@/lib/store/workspace-store';
import { VerticalType, BrandConfig } from '@/types';

const verticals: { id: VerticalType; label: string; emoji: string }[] = [
    { id: 'education', label: 'Education', emoji: '🎓' },
    { id: 'healthcare', label: 'Healthcare', emoji: '🏥' },
    { id: 'real_estate', label: 'Real Estate', emoji: '🏠' },
    { id: 'ecommerce', label: 'E-Commerce', emoji: '🛒' },
    { id: 'saas', label: 'SaaS', emoji: '💻' },
    { id: 'finance', label: 'Finance', emoji: '💰' },
    { id: 'travel', label: 'Travel', emoji: '✈️' },
    { id: 'food', label: 'Food & Beverage', emoji: '🍕' },
    { id: 'fitness', label: 'Fitness', emoji: '💪' },
    { id: 'other', label: 'Other', emoji: '📦' },
];

const steps = [
    { label: 'Business Info', icon: Building2 },
    { label: 'Brand Voice', icon: Palette },
    { label: 'Audience', icon: Users },
    { label: 'Knowledge', icon: FileUp },
];

export default function OnboardingPage() {
    const router = useRouter();
    const { createWorkspace } = useWorkspaceStore();
    const [step, setStep] = useState(0);
    const [businessName, setBusinessName] = useState('');
    const [vertical, setVertical] = useState<VerticalType>('education');
    const [brandVoice, setBrandVoice] = useState('');
    const [primaryColor, setPrimaryColor] = useState('#7c3aed');
    const [logo, setLogo] = useState<string | null>(null);
    const [targetAudience, setTargetAudience] = useState('');
    const [toneRules, setToneRules] = useState('');
    const [urlInput, setUrlInput] = useState('');
    const [isCreating, setIsCreating] = useState(false);
    const [createError, setCreateError] = useState<string | null>(null);

    const handleComplete = async () => {
        setIsCreating(true);
        setCreateError(null);
        try {
            const brand: BrandConfig = {
                name: businessName,
                logo: logo || undefined,
                colors: { primary: primaryColor, secondary: '#3b82f6', accent: '#06b6d4' },
                voice: brandVoice,
                toneRules: toneRules.split('\n').filter(Boolean),
                restrictedClaims: [],
                complianceNotes: '',
            };
            await createWorkspace({ businessName, vertical, targetAudience, brand });
            router.push('/');
        } catch (err) {
            const msg = err instanceof Error ? err.message : 'Failed to create workspace. Please try again.';
            setCreateError(msg);
        } finally {
            setIsCreating(false);
        }
    };

    // For the UI demo in onboarding, we just clear the input to simulate success
    const handleAddUrl = () => {
        if (!urlInput.trim()) return;
        try {
            new URL(urlInput.trim());
            setUrlInput('');
            // Toast success would go here
        } catch {
            // Toast error
        }
    };

    return (
        <div className="max-w-2xl mx-auto py-8">
            {/* Logo */}
            <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-10">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500 via-blue-500 to-cyan-500 flex items-center justify-center mx-auto mb-4">
                    <Zap className="w-7 h-7 text-white" />
                </div>
                <h1 className="text-2xl font-bold gradient-text">Create Your Workspace</h1>
                <p className="text-sm text-[var(--foreground-muted)] mt-2">Set up your brand for AI-powered content generation</p>
            </motion.div>

            {/* Steps Indicator */}
            <div className="flex items-center justify-center gap-2 mb-10">
                {steps.map((s, i) => (
                    <div key={i} className="flex items-center gap-2">
                        <div className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${i <= step ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white' : 'bg-white/[0.05] text-[var(--foreground-subtle)]'
                            }`}>
                            {i < step ? <Check className="w-4 h-4" /> : <s.icon className="w-4 h-4" />}
                        </div>
                        {i < steps.length - 1 && (
                            <div className={`w-8 h-0.5 ${i < step ? 'bg-purple-500' : 'bg-white/[0.1]'}`} />
                        )}
                    </div>
                ))}
            </div>

            {/* Form Steps */}
            <AnimatePresence mode="wait">
                {step === 0 && (
                    <motion.div key="step0" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="card-glass p-8 space-y-6">
                        <h2 className="text-lg font-semibold text-white">Business Information</h2>
                        <div className="space-y-4">
                            <div>
                                <label className="text-sm text-[var(--foreground-muted)] block mb-2">Business Name</label>
                                <input value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="e.g., TechVista Academy" className="w-full bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3 text-sm text-white placeholder:text-[var(--foreground-subtle)] focus:outline-none focus:border-purple-500/50" />
                            </div>
                            <div>
                                <label className="text-sm text-[var(--foreground-muted)] block mb-2">Industry Vertical</label>
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                    {verticals.map(v => (
                                        <button key={v.id} onClick={() => setVertical(v.id)} className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm transition-all ${vertical === v.id ? 'bg-purple-500/15 border border-purple-500/30 text-white' : 'bg-white/[0.03] text-[var(--foreground-muted)] hover:bg-white/[0.06] border border-white/[0.06]'}`}>
                                            <span>{v.emoji}</span> {v.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}

                {step === 1 && (
                    <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="card-glass p-8 space-y-6">
                        <h2 className="text-lg font-semibold text-white">Brand Voice & Style</h2>
                        <div className="space-y-4">
                            <div>
                                <label className="text-sm text-[var(--foreground-muted)] block mb-2">Brand Logo (Optional)</label>
                                <div className="flex items-center gap-4">
                                    {logo ? (
                                        /* eslint-disable-next-line @next/next/no-img-element */
                                        <img src={logo} alt="Logo preview" className="w-16 h-16 rounded-xl object-contain bg-white/[0.05] border border-white/[0.1] p-2" />
                                    ) : (
                                        <div className="w-16 h-16 rounded-xl bg-white/[0.03] border border-dashed border-white/[0.2] flex items-center justify-center text-[var(--foreground-muted)]">
                                            <Image className="w-6 h-6" />
                                        </div>
                                    )}
                                    <div className="flex-1">
                                        <input type="file" id="logo-upload" accept="image/*" className="hidden" onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) {
                                                const reader = new FileReader();
                                                reader.onload = (e) => setLogo(e.target?.result as string);
                                                reader.readAsDataURL(file);
                                            }
                                        }} />
                                        <label htmlFor="logo-upload" className="px-4 py-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-sm text-white font-medium cursor-pointer transition-colors border border-white/[0.06] inline-block">
                                            Upload Image
                                        </label>
                                        <p className="text-xs text-[var(--foreground-subtle)] mt-2">Recommended: Square PNG/JPG, max 2MB</p>
                                    </div>
                                </div>
                            </div>
                            <div>
                                <label className="text-sm text-[var(--foreground-muted)] block mb-2">Brand Voice Description</label>
                                <textarea value={brandVoice} onChange={(e) => setBrandVoice(e.target.value)} placeholder="e.g., Professional yet approachable. Data-driven with empathy..." className="w-full h-28 bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3 text-sm text-white placeholder:text-[var(--foreground-subtle)] focus:outline-none focus:border-purple-500/50 resize-none" />
                            </div>
                            <div>
                                <label className="text-sm text-[var(--foreground-muted)] block mb-2">Primary Brand Color</label>
                                <div className="flex items-center gap-3">
                                    <input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="w-12 h-12 rounded-xl border-0 cursor-pointer" />
                                    <input value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="flex-1 bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-purple-500/50" />
                                </div>
                            </div>
                            <div>
                                <label className="text-sm text-[var(--foreground-muted)] block mb-2">Tone Rules (one per line)</label>
                                <textarea value={toneRules} onChange={(e) => setToneRules(e.target.value)} placeholder="Use active voice\nBe specific with outcomes\nAvoid jargon" className="w-full h-24 bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3 text-sm text-white placeholder:text-[var(--foreground-subtle)] focus:outline-none focus:border-purple-500/50 resize-none" />
                            </div>
                        </div>
                    </motion.div>
                )}

                {step === 2 && (
                    <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="card-glass p-8 space-y-6">
                        <h2 className="text-lg font-semibold text-white">Target Audience</h2>
                        <div>
                            <label className="text-sm text-[var(--foreground-muted)] block mb-2">Describe Your Target Audience</label>
                            <textarea value={targetAudience} onChange={(e) => setTargetAudience(e.target.value)} placeholder="e.g., Working professionals aged 25-40 looking to upskill in tech, based in India..." className="w-full h-32 bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3 text-sm text-white placeholder:text-[var(--foreground-subtle)] focus:outline-none focus:border-purple-500/50 resize-none" />
                        </div>
                    </motion.div>
                )}

                {step === 3 && (
                    <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="card-glass p-8 space-y-6">
                        <h2 className="text-lg font-semibold text-white">Knowledge Base</h2>
                        <p className="text-sm text-[var(--foreground-muted)]">Upload documents or provide website URLs to power your AI with brand-specific knowledge</p>

                        <div className="space-y-4">
                            {/* File Upload */}
                            <div className="border-2 border-dashed border-white/[0.1] rounded-xl p-8 text-center hover:border-purple-500/30 hover:bg-purple-500/5 transition-all cursor-pointer">
                                <Upload className="w-8 h-8 text-[var(--foreground-subtle)] mx-auto mb-3" />
                                <p className="text-sm text-[var(--foreground-muted)]">Drop PDF, DOCX, or TXT files here</p>
                                <p className="text-xs text-[var(--foreground-subtle)] mt-1">Or click to browse • Max 50MB per file</p>
                            </div>

                            <div className="relative flex items-center py-2">
                                <div className="flex-grow border-t border-white/[0.06]"></div>
                                <span className="flex-shrink-0 mx-4 text-xs text-[var(--foreground-subtle)] uppercase">OR</span>
                                <div className="flex-grow border-t border-white/[0.06]"></div>
                            </div>

                            {/* URL Input */}
                            <div className="border border-white/[0.1] rounded-xl p-5 bg-white/[0.02]">
                                <div className="flex items-center gap-2 mb-2">
                                    <LinkIcon className="w-4 h-4 text-purple-400" />
                                    <h3 className="text-sm font-medium text-white">Add Website URL</h3>
                                </div>
                                <div className="flex gap-2">
                                    <input
                                        type="url"
                                        value={urlInput}
                                        onChange={(e) => setUrlInput(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleAddUrl()}
                                        placeholder="https://example.com"
                                        className="flex-1 bg-[var(--card)] border border-white/[0.06] rounded-xl px-4 py-2 text-sm text-white placeholder:text-[var(--foreground-subtle)] focus:outline-none focus:border-purple-500/50"
                                    />
                                    <button
                                        onClick={handleAddUrl}
                                        disabled={!urlInput.trim()}
                                        className="w-10 h-10 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-white flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed transition-all flex-shrink-0 border border-white/[0.06]"
                                    >
                                        <Plus className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        </div>

                        <p className="text-xs text-[var(--foreground-subtle)] text-center pt-2">You can always add more knowledge later from the Documents section.</p>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Error message */}
            {createError && (
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm text-red-400 text-center mt-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20">
                    ⚠️ {createError}
                </motion.p>
            )}

            {/* Navigation */}
            <div className="flex items-center justify-between mt-6">
                <button
                    onClick={() => step > 0 ? setStep(step - 1) : router.push('/')}
                    disabled={isCreating}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm text-[var(--foreground-muted)] hover:text-white hover:bg-white/[0.05] transition-colors disabled:opacity-50"
                >
                    <ArrowLeft className="w-4 h-4" /> {step === 0 ? 'Cancel' : 'Back'}
                </button>
                <button
                    onClick={() => step < 3 ? setStep(step + 1) : handleComplete()}
                    disabled={(step === 0 && !businessName.trim()) || isCreating}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 text-white text-sm font-semibold hover:from-purple-500 hover:to-blue-500 transition-all shadow-lg shadow-purple-500/25 disabled:opacity-50"
                >
                    {isCreating ? (
                        <><Loader2 className="w-4 h-4 animate-spin" /> Creating…</>
                    ) : (
                        <>{step === 3 ? 'Create Workspace' : 'Next'} <ArrowRight className="w-4 h-4" /></>
                    )}
                </button>
            </div>
        </div>
    );
}
