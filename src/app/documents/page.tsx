'use client';

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FolderOpen, Upload, Search, Trash2, RefreshCw, FileText, File, ChevronRight, Link as LinkIcon, Plus, Loader2 } from 'lucide-react';
import { useWorkspaceStore } from '@/lib/store/workspace-store';
import { formatFileSize } from '@/lib/utils';
import { DocumentCategory, KnowledgeDocument } from '@/types';
import { format } from 'date-fns';

const categories: { id: DocumentCategory; label: string; color: string }[] = [
    { id: 'offers', label: 'Offers', color: 'bg-green-500/15 text-green-400 border-green-500/20' },
    { id: 'policies', label: 'Policies', color: 'bg-blue-500/15 text-blue-400 border-blue-500/20' },
    { id: 'faqs', label: 'FAQs', color: 'bg-purple-500/15 text-purple-400 border-purple-500/20' },
    { id: 'product_data', label: 'Product Data', color: 'bg-orange-500/15 text-orange-400 border-orange-500/20' },
    { id: 'general', label: 'General', color: 'bg-gray-500/15 text-gray-400 border-gray-500/20' },
];

const statusIndicator: Record<string, string> = {
    uploading: 'bg-yellow-500 animate-pulse',
    processing: 'bg-blue-500 animate-pulse',
    indexed: 'bg-green-500',
    error: 'bg-red-500',
};

const statusLabel: Record<string, string> = {
    uploading: 'Uploading…',
    processing: 'Indexing…',
    indexed: 'Indexed',
    error: 'Error',
};

