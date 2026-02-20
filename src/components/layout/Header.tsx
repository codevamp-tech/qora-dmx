'use client';

import { Bell, Search, ChevronDown, Plus } from 'lucide-react';
import { useWorkspaceStore } from '@/lib/store/workspace-store';
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';

export function Header() {
    const { activeWorkspace, workspaces, setActiveWorkspace } = useWorkspaceStore();
    const [showWorkspaceMenu, setShowWorkspaceMenu] = useState(false);
    const [showSearch, setShowSearch] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const router = useRouter();

    useEffect(() => {
        function handleClickOutside(e: MouseEvent) {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setShowWorkspaceMenu(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <header className="h-16 border-b border-white/[0.06] glass flex items-center justify-between px-6 sticky top-0 z-30">
            {/* Workspace Selector */}
            <div className="relative" ref={menuRef}>
                <button
                    onClick={() => setShowWorkspaceMenu(!showWorkspaceMenu)}
                    className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/[0.05] transition-colors"
                >
                    {activeWorkspace?.brand?.logo ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={activeWorkspace.brand.logo} alt="Logo" className="w-8 h-8 rounded-lg object-contain bg-white/[0.05]" />
                    ) : (
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-white font-bold text-sm">
                            {activeWorkspace?.businessName?.charAt(0) || 'Q'}
                        </div>
                    )}
                    <div className="text-left">
                        <p className="text-sm font-semibold text-white">{activeWorkspace?.businessName || 'Select Workspace'}</p>
                        <p className="text-[11px] text-[var(--foreground-subtle)] capitalize">{activeWorkspace?.vertical || 'No workspace'}</p>
                    </div>
                    <ChevronDown className="w-4 h-4 text-[var(--foreground-muted)]" />
                </button>

                <AnimatePresence>
                    {showWorkspaceMenu && (
                        <motion.div
                            initial={{ opacity: 0, y: -8, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -8, scale: 0.95 }}
                            transition={{ duration: 0.15 }}
                            className="absolute left-0 top-full mt-2 w-72 rounded-xl glass border border-white/[0.08] shadow-2xl overflow-hidden"
                        >
                            <div className="p-2">
                                {workspaces.map((ws) => (
                                    <button
                                        key={ws.id}
                                        onClick={() => { setActiveWorkspace(ws); setShowWorkspaceMenu(false); }}
                                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors ${activeWorkspace?.id === ws.id
                                            ? 'bg-purple-500/15 border border-purple-500/20'
                                            : 'hover:bg-white/[0.05]'
                                            }`}
                                    >
                                        {ws.brand?.logo ? (
                                            /* eslint-disable-next-line @next/next/no-img-element */
                                            <img src={ws.brand.logo} alt="Logo" className="w-8 h-8 rounded-lg object-contain bg-white/[0.05] flex-shrink-0" />
                                        ) : (
                                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-white font-bold text-xs flex-shrink-0">
                                                {ws.businessName.charAt(0)}
                                            </div>
                                        )}
                                        <div className="min-w-0">
                                            <p className="text-sm font-medium text-white truncate">{ws.businessName}</p>
                                            <p className="text-[11px] text-[var(--foreground-subtle)] capitalize">{ws.vertical}</p>
                                        </div>
                                    </button>
                                ))}
                            </div>
                            <div className="border-t border-white/[0.06] p-2">
                                <button
                                    onClick={() => { router.push('/onboarding'); setShowWorkspaceMenu(false); }}
                                    className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm text-purple-400 hover:bg-purple-500/10 transition-colors"
                                >
                                    <Plus className="w-4 h-4" />
                                    New Workspace
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-2">
                {/* Search */}
                <AnimatePresence>
                    {showSearch && (
                        <motion.div
                            initial={{ width: 0, opacity: 0 }}
                            animate={{ width: 240, opacity: 1 }}
                            exit={{ width: 0, opacity: 0 }}
                            className="overflow-hidden"
                        >
                            <input
                                autoFocus
                                placeholder="Search content..."
                                className="w-full bg-white/[0.05] border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-white placeholder:text-[var(--foreground-subtle)] focus:outline-none focus:border-purple-500/50"
                                onBlur={() => setShowSearch(false)}
                            />
                        </motion.div>
                    )}
                </AnimatePresence>
                <button
                    onClick={() => setShowSearch(!showSearch)}
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--foreground-muted)] hover:text-white hover:bg-white/[0.05] transition-colors"
                >
                    <Search className="w-[18px] h-[18px]" />
                </button>

                {/* Notifications */}
                <button className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--foreground-muted)] hover:text-white hover:bg-white/[0.05] transition-colors relative">
                    <Bell className="w-[18px] h-[18px]" />
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-purple-500 rounded-full" />
                </button>

                {/* Avatar */}
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center text-white text-sm font-bold cursor-pointer ml-1">
                    A
                </div>
            </div>
        </header>
    );
}
