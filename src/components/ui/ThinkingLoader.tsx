'use client';

import { motion } from 'framer-motion';

export function ThinkingLoader({ text = 'AI is thinking' }: { text?: string }) {
    return (
        <div className="flex items-center gap-3 py-4">
            <div className="flex gap-1.5">
                {[0, 1, 2].map((i) => (
                    <motion.div
                        key={i}
                        className="w-2 h-2 rounded-full bg-purple-500"
                        animate={{
                            scale: [0.8, 1.2, 0.8],
                            opacity: [0.3, 1, 0.3],
                        }}
                        transition={{
                            duration: 1.2,
                            repeat: Infinity,
                            delay: i * 0.2,
                        }}
                    />
                ))}
            </div>
            <span className="text-sm text-[var(--foreground-muted)] animate-pulse">{text}...</span>
        </div>
    );
}

export function SkeletonBlock({ className = '' }: { className?: string }) {
    return <div className={`skeleton ${className}`} />;
}

export function SkeletonCard() {
    return (
        <div className="card-glass p-5 space-y-4">
            <SkeletonBlock className="h-4 w-3/4" />
            <SkeletonBlock className="h-3 w-full" />
            <SkeletonBlock className="h-3 w-5/6" />
            <SkeletonBlock className="h-3 w-4/6" />
            <div className="flex gap-2 pt-2">
                <SkeletonBlock className="h-8 w-20 rounded-lg" />
                <SkeletonBlock className="h-8 w-20 rounded-lg" />
            </div>
        </div>
    );
}

export function SkeletonList({ rows = 5 }: { rows?: number }) {
    return (
        <div className="space-y-3">
            {Array.from({ length: rows }).map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                    <SkeletonBlock className="h-10 w-10 rounded-lg" />
                    <div className="flex-1 space-y-2">
                        <SkeletonBlock className="h-3 w-2/3" />
                        <SkeletonBlock className="h-2 w-1/3" />
                    </div>
                </div>
            ))}
        </div>
    );
}
