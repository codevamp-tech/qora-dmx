import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase/client';

export const runtime = 'nodejs';

const SYSTEM_INSTRUCTION = `You are an AI assistant with access to a knowledge base.
Your job is to answer questions using ONLY the provided documents and/or URLs.
- If the answer is found in the knowledge base, cite the source clearly.
- If the answer is NOT in the knowledge base, say: "I don't have information about that in your knowledge base."
- Be concise, factual, and helpful.
- At the very end of your response, output a single line in this exact format (replace with actual sources used):
[SOURCES]{"sources":["source name 1","source name 2"]}[/SOURCES]`;

export async function POST(request: NextRequest) {
    try {
        const { message, workspaceId, history = [] } = await request.json();

        if (!message || !workspaceId) {
            return NextResponse.json({ error: 'message and workspaceId are required' }, { status: 400 });
        }

        const apiKey = process.env.GOOGLE_API_KEY;
        if (!apiKey) {
            return NextResponse.json({ error: 'Google API key not configured' }, { status: 500 });
        }

        const { GoogleGenAI } = await import('@google/genai');
        const ai = new GoogleGenAI({ apiKey });

        // 1. Fetch the workspace's File Search Store name and all its documents
        const [wsResult, docsResult] = await Promise.all([
            supabase.from('workspaces').select('file_search_store_name').eq('id', workspaceId).single(),
            supabase.from('documents').select('name, type, url, tags, status').eq('workspace_id', workspaceId).eq('status', 'indexed'),
        ]);

        const fileSearchStoreName = wsResult.data?.file_search_store_name ?? null;
        const allDocs = docsResult.data ?? [];

        const fileDocs = allDocs.filter((d) => d.type !== 'url');
        const urlDocs = allDocs.filter((d) => d.type === 'url' && d.url);

        // 2. Build tools array
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const tools: any[] = [];

        if (fileDocs.length > 0 && fileSearchStoreName) {
            tools.push({
                fileSearch: {
                    fileSearchStoreNames: [fileSearchStoreName],
                },
            });
        }

        if (urlDocs.length > 0) {
            tools.push({ urlContext: {} });
        }

        // 3. Build user message text — embed URL list so the model knows which pages to fetch
        let userMessageText = message;
        if (urlDocs.length > 0) {
            const urlList = urlDocs.map((d) => d.url).join('\n');
            userMessageText = `${message}\n\nKnowledge base URLs to use as context:\n${urlList}`;
        }

        // 4. Build multi-turn history contents
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const contents: any[] = [];

        // Add prior history (last 10 turns max to keep token count reasonable)
        const recentHistory = history.slice(-10);
        for (const msg of recentHistory) {
            contents.push({
                role: msg.role === 'user' ? 'user' : 'model',
                parts: [{ text: msg.content }],
            });
        }

        // Add current user message
        contents.push({
            role: 'user',
            parts: [{ text: userMessageText }],
        });

        // 5. Call Gemini with streaming — use gemini-2.5-flash for tool support
        const response = await ai.models.generateContentStream({
            model: 'gemini-2.5-flash',
            contents,
            config: {
                systemInstruction: SYSTEM_INSTRUCTION,
                ...(tools.length > 0 ? { tools } : {}),
            },
        });

        // 6. Stream text back to the client
        const encoder = new TextEncoder();
        const stream = new ReadableStream({
            async start(controller) {
                try {
                    let fullText = '';
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    let lastChunk: any = null;
                    for await (const chunk of response) {
                        lastChunk = chunk;
                        const text = chunk.text ?? '';
                        if (text) {
                            fullText += text;
                            controller.enqueue(encoder.encode(text));
                        }
                    }

                    // If the model didn't include a [SOURCES] block, extract grounding metadata
                    // from the last received chunk (where grounding data lives in streaming responses)
                    if (!fullText.includes('[SOURCES]') && lastChunk) {
                        const grounding = lastChunk?.candidates?.[0]?.groundingMetadata;
                        if (grounding) {
                            // eslint-disable-next-line @typescript-eslint/no-explicit-any
                            const chunks = (grounding.groundingChunks ?? []) as any[];
                            const sourceNames: string[] = chunks
                                .map((c) => c.retrievedContext?.title ?? c.web?.title ?? c.web?.uri ?? null)
                                .filter(Boolean);

                            if (sourceNames.length > 0) {
                                const sourcesJson = `\n[SOURCES]${JSON.stringify({ sources: sourceNames })}[/SOURCES]`;
                                controller.enqueue(encoder.encode(sourcesJson));
                            }
                        }
                    }

                    controller.close();
                } catch (err) {
                    console.error('Streaming error:', err);
                    controller.error(err);
                }
            },
        });

        return new NextResponse(stream, {
            headers: {
                'Content-Type': 'text/plain; charset=utf-8',
                'Transfer-Encoding': 'chunked',
            },
        });

    } catch (error) {
        console.error('Chat API error:', error);
        return NextResponse.json({ error: 'Chat generation failed' }, { status: 500 });
    }
}
