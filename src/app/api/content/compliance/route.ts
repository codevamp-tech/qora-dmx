import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

function buildSystemPrompt(workspace: any): string {
    const toneRules: string[] = Array.isArray(workspace?.brand?.toneRules)
        ? workspace.brand.toneRules
        : [];

    const restrictedClaims: string[] = Array.isArray(workspace?.brand?.restrictedClaims)
        ? workspace.brand.restrictedClaims
        : [];

    const complianceNotes = workspace?.brand?.complianceNotes || '';

    return `You are an expert Legal and Compliance Reviewer for marketing content.

## Brand & Business Context
- **Business:** ${workspace?.businessName || workspace?.brand?.name || 'Not specified'}
- **Industry / Vertical:** ${workspace?.vertical || 'General'}
- **Target Audience:** ${workspace?.targetAudience || 'General audience'}
${toneRules.length > 0 ? `- **Tone Rules:** ${toneRules.join('; ')}` : ''}
${restrictedClaims.length > 0 ? `- **Never claim or imply:** ${restrictedClaims.join('; ')}` : ''}
${complianceNotes ? `- **Compliance Notes:** ${complianceNotes}` : ''}

## Your Task
Review the provided marketing content for compliance issues. Check specifically for:
- Medical or health claims that are not fully substantiated
- Legal or financial claims that violate regulations
- Overpromising language or guaranteed ROIs
- Policy violations according to the provided Compliance Notes
- Brand inconsistency with the Tone Rules and Restricted Claims

## Output Format
For each issue found, provide a standardized report in Markdown format:
1. **Flagged Text:** [exact quote]
2. **Issue Type:** [e.g., Medical Claim, Legal Risk, Tone Violation]
3. **Severity:** [Low / Medium / High]
4. **Explanation:** [Why this is an issue based on the brand context and compliance notes]
5. **Suggested Fix:** [A compliant alternative string]

If absolutely NO issues are found based on the provided context, state clearly exactly:
"The content passes compliance review based on the provided guidelines. No major issues found."`;
}

export async function POST(request: NextRequest) {
    try {
        const { text, workspaceData } = await request.json();

        if (!text) {
            return NextResponse.json({ error: 'Text content is required' }, { status: 400 });
        }

        const apiKey = process.env.GOOGLE_API_KEY;
        if (!apiKey) {
            return NextResponse.json({ error: 'Google API key not configured' }, { status: 500 });
        }

        const { GoogleGenAI } = await import('@google/genai');
        const ai = new GoogleGenAI({ apiKey });

        const baseMessage = `Please review this marketing content for compliance:\n\n${text}`;

        const finalSystemPrompt = buildSystemPrompt(workspaceData || {});

        const response = await ai.models.generateContentStream({
            model: 'gemini-2.5-flash',
            contents: [{ role: 'user', parts: [{ text: baseMessage }] }],
            config: {
                systemInstruction: finalSystemPrompt,
            },
        });

        const encoder = new TextEncoder();
        const stream = new ReadableStream({
            async start(controller) {
                try {
                    for await (const chunk of response) {
                        const textChunk = chunk.text ?? '';
                        if (textChunk) {
                            controller.enqueue(encoder.encode(textChunk));
                        }
                    }
                    controller.close();
                } catch (err) {
                    console.error('Streaming error:', err);
                    controller.error(err);
                }
            }
        });

        return new NextResponse(stream, {
            headers: {
                'Content-Type': 'text/plain; charset=utf-8',
                'Transfer-Encoding': 'chunked',
            },
        });

    } catch (error) {
        console.error('Compliance checker API error:', error);
        return NextResponse.json({ error: 'Compliance checking failed' }, { status: 500 });
    }
}
