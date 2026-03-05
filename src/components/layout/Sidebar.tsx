'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    LayoutDashboard, Megaphone, Share2, FileText, Mail, Globe,
    RefreshCw, Calendar, ShieldCheck, MessageSquare, Image, FolderOpen,
    Settings, ChevronLeft, ChevronRight, Sparkles, Zap, Archive
} from 'lucide-react';
import { cn } from '@/lib/utils';

const navGroups = [
    {
        label: 'Dashboard',
        items: [
            { name: 'Overview', href: '/', icon: LayoutDashboard },
        ],
    },
    {
        label: 'Content Suite',
        items: [
            { name: 'Ad Creator', href: '/content/ads', icon: Megaphone },
            { name: 'Social Media', href: '/content/social', icon: Share2 },
            { name: 'Blog & SEO', href: '/content/blog', icon: FileText },
            { name: 'Email Campaigns', href: '/content/email', icon: Mail },
            { name: 'Email Landing', href: '/content/email-landing', icon: Mail },
            { name: 'Website Landing Pages', href: '/content/website-landing', icon: Globe },
            { name: 'Content Rewriter', href: '/content/rewriter', icon: RefreshCw },
            { name: 'Content Calendar', href: '/content/calendar', icon: Calendar },
            { name: 'Compliance Check', href: '/content/compliance', icon: ShieldCheck },
            { name: 'Saved Drafts', href: '/content/drafts', icon: Archive },
        ],
    },
    {
        label: 'AI Tools',
        items: [
            { name: 'AI Chat', href: '/chat', icon: MessageSquare },
            { name: 'Image Generator', href: '/content/images', icon: Image },
        ],
    },
    {
        label: 'Manage',
        items: [
            { name: 'Documents', href: '/documents', icon: FolderOpen },
            { name: 'Settings', href: '/settings', icon: Settings },
        ],
    },
];

export function Sidebar() {
    const pathname = usePathname();
    const [collapsed, setCollapsed] = useState(false);

    return (
        <motion.aside
            className={cn(
                'fixed left-0 top-0 bottom-0 z-40 flex flex-col glass border-r border-white/[0.06]',
                'transition-all duration-300 ease-in-out'
            )}
            animate={{ width: collapsed ? 72 : 260 }}
        >
            {/* Logo */}
            <div className="flex items-center gap-3 px-4 h-16 border-b border-white/[0.06]">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-500 via-blue-500 to-cyan-500 flex items-center justify-center flex-shrink-0">
                    <Zap className="w-5 h-5 text-white" />
                </div>
                <AnimatePresence>
                    {!collapsed && (
                        <motion.div
                            initial={{ opacity: 0, width: 0 }}
                            animate={{ opacity: 1, width: 'auto' }}
                            exit={{ opacity: 0, width: 0 }}
                            className="overflow-hidden"
                        >
                            <h1 className="text-lg font-bold gradient-text whitespace-nowrap">Qora.ai</h1>
                            <p className="text-[10px] text-[var(--foreground-subtle)] whitespace-nowrap">Traffic OS</p>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
                {navGroups.map((group) => (
                    <div key={group.label}>
                        <AnimatePresence>
                            {!collapsed && (
                                <motion.p
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="text-[10px] uppercase tracking-widest text-[var(--foreground-subtle)] font-semibold px-3 mb-2"
                                >
                                    {group.label}
                                </motion.p>
                            )}
                        </AnimatePresence>
                        <div className="space-y-1">
                            {group.items.map((item) => {
                                const isActive = pathname === item.href;
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        className={cn(
                                            'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200',
                                            'hover:bg-white/[0.05]',
                                            isActive
                                                ? 'bg-gradient-to-r from-purple-500/15 to-blue-500/15 text-white border border-purple-500/20'
                                                : 'text-[var(--foreground-muted)] hover:text-white'
                                        )}
                                        title={collapsed ? item.name : undefined}
                                    >
                                        <item.icon className={cn('w-[18px] h-[18px] flex-shrink-0', isActive && 'text-purple-400')} />
                                        <AnimatePresence>
                                            {!collapsed && (
                                                <motion.span
                                                    initial={{ opacity: 0, width: 0 }}
                                                    animate={{ opacity: 1, width: 'auto' }}
                                                    exit={{ opacity: 0, width: 0 }}
                                                    className="whitespace-nowrap overflow-hidden"
                                                >
                                                    {item.name}
                                                </motion.span>
                                            )}
                                        </AnimatePresence>
                                        {isActive && !collapsed && (
                                            <Sparkles className="w-3 h-3 text-purple-400 ml-auto" />
                                        )}
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </nav>

            {/* Collapse Toggle */}
            <button
                onClick={() => setCollapsed(!collapsed)}
                className="flex items-center justify-center h-12 border-t border-white/[0.06] text-[var(--foreground-muted)] hover:text-white hover:bg-white/[0.05] transition-colors"
            >
                {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
        </motion.aside>
    );
}
