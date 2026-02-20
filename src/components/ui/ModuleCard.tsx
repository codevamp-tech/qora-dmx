'use client';

import { motion } from 'framer-motion';
import { type LucideIcon, ArrowRight } from 'lucide-react';
import Link from 'next/link';

interface ModuleCardProps {
    title: string;
    description: string;
    icon: LucideIcon;
    href: string;
    gradient?: string;
    comingSoon?: boolean;
}

export function ModuleCard({ title, description, icon: Icon, href, gradient, comingSoon }: ModuleCardProps) {
    const defaultGradient = 'from-purple-500/20 to-blue-500/20';

    return (
        <Link href={comingSoon ? '#' : href}>
            <motion.div
                whileHover={{ y: -3, scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                className={`relative card-glass p-5 group cursor-pointer overflow-hidden ${comingSoon ? 'opacity-60' : ''}`}
            >
                {/* Gradient overlay on hover */}
                <div className={`absolute inset-0 bg-gradient-to-br ${gradient || defaultGradient} opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-[var(--radius)]`} />

                <div className="relative z-10">
                    <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${gradient || defaultGradient} flex items-center justify-center mb-4`}>
                        <Icon className="w-5 h-5 text-white" />
                    </div>

                    <h3 className="text-sm font-semibold text-white mb-1 flex items-center gap-2">
                        {title}
                        {comingSoon && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-400 border border-purple-500/20">
                                Soon
                            </span>
                        )}
                    </h3>
                    <p className="text-xs text-[var(--foreground-muted)] leading-relaxed line-clamp-2">
                        {description}
                    </p>

                    {!comingSoon && (
                        <div className="flex items-center gap-1 mt-3 text-xs text-purple-400 opacity-0 group-hover:opacity-100 transition-opacity">
                            <span>Open</span>
                            <ArrowRight className="w-3 h-3" />
                        </div>
                    )}
                </div>
            </motion.div>
        </Link>
    );
}
