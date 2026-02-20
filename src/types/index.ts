// ========================================
// Qora.ai - Core Type Definitions
// ========================================

// Workspace & Brand
export type VerticalType =
  | 'education' | 'healthcare' | 'real_estate' | 'ecommerce'
  | 'saas' | 'finance' | 'travel' | 'food' | 'fitness' | 'other';

export interface BrandConfig {
  name: string;
  logo?: string;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
  };
  voice: string;
  toneRules: string[];
  restrictedClaims: string[];
  complianceNotes: string;
}

export interface Workspace {
  id: string;
  businessName: string;
  vertical: VerticalType;
  targetAudience: string;
  brand: BrandConfig;
  documents: KnowledgeDocument[];
  createdAt: Date;
  updatedAt: Date;
}

// Knowledge Base
export type DocumentCategory = 'offers' | 'policies' | 'faqs' | 'product_data' | 'general';

export interface KnowledgeDocument {
  id: string;
  name: string;
  type: string | 'url';
  size: number;
  url?: string; // Added to support URL-based knowledge
  category: DocumentCategory;
  tags: string[];
  status: 'uploading' | 'processing' | 'indexed' | 'error';
  uploadedAt: Date;
}

// Brain & Modules
export type ModuleType =
  | 'AD_CREATIVE_EXECUTOR' | 'SOCIAL_MEDIA_EXECUTOR' | 'BLOG_SEO_EXECUTOR'
  | 'EMAIL_EXECUTOR' | 'LANDING_PAGE_EXECUTOR' | 'CONTENT_REWRITER'
  | 'CONTENT_CALENDAR' | 'COMPLIANCE_CHECKER';

export type CreativityLevel = 'low' | 'medium' | 'high';
export type FunnelStage = 'awareness' | 'consideration' | 'decision' | 'retention';

export interface CampaignContext {
  objective: string;
  channel: string;
  geography?: string;
  funnelStage: FunnelStage;
  budget?: string;
  notes?: string;
}

export interface BrainRequest {
  workspaceId: string;
  campaignContext: CampaignContext;
  creativityLevel: CreativityLevel;
  moduleOverride?: ModuleType;
}

export interface BrainResponse {
  objective_type: string;
  selected_module: ModuleType;
  reasoning_summary: string;
  brand_voice_applied: string;
  knowledge_sources_used: string[];
  performance_optimizations_applied: string[];
  compliance_flags: string[];
  structured_input_for_module: Record<string, unknown>;
}

// Content Output Types
export interface AdVariant {
  id: string;
  headline: string;
  primaryText: string;
  cta: string;
  hook: string;
  platform: 'meta' | 'google' | 'linkedin' | 'youtube';
}

export interface SocialPost {
  id: string;
  content: string;
  caption: string;
  hashtags: string[];
  engagementHooks: string[];
  platform: 'facebook' | 'instagram' | 'linkedin' | 'twitter' | 'reel';
}

export interface BlogContent {
  id: string;
  title: string;
  seoTitle: string;
  metaDescription: string;
  slug: string;
  content: string;
  internalLinks: string[];
  type: 'blog' | 'faq' | 'comparison' | 'pillar';
}

export interface EmailContent {
  id: string;
  subjectLines: string[];
  previewText: string;
  body: string;
  ctaBlock: string;
  type: 'drip' | 'offer' | 'nurture' | 'reengagement';
}

export interface LandingPageSection {
  id: string;
  sectionType: 'hero' | 'benefits' | 'social_proof' | 'faq' | 'cta';
  content: string;
  heading: string;
  subheading?: string;
}

export interface LandingPage {
  id: string;
  sections: LandingPageSection[];
  type: 'lead_gen' | 'offer' | 'webinar' | 'product';
}

// Calendar
export type ContentStatus = 'draft' | 'approved' | 'scheduled' | 'published';

export interface CalendarEntry {
  id: string;
  date: string;
  title: string;
  channel: string;
  campaign?: string;
  status: ContentStatus;
  content?: string;
}

// Compliance
export interface ComplianceFlag {
  id: string;
  text: string;
  type: 'medical' | 'legal' | 'overpromise' | 'policy' | 'brand_inconsistency';
  severity: 'low' | 'medium' | 'high';
  explanation: string;
  suggestion: string;
}

// Chat
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  toolsUsed?: string[];
  ragSources?: string[];
  isEdited?: boolean;
  isStreaming?: boolean;
}

// AI Generation State
export interface GenerationState {
  isGenerating: boolean;
  isThinking: boolean;
  isStreaming: boolean;
  progress: number;
  error?: string;
}
