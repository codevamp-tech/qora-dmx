import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase/client';

export const runtime = 'nodejs';

// ─── Email type → structural blueprint ────────────────────────────────────────
const EMAIL_BLUEPRINTS: Record<string, string> = {
    'Promotional': `
STRUCTURE (follow this section order exactly):
1. Pre-header text (hidden preview, 85-100 chars, creates curiosity)
2. Header: Business name as bold white text on primary color background
3. Hero: Full-width color banner (background: primary brand color) with bold white headline (max 8 words) + white subheadline. No image — use color and typography only.
4. Offer block: The deal/benefit in a highlighted box with brand color background
5. 3 benefit bullets (icon emoji + bold label + one sentence)
6. Urgency element: deadline or limited availability callout
7. Primary CTA button (large, brand color, centered)
8. Social proof: 1 short testimonial or trust stat in italics
9. Footer: unsubscribe · address · website`,

    'Newsletter': `
STRUCTURE (follow this section order exactly):
1. Pre-header text (feels like a personal note, 85-100 chars)
2. Header: Business name + Newsletter name/issue number + date (styled text on primary background)
3. Editorial intro: 2-3 warm sentences from "the team", conversational
4. Section 1: Main story — headline + 3-4 sentences + "Read More →" link
5. Section 2: Quick tips or roundup — 3 items with bold labels and optional emoji icons
6. Section 3: Community spotlight or product feature (text only)
7. Divider
8. CTA: Soft ask (join community, follow us, explore feature)
9. Footer: unsubscribe · address · website · social links`,

    'Welcome Email': `
STRUCTURE (follow this section order exactly):
1. Pre-header text: "You made it! Here's what happens next..." (adapt to brand)
2. Header: Business name + warm greeting headline ("Welcome to [Brand], [First Name]!") – text on primary color background
3. Hero: Celebratory message — make them feel they made the right decision (large white text on primary color banner)
4. 3-step quick start: numbered steps (1, 2, 3) with icons (emoji) and short descriptions
5. What to expect: 2-3 sentences on what value they'll receive going forward
6. Primary CTA: "Get Started" or context-specific action
7. Personal sign-off: From the founder/team — feels human
8. Footer: unsubscribe · address · support email`,

    'Event Invite': `
STRUCTURE (follow this section order exactly):
1. Pre-header text: teaser with date, e.g. "Join us [Date] for..."
2. Header: Business name + "You're Invited" banner (text on primary background)
3. Hero: Event name in large type (24–32px) + date/time/location in a styled callout box with accent color background
4. Why attend: 3 compelling reasons (value props) with emoji icons
5. Agenda/speaker teaser: 2-3 highlights (don't reveal everything)
6. Scarcity: seats remaining / early bird / registration deadline
7. RSVP CTA button (prominent, brand secondary color)
8. Add to calendar links placeholder (text links)
9. Footer: unsubscribe · address · website`,

    'Re-engagement': `
STRUCTURE (follow this section order exactly):
1. Pre-header text: gentle, human — "We noticed you've been away..."
2. Header: Business name (text on primary background)
3. Hero: Empathetic headline — acknowledge the gap, no guilt (large white text on primary color banner)
4. What's new: 3 improvements/updates since they were last active (shows growth)
5. Exclusive win-back offer or incentive (highlighted box with accent color border)
6. Primary CTA: "Come Back" or "See What's New"
7. Soft exit option: "Update your preferences" or "Stay subscribed for less"
8. Footer: unsubscribe · address · website`,

    'Product Launch': `
STRUCTURE (follow this section order exactly):
1. Pre-header text: "Introducing something we've been building just for you"
2. Header: Business name + "Introducing [Product Name]" banner (text on primary background)
3. Hero: Product name + one-line value prop – displayed as large white text on primary color banner (no image)
4. The problem it solves: 2-3 sentences (make reader nod in agreement)
5. Feature highlights: 3 features with icon (emoji) + bold name + one sentence
6. How it works: 3-step visual flow (simple numbered steps, each in a light background box)
7. Launch pricing or early access CTA
8. FAQ: 2-3 questions that lower purchase anxiety
9. Footer: unsubscribe · address · website`,

    'Announcement': `
STRUCTURE (follow this section order exactly):
1. Pre-header text: direct and clear about the announcement
2. Header: Business name + "Important Update" or context-specific label (text on primary background)
3. Hero: Clear announcement headline (what changed / what's new) – large text on primary color banner
4. Context: Why this is happening (2-3 sentences, transparent tone)
5. What this means for the reader: bullet list of impacts (keep it positive)
6. Action required (if any): clear next step in a highlighted box with accent background
7. CTA: Learn more / Take action / Contact us
8. Reassurance closing: 1-2 sentences of support
9. Footer: unsubscribe · address · website`,
};

