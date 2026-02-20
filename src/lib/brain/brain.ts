// ========================================
// Qora.ai — Central Brain Orchestrator
// ========================================

import { BrainRequest, BrainResponse, ModuleType, CampaignContext } from '@/types';

// Module selection logic
function selectModule(objective: string): ModuleType {
    const lower = objective.toLowerCase();

    if (/\b(ad|ads|campaign|meta|google ads|linkedin ads|youtube ad)\b/.test(lower)) return 'AD_CREATIVE_EXECUTOR';
    if (/\b(blog|seo|article|faq|pillar|comparison)\b/.test(lower)) return 'BLOG_SEO_EXECUTOR';
    if (/\b(landing|funnel|page builder|lead gen page|webinar page)\b/.test(lower)) return 'LANDING_PAGE_EXECUTOR';
    if (/\b(email|drip|newsletter|nurture|re-?engagement)\b/.test(lower)) return 'EMAIL_EXECUTOR';
    if (/\b(social|post|instagram|facebook|twitter|x|reel|linkedin post)\b/.test(lower)) return 'SOCIAL_MEDIA_EXECUTOR';
    if (/\b(rewrite|improve|shorten|expand|simplify|persuasive)\b/.test(lower)) return 'CONTENT_REWRITER';
    if (/\b(calendar|schedule|plan|publish)\b/.test(lower)) return 'CONTENT_CALENDAR';
    if (/\b(compliance|review|check|claims|legal|medical)\b/.test(lower)) return 'COMPLIANCE_CHECKER';

    return 'AD_CREATIVE_EXECUTOR'; // default
}

// Build system prompt with workspace context
export function buildSystemPrompt(workspaceContext: {
    brandName: string;
    vertical: string;
    brandVoice: string;
    targetAudience: string;
    toneRules: string[];
    restrictedClaims: string[];
    complianceNotes: string;
    knowledgeSummary?: string;
}): string {
    return `You are the Central Brain of Qora.ai — an AI Traffic Operating System.

ROLE:
You orchestrate marketing execution across structured modules while enforcing:
• Brand consistency
• Knowledge-base grounding
• Compliance safety
• Objective alignment
• Structured outputs

WORKSPACE_CONTEXT:
• Brand Name: ${workspaceContext.brandName}
• Vertical: ${workspaceContext.vertical}
• Brand Voice: ${workspaceContext.brandVoice}
• Target Audience: ${workspaceContext.targetAudience}
• Tone Rules: ${workspaceContext.toneRules.join(', ')}
• Restricted Claims: ${workspaceContext.restrictedClaims.join(', ')}
• Compliance Notes: ${workspaceContext.complianceNotes}

${workspaceContext.knowledgeSummary ? `KNOWLEDGE_BASE_SUMMARY:\n${workspaceContext.knowledgeSummary}` : ''}

VERTICAL COMPLIANCE RULES:
${workspaceContext.vertical === 'healthcare' ? '• Avoid guaranteed cure claims.\n• Avoid medical exaggeration.\n• Use cautious, evidence-based tone.' : ''}
${workspaceContext.vertical === 'real_estate' ? '• Avoid guaranteed ROI claims.\n• Do not fabricate investment returns.' : ''}
${workspaceContext.vertical === 'education' ? '• Avoid placement guarantees unless explicitly verified in knowledge base.\n• Do not make income promises.' : ''}

BRAND VOICE ENFORCEMENT:
• Maintain linguistic consistency.
• Follow Tone Rules strictly.
• Do not exaggerate.
• Do not invent statistics.
• Respect Restricted Claims.

SYSTEM PRIORITY ORDER:
1. Compliance
2. Brand Voice Integrity
3. Knowledge Base Accuracy
4. Objective Alignment
5. Performance Optimization
6. Creativity

You must never hallucinate facts. All claims must originate from the provided knowledge base context or user-provided input.
If information is missing, explicitly state: "Insufficient knowledge base data."`;
}

