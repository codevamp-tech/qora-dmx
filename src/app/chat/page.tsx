'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, Send, Sparkles, Bot, User, Database, Wrench, Save, Edit3, RotateCcw } from 'lucide-react';
import { ThinkingLoader } from '@/components/ui/ThinkingLoader';
import { CopyButton } from '@/components/ui/CopyButton';
import { MarkdownRenderer } from '@/components/ui/MarkdownRenderer';
import { useWorkspaceStore } from '@/lib/store/workspace-store';
import { buildSystemPrompt } from '@/lib/brain/brain';
import { ChatMessage } from '@/types';
import { generateId } from '@/lib/utils';

export default function ChatPage() {
    const { activeWorkspace } = useWorkspaceStore();
    const [messages, setMessages] = useState<ChatMessage[]>([
        {
            id: 'welcome',
            role: 'assistant',
            content: `👋 Welcome to Qora.ai Chat! I'm your AI marketing assistant, powered by the Central Brain.\n\nI'm connected to your workspace "${activeWorkspace?.businessName || 'default'}" and have access to your brand knowledge base.\n\nI can help you:\n• Generate ad copy, social posts, blog articles\n• Rewrite and optimize content\n• Check compliance\n• Plan content calendars\n• Answer questions about your brand\n\nWhat would you like to create today?`,
            timestamp: new Date(),
            ragSources: ['Brand Configuration', 'Knowledge Base'],
        },
    ]);
    const [input, setInput] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [isThinking, setIsThinking] = useState(false);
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
            toolsUsed: ['Central Brain', 'Module Router'],
            ragSources: activeWorkspace?.documents.slice(0, 2).map(d => d.name) || [],
        };
        setMessages(prev => [...prev, assistantMessage]);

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

            const response = await fetch('/api/ai/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt: input.trim(), systemPrompt }),
            });

            setIsThinking(false);

            const reader = response.body?.getReader();
            const decoder = new TextDecoder();
            let fullText = '';

            if (reader) {
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    fullText += decoder.decode(value, { stream: true });
                    setMessages(prev =>
                        prev.map(m => m.id === assistantId ? { ...m, content: fullText } : m)
                    );
                }
            }

            setMessages(prev =>
                prev.map(m => m.id === assistantId ? { ...m, isStreaming: false } : m)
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
    }, [input, isGenerating, activeWorkspace]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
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
                        Connected to {activeWorkspace?.businessName || 'workspace'} • RAG enabled • Central Brain active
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
                                {/* Tool/RAG badges */}
                                {message.role === 'assistant' && (message.toolsUsed || message.ragSources) && (
                                    <div className="flex flex-wrap gap-1.5 mb-2">
                                        {message.toolsUsed?.map(tool => (
                                            <span key={tool} className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-[10px] text-purple-400">
                                                <Wrench className="w-2.5 h-2.5" /> {tool}
                                            </span>
                                        ))}
                                        {message.ragSources?.map(src => (
                                            <span key={src} className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-[10px] text-blue-400">
                                                <Database className="w-2.5 h-2.5" /> {src}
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

                                {/* Actions */}
                                {message.role === 'assistant' && message.content && !message.isStreaming && (
                                    <div className="flex items-center gap-2 mt-2">
                                        <CopyButton text={message.content} label="Copy" />
                                        <button className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] text-[var(--foreground-subtle)] hover:text-white hover:bg-white/[0.05] transition-colors">
                                            <Save className="w-3 h-3" /> Save
                                        </button>
                                        <button className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] text-[var(--foreground-subtle)] hover:text-white hover:bg-white/[0.05] transition-colors">
                                            <Edit3 className="w-3 h-3" /> Edit
                                        </button>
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
                        <ThinkingLoader text="Central Brain is processing" />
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
                            placeholder="Ask anything about your marketing..."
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
                    Powered by Central Brain • RAG-enabled • Brand-aware
                </p>
            </div>
        </div>
    );
}