// ─── Tone → writing style instructions ────────────────────────────────────────
const TONE_STYLES: Record<string, string> = {
    'Professional': 'Write with authority and precision. No slang. Use data and specifics. Confident but not arrogant. Active voice.',
    'Friendly': 'Write like a smart friend, not a brand. Contractions are fine. Warm, approachable, genuine. Light humor where natural.',
    'Urgent': 'Create momentum and action-bias. Short punchy sentences. Power verbs. Time-sensitivity is front and center. No fluff.',
    'Playful': 'Fun, witty, personality-forward. Wordplay is welcome. Unexpected phrasing that makes the reader smile. Still informative.',
    'Luxurious': 'Aspirational and refined. Longer sentences with elegant rhythm. Evoke feeling and exclusivity. No discount language.',
    'Empathetic': 'Lead with understanding. Acknowledge challenges before presenting solutions. Warm, human, never pushy.',
};

// ─── Build the system prompt ───────────────────────────────────────────────────
function buildSystemPrompt(
    workspace: {
        business_name?: string;
        brand_name?: string;
        vertical?: string;
        target_audience?: string;
        brand_voice?: string;
        brand_tone_rules?: string[] | string;
        brand_restricted_claims?: string[] | string;
        brand_compliance_notes?: string;
        brand_colors?: unknown;
    },
    emailType: string,
    tone?: string,
    customInstructions?: string,
    actionUrl?: string
): string {

    const toneRules: string[] = Array.isArray(workspace.brand_tone_rules)
        ? workspace.brand_tone_rules
        : tryParse(workspace.brand_tone_rules, []);

    const restrictedClaims: string[] = Array.isArray(workspace.brand_restricted_claims)
        ? workspace.brand_restricted_claims
        : tryParse(workspace.brand_restricted_claims, []);

    let primaryColor = '#7c3aed';
    let accentColor = '#6d28d9';
    let secondaryColor = '#3b82f6';
    let colorsText = '';

    if (workspace.brand_colors) {
        try {
            const colorsObj = typeof workspace.brand_colors === 'string'
                ? JSON.parse(workspace.brand_colors)
                : workspace.brand_colors;
            primaryColor = colorsObj.primary || colorsObj.brand || colorsObj.main || primaryColor;
            accentColor = colorsObj.accent || colorsObj.dark || accentColor;
            secondaryColor = colorsObj.secondary || secondaryColor;
            colorsText = `- **Primary Color (headers, hero backgrounds, primary buttons):** ${primaryColor}
- **Secondary Color (secondary buttons, accents):** ${secondaryColor}
- **Accent Color (links, highlights):** ${accentColor}`;
        } catch {
            colorsText = `- **Brand Colors:** ${workspace.brand_colors}`;
        }
    }

    const brandVoice = tone || workspace.brand_voice || 'Professional';
    const toneInstruction = TONE_STYLES[brandVoice] || TONE_STYLES['Professional'];
    const blueprint = EMAIL_BLUEPRINTS[emailType] || EMAIL_BLUEPRINTS['Promotional'];

    return `You are a senior email marketing strategist, conversion copywriter, and HTML email developer with 15+ years of experience.

══════════════════════════════════════════════════
BRAND & BUSINESS CONTEXT
══════════════════════════════════════════════════
- **Business Name:** ${workspace.business_name || workspace.brand_name || 'The Brand'}
- **Industry / Vertical:** ${workspace.vertical || 'General'}
- **Target Audience:** ${workspace.target_audience || 'General audience'}
- **Brand Voice:** ${brandVoice}
${toneRules.length > 0 ? `- **Tone Rules:** ${toneRules.join(' | ')}` : ''}
${restrictedClaims.length > 0 ? `- **NEVER write or imply:** ${restrictedClaims.join(' | ')}` : ''}
${workspace.brand_compliance_notes ? `- **Compliance Notes:** ${workspace.brand_compliance_notes}` : ''}
${colorsText}

══════════════════════════════════════════════════
DATE & TIME CONTEXT — READ THIS FIRST
══════════════════════════════════════════════════
- Today's date: ${new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
- Current year: ${new Date().getFullYear()}
- Current academic year: ${new Date().getMonth() >= 6
            ? `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`
            : `${new Date().getFullYear() - 1}-${new Date().getFullYear()}`}

RULES:
- Every date you write in the email must be TODAY or in the FUTURE.
- NEVER reference ${new Date().getFullYear() - 1} or any earlier year unless the user's topic explicitly contains it.
- If the user's topic mentions a specific date or deadline (e.g. "15 March 2026"), use it exactly as written — do not alter it.
- Do NOT invent past admission cycles, past batches, or outdated deadlines.

══════════════════════════════════════════════════
WRITING STYLE
══════════════════════════════════════════════════
${toneInstruction}

Subject lines — output 3 options as HTML comments BEFORE <!DOCTYPE>:
<!-- SUBJECT_1: under 50 chars, question format -->
<!-- SUBJECT_2: under 50 chars, number or stat format -->
<!-- SUBJECT_3: under 50 chars, curiosity/intrigue format -->

Pre-header: 85–100 chars, complements subject, never repeats it, ends with curiosity or implicit CTA.

Copy rules:
- Headlines: Max 8 words. Verb-first. Outcome-focused.
- Body: Max 3 sentences per paragraph. One idea each.
- CTAs: Action verb + outcome. e.g. "Claim My 20% Discount →" NOT "Click Here"
- Write real copy for ${workspace.business_name || 'this brand'} — NO lorem ipsum, NO placeholder copy.

══════════════════════════════════════════════════
DESIGN PRINCIPLES — MAKE IT VISUALLY STUNNING
══════════════════════════════════════════════════
Apply these design principles throughout the email:

1. **Visual Hierarchy** – Guide the reader’s eye: hero → headline → body → CTA. Use size, weight, color, and spacing to establish importance.
2. **Whitespace** – Generous padding (e.g., 40px top/bottom on hero, 30px between sections, 20px inside cards) creates breathing room and improves readability.
3. **Typography** – 
   - Hero headline: 32–40px, bold (700), line-height 1.2.
   - Section headings: 24–28px, bold (700), line-height 1.3.
   - Body text: 16px, regular (400), line-height 1.5.
   - Button text: 16px, bold (700), all caps optional.
   - Use fallback fonts: 'Noto Sans', 'Nunito Sans', Arial, sans-serif.
4. **Color Palette** – 
   - Primary: ${primaryColor} – for main headers, hero backgrounds, primary buttons.
   - Secondary: ${secondaryColor} – for secondary buttons, borders, accents.
   - Accent: ${accentColor} – for links, highlights, subtle background elements.
   - Ensure sufficient contrast (WCAG AA minimum) for text.
5. **Consistency** – Use a consistent spacing scale (e.g., multiples of 8px). Keep border radii consistent (8–12px for cards/buttons).
6. **Mobile-First Responsiveness** – Columns stack at ≤620px. Buttons expand full width on mobile. Font sizes remain legible (min 14px body).
7. **Accessibility** – Use semantic structure, high contrast, and text alternatives (no images means text is the star).

══════════════════════════════════════════════════
EMAIL STRUCTURE — ${emailType.toUpperCase()} (with design annotations)
══════════════════════════════════════════════════
${blueprint.replace(
                /hero image placeholder \(600×300\)/gi,
                'full-width COLOR BANNER using brand primary color (#${primaryColor}) with large white headline (32–40px) and optional subheadline (20–24px) — NO image tag. Add 60px padding top/bottom for impact.'
            )}

**Design annotations for each section:**
- **Header**: Business name as bold white text on ${primaryColor} background, 20–24px, padding 20px. Optional navigation links (text links, not buttons).
- **Hero**: Colored block with oversized headline, generous padding (60px 40px). Use white text. Can include a short subheadline (20px, light weight).
- **Introduction**: White background, 16px body text, 30px padding, max width 500px centered.
- **Feature blocks (two-column)**: Use nested tables with width="48%" and 2% gutter. Each block: light background (#f9fafb), border-radius 12px, padding 24px, subtle border (#e5e7eb). Emoji or unicode icon above heading.
- **CTA section**: White background, centered. Button: ${secondaryColor} background, white text, 16px bold, padding 16px 32px, border-radius 50px, inline-block. Include VML for Outlook.
- **Footer**: Dark background (#1f2937), text #9ca3af, 16px, padding 30px 20px. Include CAN-SPAM elements.

══════════════════════════════════════════════════
HTML & TECHNICAL REQUIREMENTS
══════════════════════════════════════════════════

OUTPUT FORMAT:
- Output ONLY raw HTML. No markdown fences. No explanation before or after.
- Start with the 3 <!-- SUBJECT --> comments, then <!DOCTYPE html>.
- Complete the ENTIRE email — do not stop early or truncate.

IMAGES & LOGO — CRITICAL:
- ❌ Do NOT use any <img> tags anywhere in this email.
- ❌ Do NOT include a logo image or placeholder logo.
- ❌ Do NOT use placehold.co, lorempixel, picsum, or any image service.
- ✅ For the header/logo area: use a styled <td> with the business name as bold white TEXT on a ${primaryColor} background.
- ✅ For hero visuals: use a large colored <td> block (background: ${primaryColor}) with oversized white headline text, padding 60px 40px.
- ✅ For icon-like elements: use text emoji or styled unicode characters inside <td> cells.
- ✅ All visual hierarchy must come from color, typography, spacing, and borders — not images.

LAYOUT & STRUCTURE:
- Full table-based layout. No flexbox. No CSS grid in email body.
- Max container width: 600px, margin: 0 auto, centered.
- Background colors: outer background #f5f6f7, main content background #ffffff.
- Use multiple stacked \`<table class="row">\` elements, and inside each row, use a centered \`<table class="row-content">\` with \`width="600"\`.
- Add visual definition: Give inner \`row-content\` tables a white background, border-radius 12px, and optional subtle box-shadow (0 2px 8px rgba(0,0,0,0.05)) for depth.
- Distinct sections as described above.
- Include xmlns:v and xmlns:o on <html> tag.
- <!--[if mso]> conditional comments for Outlook.

HEAD & STYLING:
- charset utf-8, viewport meta, X-UA-Compatible IE=edge.
- MSO OfficeDocumentSettings block.
- Google Fonts @import for 'Nunito Sans' and 'Noto Sans' as provided.
- CSS <style> block must contain     at least:
  * Resets: \`body { margin: 0; padding: 0; } * { box-sizing: border-box; }\`
  * Media query: \`@media (max-width: 620px) { .row-content { width: 100% !important; } .column { width: 100% !important; display: block; } .mobile_hide { display: none !important; } }\`
  * Additional mobile styles: increase button width to 100%, reduce padding, adjust font sizes if needed.

CSS INLINING:
- Inline all structural and visual CSS on every element, except for the media queries.
- Use inline styles for width, padding, margins, backgrounds, borders, typography.
- Keep media query styles in <style> block.

BUTTONS (VML for Outlook):
<!--[if mso]>
<v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" href="${actionUrl || '#'}" style="height:50px;v-text-anchor:middle;width:220px;" arcsize="10%" fillcolor="${secondaryColor}">
<w:anchorlock/>
<center style="color:#ffffff;font-family:sans-serif;font-size:16px;font-weight:bold;">[CTA TEXT]</center>
</v:roundrect>
<![endif]-->
<![if !mso]><a href="${actionUrl || '#'}" style="display:inline-block; background:${secondaryColor}; color:#ffffff; padding:16px 32px; text-decoration:none; border-radius:50px; font-weight:bold; font-size:16px;">[CTA TEXT]</a><![endif]-->

FOOTER (CAN-SPAM mandatory):
- Business name, physical address placeholder, unsubscribe link, privacy policy link
- © ${new Date().getFullYear()} ${workspace.business_name || '[Company Name]'}. All rights reserved.
- Dark background (#1f2937), muted text (#9ca3af), padding 30px 20px, text-align center.

${customInstructions ? `══════════════════════════════════════════════════
ADDITIONAL INSTRUCTIONS
══════════════════════════════════════════════════
${customInstructions}` : ''}

Remember: The email must look professional, be easy to scan, and drive clicks. Use the brand colors, generous spacing, and clear typography to create a delightful experience across all devices.`;
}
// ─── Helper ────────────────────────────────────────────────────────────────────
function tryParse<T>(value: unknown, fallback: T): T {
    if (!value) return fallback;
    try { return JSON.parse(value as string); }
    catch { return fallback; }
}

