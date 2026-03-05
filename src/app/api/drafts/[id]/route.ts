import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();

        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const params = await context.params;
        const id = params.id;

        if (!id) {
            return NextResponse.json({ error: 'Draft ID is required' }, { status: 400 });
        }

        const { data, error } = await supabase
            .from('drafts')
            .select('*')
            .eq('id', id)
            .eq('user_id', user.id)
            .single();

        if (error) {
            console.error('Supabase fetch error (draft):', error);
            return NextResponse.json({ error: 'Failed to fetch draft' }, { status: 500 });
        }

        return NextResponse.json({ success: true, draft: data });
    } catch (error) {
        console.error('Fetch draft error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function DELETE(
    request: NextRequest,
    // Context object needs to await params in Next 15 if running strict, 
    // but in Page Router / standard app router `context.params` is used.
    context: { params: Promise<{ id: string }> }
) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();

        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const params = await context.params;
        const id = params.id;

        if (!id) {
            return NextResponse.json({ error: 'Draft ID is required' }, { status: 400 });
        }

        // Delete only if it belongs to the user
        const { error } = await supabase
            .from('drafts')
            .delete()
            .eq('id', id)
            .eq('user_id', user.id);

        if (error) {
            console.error('Supabase delete error (drafts):', error);
            return NextResponse.json({ error: 'Failed to delete draft' }, { status: 500 });
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Delete draft error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
