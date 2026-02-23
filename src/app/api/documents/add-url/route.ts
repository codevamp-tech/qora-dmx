import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase/client';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
    try {
        const { url, workspaceId } = await request.json();

        if (!url || !workspaceId) {
            return NextResponse.json({ error: 'url and workspaceId are required' }, { status: 400 });
        }

        // Validate URL format
        try {
            const parsed = new URL(url);
            if (!['http:', 'https:'].includes(parsed.protocol)) {
                throw new Error('Invalid protocol');
            }
        } catch {
            return NextResponse.json({ error: 'Invalid URL — must start with http:// or https://' }, { status: 400 });
        }

        const parsed = new URL(url);
        const displayName = parsed.hostname + parsed.pathname;

        // Insert document row — URL context tool fetches the content live at query time
        const { data, error } = await supabase.from('documents').insert({
            workspace_id: workspaceId,
            name: displayName,
            type: 'url',
            size: 0,
            url: url,
            category: 'general',
            tags: [],
            status: 'indexed',
        }).select().single();

        if (error) {
            console.error('Supabase insert error:', error);
            return NextResponse.json({ error: 'Failed to save URL to knowledge base' }, { status: 500 });
        }

        return NextResponse.json({ success: true, document: data });

    } catch (error) {
        console.error('Add URL error:', error);
        return NextResponse.json({ error: 'Failed to add URL' }, { status: 500 });
    }
}