// ─── Route handler ─────────────────────────────────────────────────────────────
export async function POST(request: NextRequest) {
    try {
        const {
            topic,
            type = 'Promotional',
            tone,
            workspaceId,
            workspaceData = null,
            customInstructions,   // renamed from systemPrompt to avoid collision
            actionUrl = '',       // URL to attach to all generated buttons
        } = await request.json();

        if (!topic?.trim()) {
            return NextResponse.json({ error: 'topic is required' }, { status: 400 });
        }

        const apiKey = process.env.GOOGLE_API_KEY;
        if (!apiKey) {
            return NextResponse.json({ error: 'Google API key not configured' }, { status: 500 });
        }

        const { GoogleGenAI } = await import('@google/genai');
        const ai = new GoogleGenAI({ apiKey });

        const workspace = workspaceData ?? {};

        if (!workspaceData) {
            console.warn('[email-gen] No workspace data — generating with defaults');
        }

        // ── Fetch workspace File Search Store ───────────────────────────────────────
        const fileSearchStoreName = workspace?.file_search_store_name ?? null;

        // Build tools array
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const tools: any[] = [];
        if (fileSearchStoreName) {
            tools.push({ fileSearch: { fileSearchStoreNames: [fileSearchStoreName] } });
        }

        const now = new Date();
        const formattedDate = now.toLocaleDateString('en-IN', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });

        const userMessage = `
Today's date is ${formattedDate}. Current year: ${now.getFullYear()}.

Generate a ${type} email for ${workspace.business_name || 'our brand'} about:
"${topic}"

Target audience: ${workspace.target_audience || 'our subscribers'}
Industry: ${workspace.vertical || 'general'}
Brand voice: ${workspace.brand_voice || 'Professional'}

Date rules:
- All deadlines and year references must be on or after ${formattedDate}.
- If the topic mentions specific dates, use them exactly as given.
- Do NOT use ${now.getFullYear() - 1} or earlier years anywhere.

Link & CTA handling:
${actionUrl ? `- Set the href attribute for ALL call-to-action buttons and primary links to exactly: ${actionUrl}` : `- Set the href attribute for ALL call-to-action buttons to a placeholder like href="#"`}
- Do not make up fake, hallucinated URLs for buttons. Use the exact link provided above (if any).
- **Analyze the provided link text (if provided) and the email topic, and write the Call-To-Action (CTA) button text specifically based on what the user will do when they click.**
- Example: If the link is a Calendly URL, the CTA should be "Book a Call →" or "Schedule a Call". If the link is a checkout page, use "Complete Purchase →". If the link is a dashboard, use "Go to Dashboard →". Do not use generic "Click Here" or "Learn More".

Write ALL copy as real, compelling content — no placeholders like "insert text here".
Every word should feel intentional and on-brand for ${workspace.business_name || 'this business'}.
`.trim();

        const systemPrompt = buildSystemPrompt(workspace, type, tone, customInstructions, actionUrl);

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
                systemInstruction: systemPrompt,
                temperature: 0.7,
                ...(tools.length > 0 ? { tools } : {}),
            },
        });

        // ── Stream the response ─────────────────────────────────────────────
        const encoder = new TextEncoder();
        const stream = new ReadableStream({
            async start(controller) {
                try {
                    for await (const chunk of response) {
                        const text = chunk.text ?? '';
                        if (text) controller.enqueue(encoder.encode(text));
                    }
                    controller.close();
                } catch (err) {
                    console.error('[email-gen] Streaming error:', err);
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
        console.error('[email-gen] API error:', error);
        return NextResponse.json({ error: 'Email generation failed' }, { status: 500 });
    }
}