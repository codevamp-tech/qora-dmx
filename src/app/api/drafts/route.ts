import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();

        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json();
        const { workspaceId, title, content, type } = body;

        if (!workspaceId || !title || !content || !type) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        const { data, error } = await supabase
            .from('drafts')
            .insert({
                workspace_id: workspaceId,
                user_id: user.id,
                title,
                content,
                type,
            })
            .select()
            .single();

        if (error) {
            console.error('Supabase insert error (drafts):', error);
            return NextResponse.json({ error: 'Failed to save draft' }, { status: 500 });
        }

        return NextResponse.json({ success: true, draft: data });
    } catch (error) {
        console.error('Save draft error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function GET(request: NextRequest) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();

        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const searchParams = request.nextUrl.searchParams;
        const workspaceId = searchParams.get('workspaceId');

        if (!workspaceId) {
            return NextResponse.json({ error: 'workspaceId is required' }, { status: 400 });
        }

        const { data, error } = await supabase
            .from('drafts')
            .select('*')
            .eq('workspace_id', workspaceId)
            .eq('user_id', user.id)
            .order('updated_at', { ascending: false });

        if (error) {
            console.error('Supabase fetch error (drafts):', error);
            return NextResponse.json({ error: 'Failed to fetch drafts' }, { status: 500 });
        }

        return NextResponse.json({ success: true, drafts: data || [] });
    } catch (error) {
        console.error('Fetch drafts error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