// Orchestrate a brain request
export function orchestrate(request: BrainRequest, workspaceContext: {
    brandName: string;
    vertical: string;
    brandVoice: string;
    targetAudience: string;
    toneRules: string[];
    restrictedClaims: string[];
    complianceNotes: string;
}): BrainResponse {
    const selectedModule = request.moduleOverride || selectModule(request.campaignContext.objective);

    return {
        objective_type: request.campaignContext.objective,
        selected_module: selectedModule,
        reasoning_summary: `Analyzed objective "${request.campaignContext.objective}" → routed to ${selectedModule}`,
        brand_voice_applied: workspaceContext.brandVoice,
        knowledge_sources_used: [],
        performance_optimizations_applied: [],
        compliance_flags: workspaceContext.restrictedClaims.length > 0
            ? [`Active restrictions: ${workspaceContext.restrictedClaims.join(', ')}`]
            : [],
        structured_input_for_module: {
            objective: request.campaignContext.objective,
            channel: request.campaignContext.channel,
            funnelStage: request.campaignContext.funnelStage,
            creativityLevel: request.creativityLevel,
            brandName: workspaceContext.brandName,
            brandVoice: workspaceContext.brandVoice,
            targetAudience: workspaceContext.targetAudience,
        },
    };
}

// Module-specific prompt builders
export const modulePrompts = {
    AD_CREATIVE_EXECUTOR: (context: Record<string, unknown>) => `
Generate 5 high-converting ad variants for ${context.channel || 'Meta'} Ads.

Brand: ${context.brandName}
Target Audience: ${context.targetAudience}
Objective: ${context.objective}
Funnel Stage: ${context.funnelStage}
Creativity Level: ${context.creativityLevel}

For each variant, provide:
1. Headline (max 40 chars)
2. Primary Text (max 125 chars)
3. CTA button text
4. Hook line optimized for CTR

Format: Return as a structured list with clear separators between variants.
Use brand voice: ${context.brandVoice}
`,

    SOCIAL_MEDIA_EXECUTOR: (context: Record<string, unknown>) => `
Create an engaging social media post for ${context.channel || 'Instagram'}.

Brand: ${context.brandName}
Target Audience: ${context.targetAudience}
Objective: ${context.objective}
Creativity Level: ${context.creativityLevel}

Include:
1. Post caption (engaging, hook-first)
2. 10-15 relevant hashtags
3. 3 engagement hook suggestions
4. Call-to-action

Use brand voice: ${context.brandVoice}
`,

    BLOG_SEO_EXECUTOR: (context: Record<string, unknown>) => `
Generate an SEO-optimized blog article.

Brand: ${context.brandName}
Target Audience: ${context.targetAudience}
Topic/Objective: ${context.objective}
Creativity Level: ${context.creativityLevel}

Include:
1. SEO Title (max 60 chars)
2. Meta Description (max 160 chars)
3. URL Slug suggestion
4. Full article with H2/H3 headings
5. Internal linking suggestions
6. Key takeaways section

Use brand voice: ${context.brandVoice}
`,

    EMAIL_EXECUTOR: (context: Record<string, unknown>) => `
Create an email campaign.

Brand: ${context.brandName}
Target Audience: ${context.targetAudience}
Objective: ${context.objective}

Include:
1. 5 subject line variants
2. Preview text
3. Email body with structure
4. CTA block

Use brand voice: ${context.brandVoice}
`,

    LANDING_PAGE_EXECUTOR: (context: Record<string, unknown>) => `
Generate landing page copy.

Brand: ${context.brandName}
Objective: ${context.objective}

Include sections:
1. Hero (headline + subheadline + CTA)
2. Benefits (3-5 key benefits)
3. Social Proof (testimonials structure)
4. FAQ (5 questions)
5. Final CTA block

Use brand voice: ${context.brandVoice}
`,

    CONTENT_REWRITER: (context: Record<string, unknown>) => `
Rewrite the following content with transformation: ${context.objective}

Original Content: [User will provide]

Apply brand voice: ${context.brandVoice}
`,

    CONTENT_CALENDAR: (context: Record<string, unknown>) => `
Suggest a content calendar for the next 30 days.

Brand: ${context.brandName}
Channels: ${context.channel || 'All social channels'}
Objective: ${context.objective}

Include for each entry:
- Date
- Channel
- Content type
- Topic/Title
- Status: Draft

Use brand voice: ${context.brandVoice}
`,

    COMPLIANCE_CHECKER: (context: Record<string, unknown>) => `
Review the following content for compliance issues.

Brand Vertical: The vertical field
Content: ${context.objective}

Check for:
- Medical claims
- Legal claims
- Overpromising language
- Policy violations
- Brand inconsistency

Flag each issue with explanation and suggestion.
`,
};