export default function DocumentsPage() {
    const { activeWorkspace, addLocalDocument, removeLocalDocument, removeDocument } = useWorkspaceStore();
    const [searchQuery, setSearchQuery] = useState('');
    const [filterCategory, setFilterCategory] = useState<DocumentCategory | 'all'>('all');
    const [isDragging, setIsDragging] = useState(false);
    const [urlInput, setUrlInput] = useState('');
    const [isAddingUrl, setIsAddingUrl] = useState(false);
    const [uploadingFiles, setUploadingFiles] = useState<Set<string>>(new Set());

    const documents = activeWorkspace?.documents || [];
    const filteredDocs = documents.filter(doc => {
        const matchesSearch = doc.name.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesCategory = filterCategory === 'all' || doc.category === filterCategory;
        return matchesSearch && matchesCategory;
    });

    const handleFileUpload = async (files: File[]) => {
        if (!activeWorkspace) return;

        for (const file of files) {
            const tempId = `uploading-${Math.random().toString(36).substring(7)}`;
            setUploadingFiles(prev => new Set(prev).add(tempId));

            // Optimistically add the document in "processing" state
            addLocalDocument(activeWorkspace.id, {
                id: tempId,
                name: file.name,
                type: file.type,
                size: file.size,
                url: undefined,
                category: 'general',
                tags: [`tempId:${tempId}`],
                status: 'uploading',
                uploadedAt: new Date(),
            });

            try {
                const formData = new FormData();
                formData.append('file', file);
                formData.append('workspaceId', activeWorkspace.id);

                const response = await fetch('/api/documents/upload', {
                    method: 'POST',
                    body: formData,
                });

                if (!response.ok) {
                    const err = await response.json().catch(() => ({}));
                    throw new Error(err.error || 'Upload failed');
                }

                const data = await response.json();

                // Replace optimistic record with the real one from DB
                removeLocalDocument(activeWorkspace.id, tempId);
                if (data.document) {
                    addLocalDocument(activeWorkspace.id, {
                        ...data.document,
                        uploadedAt: new Date(data.document.uploaded_at),
                    });
                }
            } catch (error) {
                removeLocalDocument(activeWorkspace.id, tempId);
                console.error(`Error uploading ${file.name}:`, error);
            } finally {
                setUploadingFiles(prev => {
                    const next = new Set(prev);
                    next.delete(tempId);
                    return next;
                });
            }
        }
    };

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault(); setIsDragging(false);
        const files = Array.from(e.dataTransfer.files);
        handleFileUpload(files);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeWorkspace, addLocalDocument, removeLocalDocument]);

    const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files) return;
        const files = Array.from(e.target.files);
        handleFileUpload(files);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeWorkspace, addLocalDocument, removeLocalDocument]);

    const handleAddUrl = useCallback(async () => {
        if (!activeWorkspace || !urlInput.trim() || isAddingUrl) return;

        // Basic URL validation
        try {
            const parsed = new URL(urlInput.trim());
            if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('bad protocol');
        } catch {
            return; // Invalid URL — silently ignore (could add a toast)
        }

        setIsAddingUrl(true);

        try {
            const response = await fetch('/api/documents/add-url', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url: urlInput.trim(), workspaceId: activeWorkspace.id }),
            });

            if (!response.ok) throw new Error('Failed to add URL');

            const data = await response.json();

            // Add the returned document into local store
            if (data.document) {
                addLocalDocument(activeWorkspace.id, {
                    ...data.document,
                    uploadedAt: new Date(data.document.uploaded_at),
                });
            }

            setUrlInput('');
        } catch (error) {
            console.error('Error adding URL:', error);
        } finally {
            setIsAddingUrl(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeWorkspace, urlInput, isAddingUrl, addLocalDocument]);

    return (
        <div className="max-w-6xl space-y-6">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-1">
                <div className="flex items-center gap-2 text-sm text-[var(--foreground-muted)]">
                    <FolderOpen className="w-4 h-4" /><span>Manage</span><ChevronRight className="w-3 h-3" /><span className="text-white">Documents</span>
                </div>
                <h1 className="text-2xl font-bold text-white">Knowledge Base</h1>
                <p className="text-sm text-[var(--foreground-muted)]">Upload files or add URLs — all indexed into your workspace knowledge base</p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Upload Drop Zone */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
                    className={`border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer flex flex-col items-center justify-center ${isDragging ? 'border-purple-500 bg-purple-500/10' : 'border-white/[0.1] hover:border-white/[0.2] hover:bg-white/[0.02]'}`}
                    onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    onClick={() => document.getElementById('file-input')?.click()}
                >
                    <Upload className="w-8 h-8 text-[var(--foreground-subtle)] mx-auto mb-2" />
                    <p className="text-sm text-[var(--foreground-muted)]">Drop files or click to upload</p>
                    <p className="text-xs text-[var(--foreground-subtle)] mt-1">PDF, DOCX, TXT — indexed via Gemini File Search</p>
                    <input id="file-input" type="file" multiple accept=".pdf,.docx,.txt,.doc" className="hidden" onChange={handleFileInput} />
                </motion.div>

                {/* URL Input */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
                    className="border border-white/[0.1] rounded-xl p-6 bg-white/[0.02] flex flex-col justify-center gap-3"
                >
                    <div className="flex items-center gap-2 mb-1">
                        <LinkIcon className="w-5 h-5 text-purple-400" />
                        <h3 className="text-sm font-medium text-white">Add Website URL</h3>
                    </div>
                    <p className="text-xs text-[var(--foreground-muted)] mb-2">Content is fetched and indexed into your File Search Store — no live fetching at query time.</p>
                    <div className="flex gap-2">
                        <input
                            type="url"
                            value={urlInput}
                            onChange={(e) => setUrlInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleAddUrl()}
                            placeholder="https://example.com"
                            disabled={isAddingUrl}
                            className="flex-1 bg-[var(--card)] border border-white/[0.06] rounded-xl px-4 py-2 text-sm text-white placeholder:text-[var(--foreground-subtle)] focus:outline-none focus:border-purple-500/50 disabled:opacity-50"
                        />
                        <button
                            onClick={handleAddUrl}
                            disabled={!urlInput.trim() || isAddingUrl}
                            className="w-10 h-10 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 text-white flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed hover:from-purple-500 hover:to-blue-500 transition-all flex-shrink-0"
                        >
                            {isAddingUrl ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                        </button>
                    </div>
                </motion.div>
            </div>

            {/* Search & Filter */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--foreground-subtle)]" />
                    <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search documents..." className="w-full bg-[var(--card)] border border-white/[0.06] rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-[var(--foreground-subtle)] focus:outline-none focus:border-purple-500/50" />
                </div>
                <div className="flex gap-2 flex-wrap">
                    <button onClick={() => setFilterCategory('all')} className={`px-3 py-2 rounded-lg text-xs font-medium transition-all ${filterCategory === 'all' ? 'bg-white/[0.1] text-white' : 'bg-white/[0.03] text-[var(--foreground-muted)] hover:bg-white/[0.06]'}`}>All</button>
                    {categories.map(cat => (
                        <button key={cat.id} onClick={() => setFilterCategory(cat.id)} className={`px-3 py-2 rounded-lg text-xs font-medium border transition-all ${filterCategory === cat.id ? cat.color : 'bg-white/[0.03] text-[var(--foreground-muted)] hover:bg-white/[0.06] border-white/[0.06]'}`}>{cat.label}</button>
                    ))}
                </div>
            </motion.div>

            {/* Document List */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="space-y-2">
                {filteredDocs.length === 0 ? (
                    <div className="flex flex-col items-center py-12 text-center">
                        <FileText className="w-12 h-12 text-[var(--foreground-subtle)] mb-3" />
                        <p className="text-sm text-[var(--foreground-muted)]">No documents yet</p>
                        <p className="text-xs text-[var(--foreground-subtle)] mt-1">Upload a file or add a URL above to start building your knowledge base</p>
                    </div>
                ) : (
                    <AnimatePresence>
                        {filteredDocs.map((doc, i) => (
                            <motion.div
                                key={doc.id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                transition={{ delay: i * 0.03 }}
                                className="card-glass p-4 flex items-center gap-4"
                            >
                                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center flex-shrink-0">
                                    {doc.type === 'url' ? (
                                        <LinkIcon className="w-5 h-5 text-purple-400" />
                                    ) : (
                                        <File className="w-5 h-5 text-purple-400" />
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-white truncate">{doc.name}</p>
                                    <div className="flex items-center gap-3 mt-1">
                                        <span className="text-xs text-[var(--foreground-subtle)]">
                                            {doc.type === 'url' ? 'URL (Indexed)' : formatFileSize(doc.size)}
                                        </span>
                                        <span className="text-xs text-[var(--foreground-subtle)]">{format(new Date(doc.uploadedAt), 'MMM d, yyyy')}</span>
                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${categories.find(c => c.id === doc.category)?.color || ''}`}>
                                            {doc.category}
                                        </span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="flex items-center gap-1.5">
                                        <div className={`w-2 h-2 rounded-full ${statusIndicator[doc.status] ?? 'bg-gray-500'}`} />
                                        <span className="text-xs text-[var(--foreground-muted)] capitalize">{statusLabel[doc.status] ?? doc.status}</span>
                                    </div>
                                    <button className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--foreground-subtle)] hover:text-blue-400 hover:bg-blue-500/10 transition-colors" title="Re-index">
                                        <RefreshCw className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => activeWorkspace && removeDocument(activeWorkspace.id, doc.id)} className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--foreground-subtle)] hover:text-red-400 hover:bg-red-500/10 transition-colors" title="Delete">
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                )}
            </motion.div>
        </div>
    );
}
