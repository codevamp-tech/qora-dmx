'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, ChevronRight, User as UserIcon, Palette, Shield, Key, Bell, Database, Save, Loader2, Pipette } from 'lucide-react';
import { useWorkspaceStore } from '@/lib/store/workspace-store';
import { VerticalType } from '@/types';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/browser';
import { User } from '@supabase/supabase-js';

type TabId = 'user' | 'general' | 'brand' | 'api' | 'appearance';

const tabs: { id: TabId; label: string; icon: any }[] = [
    { id: 'user', label: 'User Profile', icon: UserIcon },
    { id: 'general', label: 'Workspace', icon: Database },
    { id: 'brand', label: 'Brand & Voice', icon: Palette },
    { id: 'api', label: 'API Keys', icon: Key },
    { id: 'appearance', label: 'Appearance', icon: Settings },
];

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

export default function SettingsPage() {
    const { activeWorkspace, updateWorkspace } = useWorkspaceStore();
    const [activeTab, setActiveTab] = useState<TabId>('user');
    const [isSaving, setIsSaving] = useState(false);
    const supabase = createClient();

    // User State
    const [user, setUser] = useState<User | null>(null);
    const [displayName, setDisplayName] = useState('');
    const [email, setEmail] = useState('');

    // Form State
    const [businessName, setBusinessName] = useState('');
    const [vertical, setVertical] = useState<VerticalType>('education');
    const [targetAudience, setTargetAudience] = useState('');

    // Brand State
    const [brandName, setBrandName] = useState('');
    const [primaryColor, setPrimaryColor] = useState('#7c3aed');
    const [secondaryColor, setSecondaryColor] = useState('#3b82f6');
    const [accentColor, setAccentColor] = useState('#06b6d4');
    const [brandVoice, setBrandVoice] = useState('');
    const [toneRules, setToneRules] = useState('');
    const [restrictedClaims, setRestrictedClaims] = useState('');
    const [complianceNotes, setComplianceNotes] = useState('');

    // Load actual data when workspace changes
    useEffect(() => {
        // Fetch User
        supabase.auth.getUser().then(({ data }) => {
            if (data.user) {
                setUser(data.user);
                setDisplayName(data.user.user_metadata?.full_name || '');
                setEmail(data.user.email || '');
            }
        });

        if (activeWorkspace) {
            setBusinessName(activeWorkspace.businessName || '');
            setVertical(activeWorkspace.vertical || 'education');
            setTargetAudience(activeWorkspace.targetAudience || '');

            setBrandName(activeWorkspace.brand.name || '');
            setPrimaryColor(activeWorkspace.brand.colors.primary || '#7c3aed');
            setSecondaryColor(activeWorkspace.brand.colors.secondary || '#3b82f6');
            setAccentColor(activeWorkspace.brand.colors.accent || '#06b6d4');
            setBrandVoice(activeWorkspace.brand.voice || '');
            setToneRules(activeWorkspace.brand.toneRules.join('\n') || '');
            setRestrictedClaims(activeWorkspace.brand.restrictedClaims.join('\n') || '');
            setComplianceNotes(activeWorkspace.brand.complianceNotes || '');
        }
    }, [activeWorkspace, supabase.auth]);

    if (!activeWorkspace) {
        return <div className="p-8 text-center text-[var(--foreground-muted)]">Please select a workspace first.</div>;
    }

    const handleSave = async () => {
        setIsSaving(true);
        try {
            // Update User Profile metadata if on user tab or globally
            if (user && displayName !== user.user_metadata?.full_name) {
                await supabase.auth.updateUser({
                    data: { full_name: displayName }
                });
                await supabase.from('users').update({ display_name: displayName }).eq('id', user.id);
            }

            // Update Workspace
            updateWorkspace(activeWorkspace.id, {
                businessName,
                vertical,
                targetAudience,
                brand: {
                    ...activeWorkspace.brand,
                    name: brandName.trim() || businessName,
                    colors: { primary: primaryColor, secondary: secondaryColor, accent: accentColor },
                    voice: brandVoice,
                    toneRules: toneRules.split('\n').filter(Boolean),
                    restrictedClaims: restrictedClaims.split('\n').filter(Boolean),
                    complianceNotes: complianceNotes.trim(),
                },
            });
            toast.success('Settings saved successfully');
        } catch (error) {
            toast.error('Failed to save settings');
            console.error(error);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="max-w-4xl space-y-6 pb-20">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex items-start justify-between">
                <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm text-[var(--foreground-muted)] mb-2">
                        <Settings className="w-4 h-4" /><span>Manage</span><ChevronRight className="w-3 h-3" /><span className="text-white">Workspace Settings</span>
                    </div>
                    <h1 className="text-2xl font-bold text-white tracking-tight">Configuration</h1>
                    <p className="text-sm text-[var(--foreground-muted)]">Manage preferences and AI generation parameters for <span className="text-white font-medium">{activeWorkspace.businessName}</span>.</p>
                </div>

                <button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 text-white font-semibold text-sm hover:from-purple-500 hover:to-blue-500 transition-all shadow-lg shadow-purple-500/25 disabled:opacity-50"
                >
                    {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
            </motion.div>

            {/* Horizontal Tabs */}
            <div className="flex overflow-x-auto hide-scrollbar border-b border-white/[0.06] pb-px">
                {tabs.map((tab) => {
                    const isActive = activeTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center gap-2 px-6 py-3 text-sm font-medium transition-all relative whitespace-nowrap ${isActive ? 'text-white' : 'text-[var(--foreground-muted)] hover:text-[var(--foreground-subtle)] hover:bg-white/[0.02]'
                                }`}
                        >
                            <tab.icon className={`w-4 h-4 ${isActive ? 'text-purple-400' : ''}`} />
                            {tab.label}
                            {isActive && (
                                <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-purple-500 to-blue-500" />
                            )}
                        </button>
                    );
                })}
            </div>

            {/* Tab Content */}
            <div className="mt-8">
                <AnimatePresence mode="wait">
                    {/* User Tab */}
                    {activeTab === 'user' && (
                        <motion.div key="user" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-6">
                            <div className="card-glass p-8 space-y-6">
                                <h2 className="text-lg font-semibold text-white">Profile Details</h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-sm text-[var(--foreground-muted)] font-medium">Display Name</label>
                                        <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="w-full bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-purple-500/50 transition-colors" />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm text-[var(--foreground-muted)] font-medium">Email Address</label>
                                        <input value={email} disabled className="w-full bg-white/[0.02] border border-white/[0.06] rounded-xl px-4 py-3 text-sm text-white/50 cursor-not-allowed transition-colors" />
                                        <p className="text-xs text-[var(--foreground-subtle)] mt-1">To change your email, please contact support.</p>
                                    </div>
                                </div>
                            </div>

                            <div className="card-glass p-8 space-y-6">
                                <h2 className="text-lg font-semibold text-white">Security & Password</h2>
                                <div className="space-y-4 max-w-md">
                                    <div className="space-y-2">
                                        <label className="text-sm text-[var(--foreground-muted)] font-medium">Current Password</label>
                                        <input type="password" placeholder="••••••••" className="w-full bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-purple-500/50 transition-colors" />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm text-[var(--foreground-muted)] font-medium">New Password</label>
                                        <input type="password" placeholder="Enter new password" className="w-full bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-purple-500/50 transition-colors" />
                                    </div>
                                    <button className="px-4 py-2 mt-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-sm text-white font-medium transition-colors border border-white/[0.06]">
                                        Update Password
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {/* General Tab */}
                    {activeTab === 'general' && (
                        <motion.div key="general" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-6">
                            <div className="card-glass p-8 space-y-6">
                                <h2 className="text-lg font-semibold text-white">Business Details</h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-sm text-[var(--foreground-muted)] font-medium">Business Name</label>
                                        <input value={businessName} onChange={(e) => setBusinessName(e.target.value)} className="w-full bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-purple-500/50 transition-colors" />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm text-[var(--foreground-muted)] font-medium">Target Audience</label>
                                        <input value={targetAudience} onChange={(e) => setTargetAudience(e.target.value)} placeholder="e.g. Gen-Z Tech Enthusiasts" className="w-full bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-purple-500/50 transition-colors" />
                                    </div>
                                </div>
                                <div className="space-y-3 pt-2">
                                    <label className="text-sm text-[var(--foreground-muted)] font-medium">Industry Vertical</label>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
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

                    {/* Brand Tab */}
                    {activeTab === 'brand' && (
                        <motion.div key="brand" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-6">

                            <div className="card-glass p-8 space-y-8">
                                <div>
                                    <h2 className="text-lg font-semibold text-white mb-6">Brand Identity</h2>
                                    <div className="space-y-2 max-w-md">
                                        <label className="text-sm text-[var(--foreground-muted)] font-medium">Brand Name</label>
                                        <input value={brandName} onChange={(e) => setBrandName(e.target.value)} placeholder="If different from Business Name" className="w-full bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3 text-sm text-white placeholder:text-[var(--foreground-subtle)] focus:outline-none focus:border-purple-500/50 transition-colors" />
                                        <p className="text-xs text-[var(--foreground-subtle)] mt-1">Leave empty to use the Business Name</p>
                                    </div>
                                </div>

                                <div className="border-t border-white/[0.06] pt-8">
                                    <label className="text-sm text-white font-medium block mb-2">Brand Color Palette</label>
                                    <p className="text-xs text-[var(--foreground-subtle)] mb-5">Click on any color block below to update your custom colors used in UI generation.</p>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                                        {/* Primary */}
                                        <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-4">
                                            <p className="text-sm text-[var(--foreground-muted)] mb-3 font-medium">Primary</p>
                                            <div className="flex items-center gap-4">
                                                <div className="relative w-12 h-12 rounded-lg overflow-hidden border border-white/[0.1] shadow-inner flex-shrink-0 group">
                                                    <input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="absolute inset-[-10px] w-[calc(100%+20px)] h-[calc(100%+20px)] cursor-pointer" />
                                                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-0 group-hover:opacity-100 bg-black/20 transition-opacity">
                                                        <Pipette className="w-5 h-5 text-white drop-shadow-md" />
                                                    </div>
                                                </div>
                                                <input value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="w-full bg-transparent border-none text-base text-white focus:outline-none uppercase font-mono" />
                                            </div>
                                        </div>
                                        {/* Secondary */}
                                        <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-4">
                                            <p className="text-sm text-[var(--foreground-muted)] mb-3 font-medium">Secondary <span className="text-[10px] opacity-70 font-normal uppercase tracking-wider ml-1">(Optional)</span></p>
                                            <div className="flex items-center gap-4">
                                                <div className="relative w-12 h-12 rounded-lg overflow-hidden border border-white/[0.1] shadow-inner flex-shrink-0 group">
                                                    <input type="color" value={secondaryColor} onChange={(e) => setSecondaryColor(e.target.value)} className="absolute inset-[-10px] w-[calc(100%+20px)] h-[calc(100%+20px)] cursor-pointer" />
                                                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-0 group-hover:opacity-100 bg-black/20 transition-opacity">
                                                        <Pipette className="w-5 h-5 text-white drop-shadow-md" />
                                                    </div>
                                                </div>
                                                <input value={secondaryColor} onChange={(e) => setSecondaryColor(e.target.value)} className="w-full bg-transparent border-none text-base text-white focus:outline-none uppercase font-mono" />
                                            </div>
                                        </div>
                                        {/* Accent */}
                                        <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-4">
                                            <p className="text-sm text-[var(--foreground-muted)] mb-3 font-medium">Accent <span className="text-[10px] opacity-70 font-normal uppercase tracking-wider ml-1">(Optional)</span></p>
                                            <div className="flex items-center gap-4">
                                                <div className="relative w-12 h-12 rounded-lg overflow-hidden border border-white/[0.1] shadow-inner flex-shrink-0 group">
                                                    <input type="color" value={accentColor} onChange={(e) => setAccentColor(e.target.value)} className="absolute inset-[-10px] w-[calc(100%+20px)] h-[calc(100%+20px)] cursor-pointer" />
                                                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-0 group-hover:opacity-100 bg-black/20 transition-opacity">
                                                        <Pipette className="w-5 h-5 text-white drop-shadow-md" />
                                                    </div>
                                                </div>
                                                <input value={accentColor} onChange={(e) => setAccentColor(e.target.value)} className="w-full bg-transparent border-none text-base text-white focus:outline-none uppercase font-mono" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="card-glass p-8 space-y-6">
                                <h2 className="text-lg font-semibold text-white">Voice & Compliance</h2>
                                <div className="space-y-6">
                                    <div className="space-y-2">
                                        <label className="text-sm text-[var(--foreground-muted)] font-medium">Brand Voice Summary</label>
                                        <textarea value={brandVoice} onChange={(e) => setBrandVoice(e.target.value)} placeholder="e.g., Professional yet approachable. Data-driven with empathy..." className="w-full h-24 bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3 text-sm text-white placeholder:text-[var(--foreground-subtle)] focus:outline-none focus:border-purple-500/50 resize-none transition-colors" />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm text-[var(--foreground-muted)] font-medium">Tone Rules <span className="text-xs font-normal opacity-70 ml-2">(One per line)</span></label>
                                        <textarea value={toneRules} onChange={(e) => setToneRules(e.target.value)} placeholder="Use active voice&#10;Be specific with outcomes&#10;Avoid jargon" className="w-full h-28 bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3 text-sm text-white placeholder:text-[var(--foreground-subtle)] focus:outline-none focus:border-purple-500/50 resize-none transition-colors" />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm text-[var(--foreground-muted)] font-medium">Restricted Claims <span className="text-xs font-normal opacity-70 ml-2">(What AI should NEVER say)</span></label>
                                        <textarea value={restrictedClaims} onChange={(e) => setRestrictedClaims(e.target.value)} placeholder="e.g., Guaranteed ROI&#10;#1 Software in the world" className="w-full h-28 bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3 text-sm text-white placeholder:text-[var(--foreground-subtle)] focus:outline-none focus:border-purple-500/50 resize-none transition-colors" />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm text-[var(--foreground-muted)] font-medium">Compliance Notes & Disclaimers</label>
                                        <textarea value={complianceNotes} onChange={(e) => setComplianceNotes(e.target.value)} placeholder="e.g., Always include FDA disclaimer on diet products." className="w-full h-20 bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3 text-sm text-white placeholder:text-[var(--foreground-subtle)] focus:outline-none focus:border-purple-500/50 resize-none transition-colors" />
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {/* API Tab */}
                    {activeTab === 'api' && (
                        <motion.div key="api" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="card-glass p-8 space-y-6">
                            <h2 className="text-lg font-semibold text-white">Integrations & API Keys</h2>
                            <div className="space-y-4 max-w-xl">
                                <div className="space-y-2">
                                    <label className="text-sm text-[var(--foreground-muted)] font-medium">Google API Key</label>
                                    <div className="flex gap-2">
                                        <input type="password" value="••••••••••••••••" disabled className="flex-1 bg-white/[0.02] border border-white/[0.06] rounded-xl px-4 py-3 text-sm text-white/50 cursor-not-allowed" />
                                        <button className="px-4 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-sm text-white font-medium transition-colors border border-white/[0.06]">Update</button>
                                    </div>
                                    <p className="text-xs text-[var(--foreground-subtle)]">Required for Gemini 2.0 Flash generation capabilities.</p>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {/* Appearance Tab */}
                    {activeTab === 'appearance' && (
                        <motion.div key="appearance" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="card-glass p-8 space-y-6">
                            <h2 className="text-lg font-semibold text-white">UI Preferences</h2>
                            <div className="space-y-5">
                                <div className="space-y-3">
                                    <label className="text-sm text-[var(--foreground-muted)] font-medium">Dashboard Theme</label>
                                    <div className="flex gap-4">
                                        <div className="w-32 h-24 rounded-xl border-2 border-purple-500 bg-[var(--background)] flex items-center justify-center relative shadow-lg shadow-purple-500/10">
                                            <span className="text-sm font-medium text-white">Dark</span>
                                            <div className="absolute top-2 right-2 w-4 h-4 rounded-full bg-purple-500 flex items-center justify-center"><Check className="w-3 h-3 text-white" /></div>
                                        </div>
                                        <div className="w-32 h-24 rounded-xl border border-white/[0.06] bg-gray-100 flex items-center justify-center opacity-50 cursor-not-allowed">
                                            <span className="text-sm font-medium text-gray-900">Light (Soon)</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}

const Check = ({ className }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <polyline points="20 6 9 17 4 12"></polyline>
    </svg>
);
