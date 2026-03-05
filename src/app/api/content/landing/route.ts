import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase/client';

export const runtime = 'nodejs';

function buildLandingPrompt(workspace: {
    business_name?: string;
    brand_name?: string;
    vertical?: string;
    target_audience?: string;
    brand_voice?: string;
    brand_colors?: string[] | string;
    brand_tone_rules?: string[] | string;
    brand_restricted_claims?: string[] | string;
    brand_compliance_notes?: string;
} | null): string {
    if (!workspace) return '';

    const colors: string[] = Array.isArray(workspace.brand_colors)
        ? workspace.brand_colors
        : (typeof workspace.brand_colors === 'string' ? JSON.parse(workspace.brand_colors || '[]') : []);

    const toneRules: string[] = Array.isArray(workspace.brand_tone_rules)
        ? workspace.brand_tone_rules
        : (typeof workspace.brand_tone_rules === 'string' ? JSON.parse(workspace.brand_tone_rules || '[]') : []);

    const restrictedClaims: string[] = Array.isArray(workspace.brand_restricted_claims)
        ? workspace.brand_restricted_claims
        : (typeof workspace.brand_restricted_claims === 'string' ? JSON.parse(workspace.brand_restricted_claims || '[]') : []);

    return `
## Brand & Workspace Context (MUST be applied to the design)
- **Brand / Business Name:** ${workspace.business_name || workspace.brand_name || 'Not specified'}
- **Industry / Vertical:** ${workspace.vertical || 'General'}
- **Target Audience:** ${workspace.target_audience || 'General audience'}
- **Brand Voice:** ${workspace.brand_voice || 'Professional and confident'}
${toneRules.length > 0 ? `- **Tone Rules:** ${toneRules.join('; ')}` : ''}
${restrictedClaims.length > 0 ? `- **Never claim or imply:** ${restrictedClaims.join('; ')}` : ''}
${workspace.brand_compliance_notes ? `- **Compliance Notes:** ${workspace.brand_compliance_notes}` : ''}
${colors.length > 0 ? `- **Brand Colors:** Use these exact hex colors as the primary palette: ${colors.join(', ')}. Build the entire color scheme around them — gradients, buttons, accents, highlights, and section backgrounds.` : ''}

> CRITICAL: The copy, tone, and entire page must feel like it was built specifically for **${workspace.business_name || workspace.brand_name || 'this brand'}** and its audience of **${workspace.target_audience || 'their target users'}**. Write every headline, benefit, and CTA with this audience in mind.
`.trim();
}

export async function POST(request: NextRequest) {
    try {
        const { objective, type, workspaceId, workspaceData } = await request.json();

        const apiKey = process.env.GOOGLE_API_KEY;

        if (!apiKey) {
            return NextResponse.json({ error: 'API key not configured' }, { status: 500 });
        }

        const { GoogleGenAI } = await import('@google/genai');
        const ai = new GoogleGenAI({ apiKey });

        // Get the File Search Store name from the workspace context
        const fileSearchStoreName = workspaceData?.file_search_store_name ?? null;

        // Build tools array
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const tools: any[] = [];
        if (fileSearchStoreName) {
            tools.push({ fileSearch: { fileSearchStoreNames: [fileSearchStoreName] } });
        }

        const brandContext = buildLandingPrompt(workspaceData);

        const SYSTEM_INSTRUCTION = `You are an expert Web Developer, Designer, and Conversion Copywriter.
Your job is to generate a complete, beautifully designed, brand-specific Landing Page.

${brandContext ? brandContext + '\n' : ''}
## Design Requirements
- Generate standard HTML5.
- Use Tailwind CSS via inline classes for ALL styling.
- Use modern design trends: smooth gradients, glassmorphism (backdrop-blur), rounded corners, soft shadows.
- If brand colors are provided, build the ENTIRE color palette around them. Use them for hero gradients, buttons, accents, highlights, and section backgrounds.
- If no brand colors are provided, choose a bold, vibrant, cohesive palette that fits the vertical.
- Use semantic HTML tags (header, section, nav, footer, etc.).
- The page MUST be fully responsive (sm:, md:, lg: prefixes).
- Use Google Fonts via a <link> tag — pick a modern typeface (e.g. Inter, Plus Jakarta Sans, Outfit) that fits the brand voice.
- Include Font Awesome via CDN for icons where appropriate.

## Required Landing Page Sections
1. **Navigation bar** — brand name/logo on left, CTA button on right
2. **Hero** — bold headline, subheadline tailored to the target audience, primary CTA button
3. **Social Proof** — logos row or "trusted by X companies" strip
4. **Features / Benefits** — 3–6 icon cards with benefit-first copy
5. **Testimonials** — 2–3 quote cards with realistic names and roles
6. **FAQ** — 4–5 accordion-style questions (use JS to toggle open/close)
7. **Final CTA section** — strong closing argument + CTA button
8. **Footer** — links, copyright

## Copy Rules
- Write benefit-first, audience-specific copy. No lorem ipsum.
- Every headline should speak directly to the target audience's pain or desire.
- CTAs must be action-oriented and specific (e.g. "Start Your Free Trial" not just "Sign Up").

## Output Rules
- Return ONLY the raw HTML. Do not wrap in markdown code blocks.
- Start immediately with <!DOCTYPE html>.
- Include <script src="https://cdn.tailwindcss.com"></script> in the head.`;

        const userMessage = `Create a visually stunning ${type} landing page with the following objective:\n\n${objective}`;

        const response = await ai.models.generateContentStream({
            model: 'gemini-2.5-flash',
            contents: [
                {
                    role: 'user',
                    parts: [
                        { text: userMessage }
                    ]
                }
            ],
            config: {
                systemInstruction: SYSTEM_INSTRUCTION,
                ...(tools.length > 0 ? { tools } : {}),
            },
        });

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
                'Content-Type': 'text/html; charset=utf-8',
                'Transfer-Encoding': 'chunked',
            },
        });

    } catch (error) {
        console.error('API Error:', error);
        return NextResponse.json({ error: 'Generation failed' }, { status: 500 });
    }
}
