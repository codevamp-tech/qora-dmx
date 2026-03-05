'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, Send, Sparkles, Bot, User, Database, Wrench, Save, Edit3, RotateCcw, BookOpen, ChevronDown } from 'lucide-react';
import { ThinkingLoader } from '@/components/ui/ThinkingLoader';
import { CopyButton } from '@/components/ui/CopyButton';
import { MarkdownRenderer } from '@/components/ui/MarkdownRenderer';
import { useWorkspaceStore } from '@/lib/store/workspace-store';
import { ChatMessage } from '@/types';
import { generateId } from '@/lib/utils';

// Strip the [SOURCES] block from displayed text and parse the sources
function parseResponse(raw: string): { text: string; sources: string[] } {
    const match = raw.match(/\[SOURCES\]([\s\S]*?)\[\/SOURCES\]/);
    if (!match) return { text: raw, sources: [] };
    let sources: string[] = [];
    try {
        const parsed = JSON.parse(match[1]);
        sources = parsed.sources ?? [];
    } catch { /* ignore */ }
    const text = raw.replace(/\[SOURCES\][\s\S]*?\[\/SOURCES\]/, '').trimEnd();
    return { text, sources };
}

export default function ChatPage() {
    const { activeWorkspace } = useWorkspaceStore();
    const [messages, setMessages] = useState<ChatMessage[]>([
        {
            id: 'welcome',
            role: 'assistant',
            content: `👋 Welcome to Qora.ai Chat! I'm your AI assistant, grounded in your knowledge base.\n\nI'm connected to your workspace **"${activeWorkspace?.businessName || 'default'}"**.\n\nUpload documents or add URLs in the **Documents** page, then ask me anything about them.\n\nWhat would you like to know?`,
            timestamp: new Date(),
            ragSources: [],
        },
    ]);
    const [input, setInput] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [isThinking, setIsThinking] = useState(false);
    const [expandedSources, setExpandedSources] = useState<Record<string, boolean>>({});
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSend = useCallback(async () => {
        if (!input.trim() || isGenerating) return;

        const userMessage: ChatMessage = {
            id: generateId(),
            role: 'user',
            content: input.trim(),
            timestamp: new Date(),
        };

        setMessages(prev => [...prev, userMessage]);
        const sentInput = input.trim();
        setInput('');
        setIsGenerating(true);
        setIsThinking(true);

        const assistantId = generateId();
        const assistantMessage: ChatMessage = {
            id: assistantId,
            role: 'assistant',
            content: '',
            timestamp: new Date(),
            isStreaming: true,
            toolsUsed: ['File Search', 'URL Context'],
            ragSources: [],
        };
        setMessages(prev => [...prev, assistantMessage]);

        try {
            // Build history from previous messages (exclude the welcome message)
            const history = messages
                .filter(m => m.id !== 'welcome')
                .map(m => ({ role: m.role, content: m.content }));

            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: sentInput,
                    workspaceId: activeWorkspace?.id,
                    workspaceData: activeWorkspace,
                    history,
                }),
            });

            if (!response.ok) {
                const err = await response.json().catch(() => ({}));
                throw new Error(err.error || 'Request failed');
            }

            setIsThinking(false);

            const reader = response.body?.getReader();
            const decoder = new TextDecoder();
            let rawText = '';

            if (reader) {
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    rawText += decoder.decode(value, { stream: true });
                    const { text, sources } = parseResponse(rawText);
                    setMessages(prev =>
                        prev.map(m => m.id === assistantId
                            ? { ...m, content: text, ragSources: sources }
                            : m
                        )
                    );
                }
            }

            // Final parse after stream ends
            const { text: finalText, sources: finalSources } = parseResponse(rawText);
            setMessages(prev =>
                prev.map(m => m.id === assistantId
                    ? { ...m, content: finalText, ragSources: finalSources, isStreaming: false }
                    : m
                )
            );
        } catch (error) {
            console.error(error);
            setMessages(prev =>
                prev.map(m => m.id === assistantId
                    ? { ...m, content: 'Sorry, I encountered an error. Please try again.', isStreaming: false }
                    : m
                )
            );
        } finally {
            setIsGenerating(false);
            setIsThinking(false);
        }
    }, [input, isGenerating, activeWorkspace, messages]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const toggleSources = (id: string) => {
        setExpandedSources(prev => ({ ...prev, [id]: !prev[id] }));
    };

    return (
        <div className="max-w-4xl mx-auto h-[calc(100vh-64px-48px)] flex flex-col">
            {/* Header */}
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3 pb-4 border-b border-white/[0.06]">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
                    <Bot className="w-5 h-5 text-white" />
                </div>
                <div>
                    <h1 className="text-lg font-semibold text-white">AI Chat</h1>
                    <p className="text-xs text-[var(--foreground-muted)]">
                        {activeWorkspace?.businessName || 'Workspace'} • RAG-enabled • File Search + URL Context
                    </p>
                </div>
            </motion.div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto py-4 space-y-4">
                <AnimatePresence>
                    {messages.map((message) => (
                        <motion.div
                            key={message.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : ''}`}
                        >
                            {message.role === 'assistant' && (
                                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center flex-shrink-0 mt-1">
                                    <Sparkles className="w-4 h-4 text-purple-400" />
                                </div>
                            )}

                            <div className={`max-w-[75%] ${message.role === 'user' ? 'order-first' : ''}`}>
                                {/* Tool badges (only for assistant, only while generating or when tools were used) */}
                                {message.role === 'assistant' && message.isStreaming && message.toolsUsed && (
                                    <div className="flex flex-wrap gap-1.5 mb-2">
                                        {message.toolsUsed.map(tool => (
                                            <span key={tool} className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-[10px] text-purple-400">
                                                <Wrench className="w-2.5 h-2.5" /> {tool}
                                            </span>
                                        ))}
                                    </div>
                                )}

                                <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${message.role === 'user'
                                    ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-tr-md'
                                    : 'bg-[var(--card)] border border-white/[0.06] text-[var(--foreground-muted)] rounded-tl-md'
                                    }`}>
                                    <div className="text-white">
                                        <MarkdownRenderer content={message.content} />
                                    </div>
                                    {message.isStreaming && (
                                        <motion.span
                                            className="inline-block w-0.5 h-4 bg-purple-400 ml-1"
                                            animate={{ opacity: [1, 0] }}
                                            transition={{ duration: 0.5, repeat: Infinity }}
                                        />
                                    )}
                                </div>

                                {/* Sources + Actions row */}
                                {message.role === 'assistant' && message.content && !message.isStreaming && (
                                    <div className="flex flex-col gap-1.5 mt-2">
                                        {/* Source citations */}
                                        {message.ragSources && message.ragSources.length > 0 && (
                                            <div>
                                                <button
                                                    onClick={() => toggleSources(message.id)}
                                                    className="flex items-center gap-1.5 px-2 py-1 rounded-lg text-[10px] text-blue-400 hover:bg-blue-500/10 transition-colors"
                                                >
                                                    <BookOpen className="w-3 h-3" />
                                                    {message.ragSources.length} source{message.ragSources.length > 1 ? 's' : ''} used
                                                    <ChevronDown className={`w-3 h-3 transition-transform ${expandedSources[message.id] ? 'rotate-180' : ''}`} />
                                                </button>
                                                <AnimatePresence>
                                                    {expandedSources[message.id] && (
                                                        <motion.div
                                                            initial={{ opacity: 0, height: 0 }}
                                                            animate={{ opacity: 1, height: 'auto' }}
                                                            exit={{ opacity: 0, height: 0 }}
                                                            className="flex flex-wrap gap-1.5 mt-1 pl-1"
                                                        >
                                                            {message.ragSources.map(src => (
                                                                <span key={src} className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-[10px] text-blue-400 max-w-[260px] truncate">
                                                                    <Database className="w-2.5 h-2.5 flex-shrink-0" />
                                                                    <span className="truncate">{src}</span>
                                                                </span>
                                                            ))}
                                                        </motion.div>
                                                    )}
                                                </AnimatePresence>
                                            </div>
                                        )}

                                        {/* Action buttons */}
                                        <div className="flex items-center gap-2">
                                            <CopyButton text={message.content} label="Copy" />
                                            <button className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] text-[var(--foreground-subtle)] hover:text-white hover:bg-white/[0.05] transition-colors">
                                                <Save className="w-3 h-3" /> Save
                                            </button>
                                            <button className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] text-[var(--foreground-subtle)] hover:text-white hover:bg-white/[0.05] transition-colors">
                                                <Edit3 className="w-3 h-3" /> Edit
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {message.role === 'user' && (
                                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center flex-shrink-0 mt-1">
                                    <User className="w-4 h-4 text-white" />
                                </div>
                            )}
                        </motion.div>
                    ))}
                </AnimatePresence>

                {isThinking && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center flex-shrink-0">
                            <Sparkles className="w-4 h-4 text-purple-400" />
                        </div>
                        <ThinkingLoader text="Searching knowledge base" />
                    </motion.div>
                )}

                <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="border-t border-white/[0.06] pt-4 pb-2">
                <div className="flex items-end gap-3">
                    <div className="flex-1 relative">
                        <textarea
                            ref={inputRef}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="Ask anything about your knowledge base…"
                            rows={1}
                            className="w-full bg-[var(--card)] border border-white/[0.08] rounded-xl px-4 py-3 pr-12 text-sm text-white placeholder:text-[var(--foreground-subtle)] focus:outline-none focus:border-purple-500/50 resize-none max-h-32"
                            style={{ minHeight: '48px' }}
                        />
                    </div>
                    <button
                        onClick={handleSend}
                        disabled={isGenerating || !input.trim()}
                        className="w-12 h-12 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 text-white flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed hover:from-purple-500 hover:to-blue-500 transition-all shadow-lg shadow-purple-500/25 flex-shrink-0"
                    >
                        {isGenerating ? <RotateCcw className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                    </button>
                </div>
                <p className="text-[10px] text-[var(--foreground-subtle)] mt-2 text-center">
                    Powered by Gemini 2.5 Flash • File Search + URL Context • Knowledge-grounded
                </p>
            </div>
        </div>
    );
}
