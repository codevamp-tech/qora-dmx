import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase/client';

export const runtime = 'nodejs';

// Mock AI generation for demo — replace with Google Gemini in production
const mockResponses: Record<string, string> = {
    default: `Here are your AI-generated results:

## Variant 1: Bold & Direct
**Headline:** Transform Your Career in 90 Days
**Primary Text:** Join 50,000+ professionals who upgraded their skills with industry-expert-led courses. Flexible schedules, real projects, top-tier mentors.
**CTA:** Start Learning Now
**Hook:** "Still stuck in the same role? Your competition isn't waiting."

---

## Variant 2: Social Proof
**Headline:** Where Top Companies Find Talent
**Primary Text:** Our graduates work at Google, Microsoft, and Amazon. 45% average salary increase. 200+ hiring partners. Your transformation starts here.
**CTA:** Explore Programs
**Hook:** "30,000 career transformations. Yours could be next."

---

## Variant 3: Urgency
**Headline:** Limited Seats — Batch Starting Soon
**Primary Text:** Industry-relevant tech skills. Live projects. Career support. Don't miss the next batch — seats fill fast.
**CTA:** Reserve Your Spot
**Hook:** "The best investment you'll make this year isn't in crypto."

---

## Variant 4: Value-First
**Headline:** Learn Tech Skills That Actually Pay
**Primary Text:** From Full-Stack to AI/ML — courses designed by ex-Google & Amazon engineers. Real skills for real careers.
**CTA:** See Curriculum
**Hook:** "Your degree taught you theory. We teach you what companies actually need."

---

## Variant 5: Emotional
**Headline:** Your Dream Tech Career Starts Here
**Primary Text:** Whether you're switching careers or leveling up — personalized learning paths, mentorship, and placement support await.
**CTA:** Begin Your Journey
**Hook:** "Everyone has a 'what if' moment. Make this yours."`,
};

export async function POST(request: NextRequest) {
    try {
        const { prompt, systemPrompt, workspaceId } = await request.json();

        // Check for API key
        const apiKey = process.env.GOOGLE_API_KEY;

        if (apiKey) {
            // Production: Use Google Gemini
            try {
                const { GoogleGenAI } = await import('@google/genai');
                const ai = new GoogleGenAI({ apiKey });

                // 1. Fetch RAG Context from Supabase for the active workspace
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                let fileParts: any[] = [];
                if (workspaceId) {
                    const { data: docs } = await supabase
                        .from('documents')
                        .select('url, type')
                        .eq('workspace_id', workspaceId)
                        .not('url', 'is', null);

                    if (docs && docs.length > 0) {
                        fileParts = docs
                            // Only include valid Google Gen AI URIs
                            .filter(d => d.url && d.url.includes('generativelanguage.googleapis.com'))
                            .map(doc => ({
                                fileData: {
                                    fileUri: doc.url,
                                    mimeType: doc.type
                                }
                            }));
                    }
                }

                // 2. Build High-Context Array for Gemini
                const contents = [
                    {
                        role: 'user',
                        parts: [
                            ...fileParts,
                            { text: prompt }
                        ]
                    }
                ];

                const response = await ai.models.generateContentStream({
                    model: 'gemini-2.0-flash',
                    contents: contents,
                    config: {
                        systemInstruction: systemPrompt || 'You are an expert AI assistant.',
                    },
                });

                // Stream the response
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
                        'Content-Type': 'text/plain; charset=utf-8',
                        'Transfer-Encoding': 'chunked',
                    },
                });
            } catch (aiError) {
                console.error('AI generation error:', aiError);
                // Fall through to mock
            }
        }

        // Demo mode: Stream mock response
        const mockText = mockResponses.default;
        const encoder = new TextEncoder();
        const stream = new ReadableStream({
            async start(controller) {
                const words = mockText.split(' ');
                for (const word of words) {
                    controller.enqueue(encoder.encode(word + ' '));
                    await new Promise((r) => setTimeout(r, 25));
                }
                controller.close();
            },
        });

        return new NextResponse(stream, {
            headers: {
                'Content-Type': 'text/plain; charset=utf-8',
                'Transfer-Encoding': 'chunked',
            },
        });
    } catch (error) {
        console.error('API Error:', error);
        return NextResponse.json({ error: 'Generation failed' }, { status: 500 });
    }
}
