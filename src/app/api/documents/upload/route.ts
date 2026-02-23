import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase/client';

export const runtime = 'nodejs';

async function getOrCreateFileSearchStore(ai: any, workspaceId: string): Promise<string> {
    // Check if this workspace already has a File Search Store
    const { data: ws } = await supabase
        .from('workspaces')
        .select('file_search_store_name')
        .eq('id', workspaceId)
        .single();

    if (ws?.file_search_store_name) {
        return ws.file_search_store_name;
    }

    // Create a new File Search Store for this workspace
    const store = await ai.fileSearchStores.create({
        config: { displayName: `workspace-${workspaceId}` }
    });

    // Persist the store name to Supabase
    await supabase
        .from('workspaces')
        .update({ file_search_store_name: store.name })
        .eq('id', workspaceId);

    return store.name;
}

export async function POST(request: NextRequest) {
    try {
        const formData = await request.formData();
        const file = formData.get('file') as File | null;
        const workspaceId = formData.get('workspaceId') as string | null;

        if (!file) {
            return NextResponse.json({ error: 'No file provided' }, { status: 400 });
        }
        if (!workspaceId) {
            return NextResponse.json({ error: 'workspaceId is required' }, { status: 400 });
        }

        const apiKey = process.env.GOOGLE_API_KEY;
        if (!apiKey) {
            return NextResponse.json({ error: 'Google API key not configured' }, { status: 500 });
        }

        const { GoogleGenAI } = await import('@google/genai');
        const ai = new GoogleGenAI({ apiKey });

        // 1. Get or create the File Search Store for this workspace
        const fileSearchStoreName = await getOrCreateFileSearchStore(ai, workspaceId);

        // 2. Write file to disk temporarily (required by SDK)
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const fs = await import('fs');
        const path = await import('path');
        const os = await import('os');
        const tempFilePath = path.join(os.tmpdir(), `${Date.now()}-${file.name}`);
        fs.writeFileSync(tempFilePath, buffer);

        try {
            // 3. Upload and index the file into the File Search Store
            let operation = await ai.fileSearchStores.uploadToFileSearchStore({
                file: tempFilePath,
                fileSearchStoreName,
                config: {
                    displayName: file.name,
                    mimeType: file.type,
                },
            });

            // 4. Poll until indexing is complete
            while (!operation.done) {
                await new Promise((r) => setTimeout(r, 3000));
                operation = await ai.operations.get({ operation });
            }

            if (operation.error) {
                throw new Error(`File indexing failed: ${JSON.stringify(operation.error)}`);
            }

            // The operation name is the resource identifier for this indexed file doc
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const fileDocName: string = (operation as any).result?.name ?? operation.name ?? 'unknown';

            // 5. Save document row to Supabase
            const { data, error } = await supabase.from('documents').insert({
                workspace_id: workspaceId,
                name: file.name,
                type: file.type,
                size: file.size,
                url: null,
                category: 'general',
                tags: [`fileSearchDocName:${fileDocName}`],
                status: 'indexed',
            }).select().single();

            if (error) {
                console.error('Supabase insert error:', error);
                return NextResponse.json({ error: 'Indexed but failed to save document record' }, { status: 500 });
            }

            return NextResponse.json({
                success: true,
                document: data,
                fileSearchStoreName,
                fileDocName,
            });

        } finally {
            // Always clean up the temp file
            try { fs.unlinkSync(tempFilePath); } catch { /* ignore */ }
        }

    } catch (error) {
        console.error('File upload error:', error);
        return NextResponse.json({ error: 'Failed to upload and index file' }, { status: 500 });
    }
}
