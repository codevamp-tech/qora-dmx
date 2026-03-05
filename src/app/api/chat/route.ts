import { NextRequest, NextResponse } from 'next/server';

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
        const { message, workspaceId, workspaceData, history = [] } = await request.json();

        if (!message || !workspaceId) {
            return NextResponse.json({ error: 'message and workspaceId are required' }, { status: 400 });
        }

        const apiKey = process.env.GOOGLE_API_KEY;
        if (!apiKey) {
            return NextResponse.json({ error: 'Google API key not configured' }, { status: 500 });
        }

        const { GoogleGenAI } = await import('@google/genai');
        const ai = new GoogleGenAI({ apiKey });

        // 1. Fetch the workspace's File Search Store name from client data
        const fileSearchStoreName = workspaceData?.file_search_store_name ?? null;

        // 2. Build tools — all documents (files AND URLs) are now indexed in the File Search Store,
        //    so a single fileSearch call covers the entire workspace knowledge base.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const tools: any[] = [];
        if (fileSearchStoreName) {
            tools.push({
                fileSearch: {
                    fileSearchStoreNames: [fileSearchStoreName],
                },
            });
        }

        // 3. Build multi-turn history contents
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const contents: any[] = [];
        const recentHistory = history.slice(-10);
        for (const msg of recentHistory) {
            contents.push({
                role: msg.role === 'user' ? 'user' : 'model',
                parts: [{ text: msg.content }],
            });
        }
        contents.push({ role: 'user', parts: [{ text: message }] });

        // 4. Single streaming call — no dual-tool workaround needed anymore
        const response = await ai.models.generateContentStream({
            model: 'gemini-2.5-flash',
            contents,
            config: {
                systemInstruction: SYSTEM_INSTRUCTION,
                ...(tools.length > 0 ? { tools } : {}),
            },
        });

        // 5. Stream text back to the client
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
