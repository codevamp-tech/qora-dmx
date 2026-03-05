import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase/client';

export const runtime = 'nodejs';

// --- Dynamic SEO system prompt builder ---
function buildSystemPrompt(workspace: {
    business_name?: string;
    brand_name?: string;
    vertical?: string;
    target_audience?: string;
    brand_voice?: string;
    brand_tone_rules?: string[] | string;
    brand_restricted_claims?: string[] | string;
    brand_compliance_notes?: string;
}, customSystemPrompt?: string): string {

    const toneRules: string[] = Array.isArray(workspace.brand_tone_rules)
        ? workspace.brand_tone_rules
        : (typeof workspace.brand_tone_rules === 'string'
            ? JSON.parse(workspace.brand_tone_rules || '[]')
            : []);

    const restrictedClaims: string[] = Array.isArray(workspace.brand_restricted_claims)
        ? workspace.brand_restricted_claims
        : (typeof workspace.brand_restricted_claims === 'string'
            ? JSON.parse(workspace.brand_restricted_claims || '[]')
            : []);

    const brandSection = `
## Brand & Business Context
- **Business:** ${workspace.business_name || workspace.brand_name || 'Not specified'}
- **Industry / Vertical:** ${workspace.vertical || 'General'}
- **Target Audience:** ${workspace.target_audience || 'General audience'}
- **Brand Voice:** ${workspace.brand_voice || 'Professional and informative'}
${toneRules.length > 0 ? `- **Tone Rules:** ${toneRules.join('; ')}` : ''}
${restrictedClaims.length > 0 ? `- **Never claim or imply:** ${restrictedClaims.join('; ')}` : ''}
${workspace.brand_compliance_notes ? `- **Compliance Notes:** ${workspace.brand_compliance_notes}` : ''}
`.trim();

    const seoSection = `
## SEO Writing Rules (Follow Every Rule Without Exception)

### Structure
- Write a compelling, keyword-rich **H1 title** (50–60 characters ideal).
- Use a logical heading hierarchy: H1 → H2 → H3. Never skip levels.
- Include a **meta description** at the very top of the output in this exact format:
  \`<!-- META: <150-char meta description here> -->\`
- Add a **TL;DR / Key Takeaways** section near the top (3–5 bullet points) for featured snippet targeting.
- Use **short paragraphs** (2–4 sentences max). No walls of text.
- Include a clear **conclusion** with a call-to-action (CTA) relevant to ${workspace.business_name || 'the brand'}.

### Keyword Usage
- Naturally integrate the primary keyword in: the H1, first 100 words, at least 2–3 subheadings, and the conclusion.
- Use semantic/LSI keywords throughout — never keyword-stuff.
- Bold the primary keyword on its **first occurrence only**.

### Content Quality
- Minimum 1200 words unless instructed otherwise. Aim for depth and comprehensiveness.
- Write for the **target audience**: ${workspace.target_audience || 'general readers'}. Match their vocabulary and knowledge level.
- Answer the **search intent** directly and early. Don't bury the lede.
- Include **statistics, facts, or data points** where relevant (cite sources inline if using URLs from the knowledge base).
- Use **transition words** for readability (e.g., "Furthermore," "As a result," "In contrast").
- Avoid filler phrases like "In today's world," "In this article we will," "It's important to note."

### Formatting for Readability & Rich Results
- Use **bullet lists and numbered lists** where it improves scannability.
- Add a **FAQ section** at the end (4–6 questions) targeting long-tail queries related to the topic. Use this format:
  \`### Frequently Asked Questions\`
  \`**Q: ...**\`
  \`A: ...\`
- Suggest **internal link anchors** using this format: \`[anchor text](#slug-placeholder)\` where contextually relevant.
- Where appropriate, include a **comparison table** in Markdown.

### Tone & Voice
- Match the brand voice: **${workspace.brand_voice || 'Professional, authoritative, and helpful'}**.
- Write in **second person** ("you", "your") to engage the reader directly.
- Be authoritative but approachable. Avoid jargon unless the audience is expert-level.

### Output Format
- Output **only** the article content in Markdown. No preamble, no meta-commentary, no "Here is your article:" intro.
- The meta description comment must be the very first line.
- Do not wrap the output in a code block.
`.trim();

    const customSection = customSystemPrompt
        ? `\n## Additional Instructions from the User\n${customSystemPrompt}`
        : '';

    return `You are an expert SEO Content Strategist and Blog Writer.

${brandSection}

${seoSection}
${customSection}

Always use the provided knowledge base documents and/or URLs as your primary source of context and facts. Ground every claim in the source material where possible.`;
}

export async function POST(request: NextRequest) {
    try {
        const { topic, keywords, type, workspaceId, systemPrompt, history = [], isMagicEdit = false, workspaceData = null } = await request.json();

        if (!topic) {
            return NextResponse.json({ error: 'topic is required' }, { status: 400 });
        }

        const apiKey = process.env.GOOGLE_API_KEY;
        if (!apiKey) {
            return NextResponse.json({ error: 'Google API key not configured' }, { status: 500 });
        }

        const { GoogleGenAI } = await import('@google/genai');
        const ai = new GoogleGenAI({ apiKey });

        // Use client-provided workspace data if available — avoids a redundant Supabase round-trip.
        // The client already has this in its Zustand store from app initialization.
        let workspace = workspaceData;
        const tools: any[] = [];
        let urlDocs: any[] = [];

        // 1. Get the File Search Store name from the workspace context
        const fileSearchStoreName = workspace?.file_search_store_name ?? null;

        if (fileSearchStoreName && !isMagicEdit) {
            tools.push({ fileSearch: { fileSearchStoreNames: [fileSearchStoreName] } });
        }

        // 3. Build the user message
        let baseMessage = '';
        if (isMagicEdit) {
            baseMessage = `You previously generated content, and the user has requested some changes.\n\nUser Request: ${topic}`;
        } else {
            baseMessage = `Generate a comprehensive, fully SEO-optimized ${type || 'blog'} article about: "${topic}".`;
            if (keywords) {
                baseMessage += `\n\n**Primary keyword to target:** ${keywords}`;
            }
            baseMessage += `\n\nRemember: This content is for **${workspace.business_name || workspace.brand_name || 'the brand'}** targeting **${workspace.target_audience || 'their audience'}** in the **${workspace.vertical || 'general'}** space.`;
        }

        // 4. Build multi-turn conversation history
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const contents: any[] = [];

        const recentHistory = history.slice(-4);
        for (const msg of recentHistory) {
            contents.push({
                role: msg.role === 'user' ? 'user' : 'model',
                parts: [{ text: msg.content }],
            });
        }

        contents.push({
            role: 'user',
            parts: [{ text: baseMessage }],
        });

        // 5. Build the final system prompt dynamically from workspace data
        const finalSystemPrompt = buildSystemPrompt(workspace, systemPrompt);

        // 6. Call Gemini with streaming
        const response = await ai.models.generateContentStream({
            model: 'gemini-2.5-flash',
            contents,
            config: {
                systemInstruction: finalSystemPrompt,
                ...(tools.length > 0 ? { tools } : {}),
            },
        });

        // 7. Stream text back to the client
        const encoder = new TextEncoder();
        const stream = new ReadableStream({
            async start(controller) {
                try {
                    for await (const chunk of response) {
                        const text = chunk.text ?? '';
                        if (text) {
                            controller.enqueue(encoder.encode(text));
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
        console.error('Blog generation API error:', error);
        return NextResponse.json({ error: 'Blog generation failed' }, { status: 500 });
    }
}