'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, FileText, Settings, Download, RotateCcw, ChevronRight, Hash, Link as LinkIcon, Wand2, BookOpen, HelpCircle, ArrowLeftRight, Layers, Bold, Italic, List, ListOrdered, Quote, Heading1, Heading2, Strikethrough, Code, Undo, Redo, Minus } from 'lucide-react';
import { ThinkingLoader } from '@/components/ui/ThinkingLoader';
import { CopyButton } from '@/components/ui/CopyButton';
import { ExportMenu } from '@/components/ui/ExportMenu';
import { useWorkspaceStore } from '@/lib/store/workspace-store';
import { buildSystemPrompt } from '@/lib/brain/brain';

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { marked } from 'marked';
import { SaveDraftButton } from '@/components/ui/SaveDraftButton';
import { useSearchParams } from 'next/navigation';

const blogTypes = [
    { id: 'blog', name: 'SEO Blog', icon: BookOpen, desc: 'Full SEO-optimized article' },
    { id: 'faq', name: 'FAQ Article', icon: HelpCircle, desc: 'Question & answer format' },
    { id: 'comparison', name: 'Comparison', icon: ArrowLeftRight, desc: 'X vs Y analysis' },
    { id: 'pillar', name: 'Pillar Page', icon: Layers, desc: 'Comprehensive topic hub' },
];

const MenuBar = ({ editor }: { editor: any }) => {
    if (!editor) {
        return null;
    }

    return (
        <div className="flex flex-wrap gap-2 p-3 border-b border-white/[0.1] bg-white/[0.03] rounded-t-xl">
            <button onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()} className="p-2 rounded hover:bg-white/[0.1] transition-colors text-[var(--foreground-muted)] disabled:opacity-30"><Undo className="w-4 h-4" /></button>
            <button onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()} className="p-2 rounded hover:bg-white/[0.1] transition-colors text-[var(--foreground-muted)] disabled:opacity-30"><Redo className="w-4 h-4" /></button>
            <div className="w-px h-6 bg-white/[0.1] mx-1 self-center" />
            <button onClick={() => editor.chain().focus().toggleBold().run()} disabled={!editor.can().chain().focus().toggleBold().run()} className={`p-2 rounded hover:bg-white/[0.1] transition-colors ${editor.isActive('bold') ? 'bg-white/[0.15] text-white' : 'text-[var(--foreground-muted)]'}`}><Bold className="w-4 h-4" /></button>
            <button onClick={() => editor.chain().focus().toggleItalic().run()} disabled={!editor.can().chain().focus().toggleItalic().run()} className={`p-2 rounded hover:bg-white/[0.1] transition-colors ${editor.isActive('italic') ? 'bg-white/[0.15] text-white' : 'text-[var(--foreground-muted)]'}`}><Italic className="w-4 h-4" /></button>
            <button onClick={() => editor.chain().focus().toggleStrike().run()} disabled={!editor.can().chain().focus().toggleStrike().run()} className={`p-2 rounded hover:bg-white/[0.1] transition-colors ${editor.isActive('strike') ? 'bg-white/[0.15] text-white' : 'text-[var(--foreground-muted)]'}`}><Strikethrough className="w-4 h-4" /></button>
            <button onClick={() => editor.chain().focus().toggleCode().run()} disabled={!editor.can().chain().focus().toggleCode().run()} className={`p-2 rounded hover:bg-white/[0.1] transition-colors ${editor.isActive('code') ? 'bg-white/[0.15] text-white' : 'text-[var(--foreground-muted)]'}`}><Code className="w-4 h-4" /></button>
            <div className="w-px h-6 bg-white/[0.1] mx-1 self-center" />
            <button onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} className={`p-2 rounded hover:bg-white/[0.1] transition-colors ${editor.isActive('heading', { level: 1 }) ? 'bg-white/[0.15] text-white' : 'text-[var(--foreground-muted)]'}`}><Heading1 className="w-4 h-4" /></button>
            <button onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} className={`p-2 rounded hover:bg-white/[0.1] transition-colors ${editor.isActive('heading', { level: 2 }) ? 'bg-white/[0.15] text-white' : 'text-[var(--foreground-muted)]'}`}><Heading2 className="w-4 h-4" /></button>
            <div className="w-px h-6 bg-white/[0.1] mx-1 self-center" />
            <button onClick={() => editor.chain().focus().toggleBulletList().run()} className={`p-2 rounded hover:bg-white/[0.1] transition-colors ${editor.isActive('bulletList') ? 'bg-white/[0.15] text-white' : 'text-[var(--foreground-muted)]'}`}><List className="w-4 h-4" /></button>
            <button onClick={() => editor.chain().focus().toggleOrderedList().run()} className={`p-2 rounded hover:bg-white/[0.1] transition-colors ${editor.isActive('orderedList') ? 'bg-white/[0.15] text-white' : 'text-[var(--foreground-muted)]'}`}><ListOrdered className="w-4 h-4" /></button>
            <button onClick={() => editor.chain().focus().toggleBlockquote().run()} className={`p-2 rounded hover:bg-white/[0.1] transition-colors ${editor.isActive('blockquote') ? 'bg-white/[0.15] text-white' : 'text-[var(--foreground-muted)]'}`}><Quote className="w-4 h-4" /></button>
            <button onClick={() => editor.chain().focus().setHorizontalRule().run()} className={`p-2 rounded hover:bg-white/[0.1] transition-colors text-[var(--foreground-muted)]`}><Minus className="w-4 h-4" /></button>
        </div>
    )
}

