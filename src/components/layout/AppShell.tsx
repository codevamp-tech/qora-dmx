'use client';

import { useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { Toaster } from 'sonner';
import { useWorkspaceStore } from '@/lib/store/workspace-store';

export function AppShell({ children }: { children: React.ReactNode }) {
    const { initializeStore, isInitialized } = useWorkspaceStore();

    useEffect(() => {
        initializeStore();
    }, [initializeStore]);

    if (!isInitialized) {
        return (
            <div className="min-h-screen bg-[var(--background)] flex items-center justify-center">
                <div className="w-10 h-10 border-4 border-white/[0.05] border-t-purple-500 rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[var(--background)]">
            <Sidebar />
            <div className="ml-[260px] transition-all duration-300">
                <Header />
                <main className="p-6 min-h-[calc(100vh-64px)]">
                    {children}
                </main>
            </div>
            <Toaster
                position="bottom-right"
                theme="dark"
                toastOptions={{
                    style: {
                        background: 'var(--card)',
                        border: '1px solid var(--border)',
                        color: 'var(--foreground)',
                    },
                }}
            />
        </div>
    );
}
