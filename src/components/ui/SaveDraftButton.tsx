'use client';

import { useState } from 'react';
import { Save, Check, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface SaveDraftButtonProps {
    workspaceId: string | undefined;
    title: string;
    content: string;
    type: string;
}

export function SaveDraftButton({ workspaceId, title, content, type }: SaveDraftButtonProps) {
    const [isSaving, setIsSaving] = useState(false);
    const [saved, setSaved] = useState(false);

    const handleSave = async () => {
        if (!workspaceId) {
            toast.error('Workspace ID is missing');
            return;
        }

        if (!title.trim() || !content.trim()) {
            toast.error('Title and content are required to save a draft');
            return;
        }

        setIsSaving(true);

        try {
            const response = await fetch('/api/drafts', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    workspaceId,
                    title,
                    content,
                    type,
                }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to save draft');
            }

            setSaved(true);
            toast.success('Draft saved successfully!');
            setTimeout(() => setSaved(false), 3000);
        } catch (error: any) {
            console.error('Save draft error:', error);
            toast.error(error.message || 'Failed to save draft');
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <button
            onClick={handleSave}
            disabled={isSaving || saved}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 bg-white/[0.05] hover:bg-white/[0.1] text-[var(--foreground-muted)] hover:text-white border border-white/[0.06] disabled:opacity-70 disabled:cursor-not-allowed"
        >
            {isSaving ? (
                <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-400" />
                    <span className="text-blue-400">Saving...</span>
                </>
            ) : saved ? (
                <>
                    <Check className="w-3.5 h-3.5 text-green-400" />
                    <span className="text-green-400">Saved!</span>
                </>
            ) : (
                <>
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Draft</span>
                </>
            )}
        </button>
    );
}