export default function BlogSEOPage() {
    const { activeWorkspace } = useWorkspaceStore();
    const [selectedType, setSelectedType] = useState('blog');
    const [topic, setTopic] = useState('');
    const [keywords, setKeywords] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [isThinking, setIsThinking] = useState(false);

    // Editor integration & generated text tracking
    const [generatedMarkdownText, setGeneratedMarkdownText] = useState('');
    const [hasContent, setHasContent] = useState(false);

    // Magic Edit State
    const [showMagicEdit, setShowMagicEdit] = useState(false);
    const [magicPrompt, setMagicPrompt] = useState('');
    const [isRegenerating, setIsRegenerating] = useState(false);

    const searchParams = useSearchParams();
    const draftId = searchParams.get('draftId');

    const contentRef = useRef<HTMLDivElement>(null);

    const editor = useEditor({
        immediatelyRender: false,
        extensions: [
            StarterKit,
        ],
        content: '',
        onUpdate: ({ editor }) => {
            // we could parse HTML back to markdown here, or just let magic edit use HTML directly.
            // Using HTML in context for magic edit usually works fine with Gemini, it understands HTML.
        },
        editorProps: {
            attributes: {
                class: 'prose-custom focus:outline-none min-h-[300px] text-white w-full',
            },
        },
    });

    useEffect(() => {
        if (draftId && activeWorkspace && editor && !hasContent) {
            const loadDraft = async () => {
                try {
                    const res = await fetch(`/api/drafts/${draftId}`);
                    if (res.ok) {
                        const data = await res.json();
                        if (data.success && data.draft) {
                            setTopic(data.draft.title.replace('Blog: ', '')); // Restore original topic
                            editor.commands.setContent(data.draft.content);
                            setHasContent(true);
                            setGeneratedMarkdownText(data.draft.content);
                        }
                    }
                } catch (err) {
                    console.error('Failed to load draft:', err);
                }
            };
            loadDraft();
        }
    }, [draftId, activeWorkspace, editor, hasContent]);

    const handleGenerate = useCallback(async (isMagicEdit: boolean = false) => {
        if (!topic.trim()) return;

        if (isMagicEdit) {
            setIsRegenerating(true);
        } else {
            setIsGenerating(true);
            setHasContent(false);
            setGeneratedMarkdownText('');
            editor?.commands.setContent('');
            setShowMagicEdit(false);
            setMagicPrompt('');
        }

        setIsThinking(true);

        try {
            const systemPrompt = activeWorkspace ? buildSystemPrompt({
                brandName: activeWorkspace.businessName,
                vertical: activeWorkspace.vertical,
                brandVoice: activeWorkspace.brand.voice,
                targetAudience: activeWorkspace.targetAudience,
                toneRules: activeWorkspace.brand.toneRules,
                restrictedClaims: activeWorkspace.brand.restrictedClaims,
                complianceNotes: activeWorkspace.brand.complianceNotes,
            }) : '';

            // If it's a magic edit, pass the previous output in history
            const history = isMagicEdit ? [
                { role: 'user', content: `Please generate a comprehensive ${selectedType} article about: "${topic}".\n${keywords ? `Target keywords: ${keywords}` : ''}` },
                { role: 'model', content: editor ? editor.getHTML() : generatedMarkdownText },
                { role: 'user', content: `Please regenerate the content with the following changes: ${magicPrompt}` }
            ] : [];

            const response = await fetch('/api/content/blog', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    topic: isMagicEdit ? magicPrompt : topic,
                    keywords,
                    type: selectedType,
                    systemPrompt,
                    workspaceId: activeWorkspace?.id,
                    history,
                    isMagicEdit,
                    // Always pass workspace context from the client store — avoids a Supabase round-trip in the API
                    workspaceData: activeWorkspace ? {
                        business_name: activeWorkspace.businessName,
                        brand_name: activeWorkspace.brand?.name,
                        vertical: activeWorkspace.vertical,
                        target_audience: activeWorkspace.targetAudience,
                        brand_voice: activeWorkspace.brand?.voice,
                        brand_tone_rules: activeWorkspace.brand?.toneRules,
                        brand_restricted_claims: activeWorkspace.brand?.restrictedClaims,
                        brand_compliance_notes: activeWorkspace.brand?.complianceNotes,
                    } : undefined
                }),
            });

            setIsThinking(false);
            setHasContent(true);

            const reader = response.body?.getReader();
            const decoder = new TextDecoder();
            let fullText = '';

            if (reader) {
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    const chunkText = decoder.decode(value, { stream: true });
                    fullText += chunkText;

                    // Continually update preview text if not a magic edit?
                    // Re-parsing the whole document via marked can be slightly expensive doing it per-chunk,
                    // but it's okay for an MVP, or we can just append it raw and format at the end.
                    // Let's do a fast sync: we will just store raw markdown and let Tiptap parse at the end, 
                    // or parse synchronously via `marked`. It's fast enough.
                    const htmlChunk = await marked.parse(fullText);
                    editor?.commands.setContent(htmlChunk);
                }
            }

            setGeneratedMarkdownText(fullText);

        } catch (error) {
            console.error('Generation error:', error);
        } finally {
            setIsGenerating(false);
            setIsRegenerating(false);
            setIsThinking(false);
        }
    }, [topic, keywords, selectedType, activeWorkspace, magicPrompt, editor, generatedMarkdownText]);

    return (
        <div className="max-w-6xl space-y-6">
            <style>{`.prose-custom h1 { font-size: 2em; font-weight: 700; margin-bottom: 0.5em; margin-top: 1em; color: #fff; line-height: 1.2; } .prose-custom h2 { font-size: 1.5em; font-weight: 600; margin-bottom: 0.5em; margin-top: 1em; color: #e2e8f0; line-height: 1.3; } .prose-custom h3 { font-size: 1.25em; font-weight: 600; margin-bottom: 0.5em; margin-top: 1em; color: #cbd5e1; } .prose-custom p { margin-bottom: 1em; line-height: 1.7; color: #cbd5e1; } .prose-custom ul { list-style-type: disc; padding-left: 1.5em; margin-bottom: 1em; color: #cbd5e1; } .prose-custom ol { list-style-type: decimal; padding-left: 1.5em; margin-bottom: 1em; color: #cbd5e1; } .prose-custom li { margin-bottom: 0.5em; } .prose-custom strong { font-weight: 600; color: #fff; } .prose-custom blockquote { border-left: 3px solid #4a5568; padding-left: 1em; font-style: italic; color: #94a3b8; margin-bottom: 1em; }`}</style>
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-1">
                <div className="flex items-center gap-2 text-sm text-[var(--foreground-muted)]">
                    <FileText className="w-4 h-4" /><span>Content Suite</span><ChevronRight className="w-3 h-3" /><span className="text-white">Blog & SEO</span>
                </div>
                <h1 className="text-2xl font-bold text-white">Blog & SEO Executor</h1>
                <p className="text-sm text-[var(--foreground-muted)]">Generate and edit SEO-optimized content with AI</p>
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6">
                <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="space-y-5">
                    {/* Blog Type */}
                    <div className="card-glass p-5 space-y-4">
                        <h3 className="text-sm font-semibold text-white">Content Type</h3>
                        <div className="space-y-2">
                            {blogTypes.map((t) => (
                                <button
                                    key={t.id}
                                    onClick={() => setSelectedType(t.id)}
                                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all ${selectedType === t.id
                                        ? 'bg-blue-500/15 border border-blue-500/30 text-white'
                                        : 'bg-white/[0.03] text-[var(--foreground-muted)] hover:bg-white/[0.06] border border-white/[0.06]'
                                        }`}
                                >
                                    <t.icon className={`w-5 h-5 ${selectedType === t.id ? 'text-blue-400' : ''}`} />
                                    <div>
                                        <p className="text-sm font-medium">{t.name}</p>
                                        <p className="text-xs text-[var(--foreground-subtle)]">{t.desc}</p>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Topic */}
                    <div className="card-glass p-5 space-y-4">
                        <h3 className="text-sm font-semibold text-white">Topic</h3>
                        <textarea
                            value={topic}
                            onChange={(e) => setTopic(e.target.value)}
                            placeholder="e.g., Why Full-Stack Development is the most in-demand tech skill in 2025..."
                            className="w-full h-24 bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3 text-sm text-white placeholder:text-[var(--foreground-subtle)] focus:outline-none focus:border-blue-500/50 resize-none"
                        />
                    </div>

                    {/* Keywords */}
                    <div className="card-glass p-5 space-y-4">
                        <h3 className="text-sm font-semibold text-white">Target Keywords (optional)</h3>
                        <input
                            value={keywords}
                            onChange={(e) => setKeywords(e.target.value)}
                            placeholder="full stack development, tech career, coding bootcamp"
                            className="w-full bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3 text-sm text-white placeholder:text-[var(--foreground-subtle)] focus:outline-none focus:border-blue-500/50"
                        />
                    </div>

                    <button
                        onClick={() => handleGenerate(false)}
                        disabled={isGenerating || !topic.trim()}
                        className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 text-white font-semibold text-sm hover:from-blue-500 hover:to-cyan-500 transition-all shadow-lg shadow-blue-500/25 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                        {isGenerating ? (
                            <><RotateCcw className="w-4 h-4 animate-spin" /> Generating...</>
                        ) : (
                            <><Wand2 className="w-4 h-4" /> Generate Article</>
                        )}
                    </button>
                </motion.div>

                {/* Output & Editor */}
                <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="card-glass p-6 h-[750px] flex flex-col">
                    <div className="flex items-center justify-between mb-4 shrink-0">
                        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-blue-400" /> Generated Content Editor
                        </h3>
                        {hasContent && editor && (
                            <div className="flex gap-2 items-center">
                                <button
                                    onClick={() => setShowMagicEdit(!showMagicEdit)}
                                    className={`flex items-center justify-center gap-2 px-3 py-2 shrink-0 rounded-xl text-sm font-medium transition-colors border ${showMagicEdit ? 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30' : 'bg-white/[0.03] text-[var(--foreground-muted)] hover:text-white hover:bg-white/[0.1] border-white/[0.05]'}`}
                                    title="Magic Edit"
                                >
                                    <Wand2 className="w-4 h-4" />
                                    <span className="hidden sm:inline">Magic Edit</span>
                                </button>
                                <div className="w-px h-6 bg-white/[0.1]" />
                                <SaveDraftButton
                                    workspaceId={activeWorkspace?.id}
                                    title={`Blog: ${topic}`}
                                    content={editor.getHTML()}
                                    type="blog"
                                />
                                <CopyButton text={editor.getText()} />
                                <ExportMenu content={editor.getHTML()} targetRef={contentRef} filename="blog-article" />
                            </div>
                        )}
                    </div>

                    <AnimatePresence mode="wait">
                        {isThinking ? (
                            <ThinkingLoader text="Research & writing in progress" />
                        ) : hasContent ? (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex-1 flex flex-col min-h-0 relative">
                                {/* Rich Text Editor Container */}
                                <div className="flex-1 flex flex-col bg-white/[0.02] border border-white/[0.05] rounded-xl relative focus-within:border-blue-500/50 transition-colors min-h-0 overflow-hidden">
                                    <MenuBar editor={editor} />
                                    <div ref={contentRef} className="flex-1 px-5 pb-6 py-4 overflow-y-auto custom-scrollbar">
                                        <EditorContent editor={editor} className="w-full min-h-full" />
                                    </div>
                                </div>

                                {/* Magic Edit Section Overlay */}
                                <AnimatePresence>
                                    {showMagicEdit && (
                                        <motion.div
                                            initial={{ opacity: 0, scale: 0.95, y: -10 }}
                                            animate={{ opacity: 1, scale: 1, y: 0 }}
                                            exit={{ opacity: 0, scale: 0.95, y: -10 }}
                                            className="absolute top-0 right-0 z-50 w-96 max-w-[calc(100vw-2rem)] shadow-2xl rounded-2xl border border-indigo-500/30 bg-[#0f172a] shadow-indigo-500/10 p-5 mt-14"
                                        >
                                            <h4 className="text-sm font-medium text-indigo-400 flex items-center gap-2 mb-4">
                                                <Wand2 className="w-4 h-4" /> AI Magic Regeneration
                                            </h4>
                                            <textarea
                                                value={magicPrompt}
                                                onChange={(e) => setMagicPrompt(e.target.value)}
                                                placeholder="e.g., Make it more casual, add a section about AI tools..."
                                                className="w-full h-24 bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3 text-sm text-white placeholder:text-[var(--foreground-subtle)] focus:outline-none focus:border-indigo-500/50 resize-none mb-4"
                                            />
                                            <div className="flex gap-3">
                                                <button
                                                    onClick={() => setShowMagicEdit(false)}
                                                    className="flex-1 bg-white/[0.05] hover:bg-white/[0.1] text-white py-2.5 rounded-xl font-medium transition-colors"
                                                >
                                                    Cancel
                                                </button>
                                                <button
                                                    onClick={() => handleGenerate(true)}
                                                    disabled={isRegenerating || !magicPrompt.trim()}
                                                    className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white flex items-center justify-center py-2.5 rounded-xl font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                                >
                                                    {isRegenerating ? (
                                                        <><RotateCcw className="w-4 h-4 animate-spin mr-2" /> Regenerating...</>
                                                    ) : (
                                                        <><Sparkles className="w-4 h-4 mr-2" /> Apply Magic Edit</>
                                                    )}
                                                </button>
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </motion.div>
                        ) : (
                            <div className="flex flex-col items-center justify-center flex-1 my-auto text-center py-20">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 flex items-center justify-center mb-4 animate-float">
                                    <FileText className="w-7 h-7 text-blue-400" />
                                </div>
                                <p className="text-sm text-[var(--foreground-muted)]">Choose a content type and enter your topic</p>
                                <p className="text-xs text-[var(--foreground-subtle)] mt-1">AI generates SEO-optimized articles and loads them into the editor</p>
                            </div>
                        )}
                    </AnimatePresence>
                </motion.div>
            </div>
        </div>
    );
}
