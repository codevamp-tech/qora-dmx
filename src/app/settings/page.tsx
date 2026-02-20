'use client';

import { motion } from 'framer-motion';
import { Settings, ChevronRight, User, Palette, Shield, Key, Bell, Database } from 'lucide-react';
import { useWorkspaceStore } from '@/lib/store/workspace-store';

export default function SettingsPage() {
    const { activeWorkspace } = useWorkspaceStore();

    const settingSections = [
        {
            title: 'Profile',
            icon: User,
            items: [
                { label: 'Display Name', value: 'Admin User', type: 'text' },
                { label: 'Email', value: 'admin@Qora.ai', type: 'text' },
            ],
        },
        {
            title: 'Workspace',
            icon: Database,
            items: [
                { label: 'Business Name', value: activeWorkspace?.businessName || '', type: 'text' },
                { label: 'Vertical', value: activeWorkspace?.vertical || '', type: 'text' },
                { label: 'Brand Voice', value: activeWorkspace?.brand.voice || '', type: 'textarea' },
            ],
        },
        {
            title: 'API Configuration',
            icon: Key,
            items: [
                { label: 'Google API Key', value: '••••••••••••', type: 'password' },
                { label: 'AI Model', value: 'gemini-2.0-flash', type: 'text' },
            ],
        },
        {
            title: 'Appearance',
            icon: Palette,
            items: [
                { label: 'Theme', value: 'Dark (Default)', type: 'text' },
                { label: 'Primary Color', value: activeWorkspace?.brand.colors.primary || '#7c3aed', type: 'color' },
            ],
        },
    ];

    return (
        <div className="max-w-3xl space-y-6">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-1">
                <div className="flex items-center gap-2 text-sm text-[var(--foreground-muted)]">
                    <Settings className="w-4 h-4" /><span>Manage</span><ChevronRight className="w-3 h-3" /><span className="text-white">Settings</span>
                </div>
                <h1 className="text-2xl font-bold text-white">Settings</h1>
                <p className="text-sm text-[var(--foreground-muted)]">Configure your workspace and preferences</p>
            </motion.div>

            {settingSections.map((section, i) => (
                <motion.div
                    key={section.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="card-glass p-6 space-y-5"
                >
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center">
                            <section.icon className="w-4 h-4 text-purple-400" />
                        </div>
                        <h2 className="text-base font-semibold text-white">{section.title}</h2>
                    </div>

                    <div className="space-y-4 pl-12">
                        {section.items.map(item => (
                            <div key={item.label} className="flex items-center gap-4">
                                <label className="text-sm text-[var(--foreground-muted)] w-36 flex-shrink-0">{item.label}</label>
                                {item.type === 'textarea' ? (
                                    <textarea defaultValue={item.value} className="flex-1 bg-white/[0.03] border border-white/[0.06] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-purple-500/50 resize-none h-20" />
                                ) : item.type === 'color' ? (
                                    <div className="flex items-center gap-2">
                                        <input type="color" defaultValue={item.value} className="w-8 h-8 rounded border-0 cursor-pointer" />
                                        <input defaultValue={item.value} className="w-28 bg-white/[0.03] border border-white/[0.06] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-purple-500/50" />
                                    </div>
                                ) : (
                                    <input type={item.type} defaultValue={item.value} className="flex-1 bg-white/[0.03] border border-white/[0.06] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-purple-500/50" />
                                )}
                            </div>
                        ))}
                    </div>
                </motion.div>
            ))}

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
                <button className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 text-white font-semibold text-sm hover:from-purple-500 hover:to-blue-500 transition-all shadow-lg shadow-purple-500/25">
                    Save Changes
                </button>
            </motion.div>
        </div>
    );
}
