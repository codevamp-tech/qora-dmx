import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase/client';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
    try {
        const { topic, transformation, originalText, systemPrompt, workspaceId, workspaceData, history } = await request.json();

        // Check for API key
        const apiKey = process.env.GOOGLE_API_KEY;

        if (!apiKey) {
            return NextResponse.json({ error: 'API key not configured' }, { status: 500 });
        }

        const { GoogleGenAI } = await import('@google/genai');
        const ai = new GoogleGenAI({ apiKey });

        // Get the File Search Store name from the workspace context
        const fileSearchStoreName = workspaceData?.file_search_store_name ?? null;

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const tools: any[] = [];
        if (fileSearchStoreName && (!history || history.length === 0)) {
            tools.push({ fileSearch: { fileSearchStoreNames: [fileSearchStoreName] } });
        }

        const SYSTEM_INSTRUCTION = `You are an expert Copywriter and Editor with access to a knowledge base.
Your job is to rewrite and transform content based on the user's specific transformation request, using the provided documents as brand context.
You MUST format your entire response in clear Markdown format. Do not use conversational filler before or after the text. Provide only the finalized piece of text.`;

        let baseMessage = '';
        if (originalText && transformation) {
            baseMessage = `Please rewrite the following content to be more ${transformation}.\n\nOriginal Text:\n"${originalText}"`;
        } else if (topic) {
            // Fallback for magic edit generic prompting
            baseMessage = topic;
        }

        const contents = [];

        // Add history for conversational continuity (e.g., Magic Edits)
        if (history && history.length > 0) {
            contents.push(...history);
        }

        contents.push({
            role: 'user',
            parts: [
                { text: baseMessage }
            ]
        });

        // Full system scope rules
        const fullSystemPrompt = `${SYSTEM_INSTRUCTION}\n\n${systemPrompt || ''}`;

        const response = await ai.models.generateContentStream({
            model: 'gemini-2.5-flash',
            contents: contents,
            config: {
                systemInstruction: fullSystemPrompt,
                ...(tools.length > 0 ? { tools } : {}),
            },
        });

        // Stream the response out as plain marked text
        const encoder = new TextEncoder();
        const stream = new ReadableStream({
            async start(controller) {
                try {
                    for await (const chunk of response) {
                        const text = chunk.text || '';
                        if (text) {
                            controller.enqueue(encoder.encode(text));
                        }
                    }
                    controller.close();
                } catch (err) {
                    controller.error(err);
                }
            },
        });

        return new NextResponse(stream, {
            headers: {
                'Content-Type': 'text/markdown; charset=utf-8',
                'Transfer-Encoding': 'chunked',
            },
        });

    } catch (error) {
        console.error('API Error:', error);
        return NextResponse.json({ error: 'Generation failed' }, { status: 500 });
    }
}
