'use client';

import { useState, useRef, useEffect } from 'react';
import { Download, FileText, File, FileCode } from 'lucide-react';
import { toast } from 'sonner';
import { exportToDocx, exportToMarkdown, exportToPdf } from '@/lib/exportUtils';
import { AnimatePresence, motion } from 'framer-motion';

interface ExportMenuProps {
    content: string;
    filename?: string;
    targetRef?: React.RefObject<HTMLElement | null>;
}

export function ExportMenu({ content, filename = 'qora-ai-export', targetRef }: ExportMenuProps) {
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleExport = async (type: 'pdf' | 'docx' | 'md') => {
        setIsOpen(false);
        try {
            if (type === 'md') {
                exportToMarkdown(content, filename);
                toast.success('Generated Markdown export.');
            } else if (type === 'docx') {
                await exportToDocx(content, filename);
                toast.success('Generated DOCX export.');
            } else if (type === 'pdf') {
                if (targetRef && targetRef.current) {
                    await exportToPdf(targetRef.current, filename);
                    toast.success('Generated PDF export.');
                } else {
                    toast.error('PDF Export failed: Target element not found.');
                }
            }
        } catch (error) {
            console.error('Export failed:', error);
            toast.error('Export failed. Please try again.');
        }
    };

    return (
        <div className="relative" ref={menuRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-white/[0.05] hover:bg-white/[0.1] text-[var(--foreground-muted)] hover:text-white border border-white/[0.06] transition-colors"
            >
                <Download className="w-3.5 h-3.5" />
                Export
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 5 }}
                        className="absolute right-0 top-full mt-2 w-48 rounded-xl bg-[var(--card)] border border-white/[0.06] shadow-xl overflow-hidden z-50 flex flex-col"
                    >
                        {targetRef && (
                            <button
                                onClick={() => handleExport('pdf')}
                                className="flex items-center gap-3 px-4 py-3 text-sm text-[var(--foreground-muted)] hover:bg-white/[0.05] hover:text-white transition-colors"
                            >
                                <FileText className="w-4 h-4 text-rose-500" />
                                Export as PDF
                            </button>
                        )}
                        <button
                            onClick={() => handleExport('docx')}
                            className="flex items-center gap-3 px-4 py-3 text-sm text-[var(--foreground-muted)] hover:bg-white/[0.05] hover:text-white transition-colors"
                        >
                            <File className="w-4 h-4 text-blue-500" />
                            Export as DOCX
                        </button>
                        <button
                            onClick={() => handleExport('md')}
                            className="flex items-center gap-3 px-4 py-3 text-sm text-[var(--foreground-muted)] hover:bg-white/[0.05] hover:text-white transition-colors border-t border-white/[0.06]"
                        >
                            <FileCode className="w-4 h-4 text-emerald-500" />
                            Export as Markdown
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
