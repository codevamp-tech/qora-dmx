'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Archive, Search, FileText, ChevronRight, Trash2, ExternalLink, Loader2, RefreshCw } from 'lucide-react';
import { useWorkspaceStore } from '@/lib/store/workspace-store';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';

interface Draft {
    id: string;
    title: string;
    content: string;
    type: string;
    created_at: string;
    updated_at: string;
}

export default function DraftsDashboard() {
    const { activeWorkspace } = useWorkspaceStore();
    const [drafts, setDrafts] = useState<Draft[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const router = useRouter();

    const fetchDrafts = async () => {
        if (!activeWorkspace) {
            setDrafts([]);
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        try {
            const response = await fetch(`/api/drafts?workspaceId=${activeWorkspace.id}`);
            if (!response.ok) throw new Error('Failed to fetch drafts');
            const data = await response.json();
            setDrafts(data.drafts || []);
        } catch (error) {
            console.error(error);
            toast.error('Failed to load drafts');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchDrafts();
    }, [activeWorkspace]);

    const handleDelete = async (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (!confirm('Are you sure you want to delete this draft?')) return;

        try {
            const response = await fetch(`/api/drafts/${id}`, {
                method: 'DELETE',
            });
            if (!response.ok) throw new Error('Failed to delete draft');

            toast.success('Draft deleted');
            setDrafts(drafts.filter(d => d.id !== id));
        } catch (error) {
            console.error(error);
            toast.error('Failed to delete draft');
        }
    };

    const filteredDrafts = drafts.filter(draft =>
        draft.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        draft.type.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return new Intl.DateTimeFormat('en-US', {
            month: 'short', day: 'numeric', year: 'numeric',
            hour: 'numeric', minute: 'numeric'
        }).format(date);
    };

    return (
        <div className="max-w-7xl mx-auto space-y-6">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm text-[var(--foreground-muted)]">
                        <Archive className="w-4 h-4" /><span>Content Suite</span><ChevronRight className="w-3 h-3" /><span className="text-white">Saved Drafts</span>
                    </div>
                    <h1 className="text-2xl font-bold text-white">Saved Drafts</h1>
                    <p className="text-sm text-[var(--foreground-muted)]">Manage your generated content drafts for the current workspace</p>
                </div>
                <div className="flex gap-3 items-center">
                    <button onClick={fetchDrafts} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-white text-sm font-medium transition-colors border border-white/[0.05]">
                        <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                        Refresh
                    </button>
                </div>
            </motion.div>

            <div className="max-w-4xl mx-auto">
                <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                    <div className="relative">
                        <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-[var(--foreground-muted)]" />
                        <input
                            type="text"
                            placeholder="Search drafts by title or type..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full h-12 bg-white/[0.03] border border-white/[0.06] rounded-xl pl-12 pr-4 text-sm text-white placeholder:text-[var(--foreground-subtle)] focus:outline-none focus:border-blue-500/50 transition-colors"
                        />
                    </div>

                    <div className="card-glass p-1 h-[calc(100vh-280px)] overflow-y-auto custom-scrollbar">
                        {isLoading ? (
                            <div className="h-full flex items-center justify-center">
                                <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
                            </div>
                        ) : filteredDrafts.length > 0 ? (
                            <div className="space-y-1 p-3">
                                {filteredDrafts.map((draft) => (
                                    <div
                                        key={draft.id}
                                        onClick={() => router.push(`/content/${draft.type}?draftId=${draft.id}`)}
                                        className={`p-4 rounded-xl cursor-pointer transition-all border flex items-start gap-4 bg-white/[0.02] border-white/[0.05] hover:bg-white/[0.06]`}
                                    >
                                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500/20 to-purple-500/20 flex items-center justify-center shrink-0">
                                            <FileText className="w-5 h-5 text-blue-400" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h3 className="text-sm font-semibold text-white truncate pr-4">{draft.title}</h3>
                                            <div className="flex items-center gap-3 mt-1.5 text-xs text-[var(--foreground-muted)]">
                                                <span className="capitalize px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/[0.1]">{draft.type}</span>
                                                <span>{formatDate(draft.updated_at)}</span>
                                            </div>
                                        </div>
                                        <button
                                            onClick={(e) => handleDelete(draft.id, e)}
                                            className="p-2 shrink-0 rounded-lg text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                                            style={{ opacity: 1 }} // kept fully visible for ease of use
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center text-center p-6">
                                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-white/5 to-white/10 flex items-center justify-center mb-4">
                                    <Archive className="w-8 h-8 text-[var(--foreground-muted)]" />
                                </div>
                                <h3 className="text-sm font-medium text-white mb-1">No drafts found</h3>
                                <p className="text-xs text-[var(--foreground-subtle)] max-w-xs mx-auto">
                                    {searchQuery ? "No drafts match your search." : "You haven't saved any drafts in this workspace yet. Generate content and click 'Save Draft' to see them here."}
                                </p>
                            </div>
                        )}
                    </div>
                </motion.div>
            </div>
        </div>
    );
}
