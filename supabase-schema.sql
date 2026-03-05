-- Supabase Schema for Qora.ai Traffic Operating System

-- 1. Workspaces Table
CREATE TABLE IF NOT EXISTS public.workspaces (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_name TEXT NOT NULL,
    vertical TEXT NOT NULL,
    target_audience TEXT NOT NULL,
    brand_name TEXT NOT NULL,
    brand_colors JSONB NOT NULL DEFAULT '{"primary": "#0f172a", "secondary": "#ef4444", "accent": "#3b82f6"}'::jsonb,
    brand_voice TEXT NOT NULL,
    brand_tone_rules JSONB NOT NULL DEFAULT '[]'::jsonb,
    brand_restricted_claims JSONB NOT NULL DEFAULT '[]'::jsonb,
    brand_compliance_notes TEXT,
    brand_logo TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Documents Table (Knowledge Base)
CREATE TABLE IF NOT EXISTS public.documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    size INTEGER NOT NULL DEFAULT 0,
    url TEXT,
    category TEXT NOT NULL,
    tags JSONB NOT NULL DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'processing',
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

-- Create Policies (Allow all for demo purposes; restrict in production)
CREATE POLICY "Allow public read access on workspaces" ON public.workspaces FOR SELECT USING (true);
CREATE POLICY "Allow public insert access on workspaces" ON public.workspaces FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update access on workspaces" ON public.workspaces FOR UPDATE USING (true);
CREATE POLICY "Allow public delete access on workspaces" ON public.workspaces FOR DELETE USING (true);

CREATE POLICY "Allow public read access on documents" ON public.documents FOR SELECT USING (true);
CREATE POLICY "Allow public insert access on documents" ON public.documents FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update access on documents" ON public.documents FOR UPDATE USING (true);
CREATE POLICY "Allow public delete access on documents" ON public.documents FOR DELETE USING (true);

-- Function to auto-update the 'updated_at' timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = NOW();
   RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_workspaces_updated_at
BEFORE UPDATE ON public.workspaces
FOR EACH ROW
EXECUTE PROCEDURE update_updated_at_column();

-- 3. Drafts Table
CREATE TABLE IF NOT EXISTS public.drafts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    type TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS for drafts
ALTER TABLE public.drafts ENABLE ROW LEVEL SECURITY;

-- Create Policies for drafts (allow public for demo purposes, adjust as needed)
CREATE POLICY "Allow public read access on drafts" ON public.drafts FOR SELECT USING (true);
CREATE POLICY "Allow public insert access on drafts" ON public.drafts FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update access on drafts" ON public.drafts FOR UPDATE USING (true);
CREATE POLICY "Allow public delete access on drafts" ON public.drafts FOR DELETE USING (true);

-- Trigger for updated_at on drafts
CREATE TRIGGER update_drafts_updated_at
BEFORE UPDATE ON public.drafts
FOR EACH ROW
EXECUTE PROCEDURE update_updated_at_column();

