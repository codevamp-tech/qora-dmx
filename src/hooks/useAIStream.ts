'use client';

import { useState, useCallback, useRef } from 'react';
import { GenerationState } from '@/types';

interface UseAIStreamOptions {
    onComplete?: (result: string) => void;
    onError?: (error: string) => void;
}

export function useAIStream(options?: UseAIStreamOptions) {
    const [state, setState] = useState<GenerationState>({
        isGenerating: false,
        isThinking: false,
        isStreaming: false,
        progress: 0,
    });
    const [streamedText, setStreamedText] = useState('');
    const abortRef = useRef<AbortController | null>(null);

    const generate = useCallback(async (prompt: string, systemPrompt?: string) => {
        abortRef.current?.abort();
        abortRef.current = new AbortController();

        setStreamedText('');
        setState({ isGenerating: true, isThinking: true, isStreaming: false, progress: 0 });

        try {
            const response = await fetch('/api/ai/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt, systemPrompt }),
                signal: abortRef.current.signal,
            });

            if (!response.ok) {
                throw new Error(`Generation failed: ${response.statusText}`);
            }

            setState(prev => ({ ...prev, isThinking: false, isStreaming: true }));

            const reader = response.body?.getReader();
            const decoder = new TextDecoder();
            let fullText = '';

            if (reader) {
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;

                    const chunk = decoder.decode(value, { stream: true });
                    fullText += chunk;
                    setStreamedText(fullText);
                    setState(prev => ({ ...prev, progress: Math.min(95, prev.progress + 5) }));
                }
            }

            setState({ isGenerating: false, isThinking: false, isStreaming: false, progress: 100 });
            options?.onComplete?.(fullText);
            return fullText;
        } catch (error) {
            if ((error as Error).name === 'AbortError') return '';
            const errorMsg = (error as Error).message || 'Generation failed';
            setState({ isGenerating: false, isThinking: false, isStreaming: false, progress: 0, error: errorMsg });
            options?.onError?.(errorMsg);
            return '';
        }
    }, [options]);

    const abort = useCallback(() => {
        abortRef.current?.abort();
        setState({ isGenerating: false, isThinking: false, isStreaming: false, progress: 0 });
    }, []);

    const reset = useCallback(() => {
        setStreamedText('');
        setState({ isGenerating: false, isThinking: false, isStreaming: false, progress: 0 });
    }, []);

    return { ...state, streamedText, generate, abort, reset };
}

// Mock generation for demo (simulates streaming)
export function useMockAIStream(options?: UseAIStreamOptions) {
    const [state, setState] = useState<GenerationState>({
        isGenerating: false,
        isThinking: false,
        isStreaming: false,
        progress: 0,
    });
    const [streamedText, setStreamedText] = useState('');
    const abortRef = useRef<boolean>(false);

    const generate = useCallback(async (mockResponse: string) => {
        abortRef.current = false;
        setStreamedText('');
        setState({ isGenerating: true, isThinking: true, isStreaming: false, progress: 0 });

        // Simulate thinking delay
        await new Promise(r => setTimeout(r, 1500));
        if (abortRef.current) return '';

        setState(prev => ({ ...prev, isThinking: false, isStreaming: true }));

        // Stream characters
        let text = '';
        const words = mockResponse.split(' ');
        for (let i = 0; i < words.length; i++) {
            if (abortRef.current) return text;
            text += (i === 0 ? '' : ' ') + words[i];
            setStreamedText(text);
            setState(prev => ({ ...prev, progress: Math.round(((i + 1) / words.length) * 100) }));
            await new Promise(r => setTimeout(r, 30 + Math.random() * 40));
        }

        setState({ isGenerating: false, isThinking: false, isStreaming: false, progress: 100 });
        options?.onComplete?.(text);
        return text;
    }, [options]);

    const abort = useCallback(() => {
        abortRef.current = true;
        setState({ isGenerating: false, isThinking: false, isStreaming: false, progress: 0 });
    }, []);

    const reset = useCallback(() => {
        setStreamedText('');
        setState({ isGenerating: false, isThinking: false, isStreaming: false, progress: 0 });
    }, []);

    return { ...state, streamedText, generate, abort, reset };
}
