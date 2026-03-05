import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase/client';
import { getOrCreateFileSearchStore } from '@/lib/gemini/file-search-store';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
    try {
        const { url, workspaceId } = await request.json();

        if (!url || !workspaceId) {
            return NextResponse.json({ error: 'url and workspaceId are required' }, { status: 400 });
        }

        // Validate URL format
        let parsed: URL;
        try {
            parsed = new URL(url);
            if (!['http:', 'https:'].includes(parsed.protocol)) {
                throw new Error('Invalid protocol');
            }
        } catch {
            return NextResponse.json({ error: 'Invalid URL — must start with http:// or https://' }, { status: 400 });
        }

        const displayName = parsed.hostname + parsed.pathname;

        const apiKey = process.env.GOOGLE_API_KEY;
        if (!apiKey) {
            return NextResponse.json({ error: 'Google API key not configured' }, { status: 500 });
        }

        const { GoogleGenAI } = await import('@google/genai');
        const ai = new GoogleGenAI({ apiKey });

        // 1. Get or create the File Search Store for this workspace
        const fileSearchStoreName = await getOrCreateFileSearchStore(ai, workspaceId);

        // 2. Fetch the URL content directly — no Gemini call needed just to get the text.
        //    urlContext is only needed at query time; here we just want raw extractable text.
        let extractedText = '';
        try {
            const fetchRes = await fetch(url, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (compatible; QoraDMX-Indexer/1.0; +https://qoradmx.com)',
                    'Accept': 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8',
                },
                signal: AbortSignal.timeout(15000),
                redirect: 'follow',
            });

            if (!fetchRes.ok) {
                throw new Error(`HTTP ${fetchRes.status} ${fetchRes.statusText}`);
            }

            const html = await fetchRes.text();

            // Strip HTML tags and collapse whitespace to get readable plain text
            extractedText = html
                .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
                .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ')
                .replace(/<head[^>]*>[\s\S]*?<\/head>/gi, ' ')
                .replace(/<[^>]+>/g, ' ')
                .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ')
                .replace(/\s{2,}/g, ' ')
                .trim();

        } catch (err) {
            console.error('URL fetch failed:', err);
            return NextResponse.json({ error: 'Failed to fetch URL content. Ensure the URL is publicly accessible.' }, { status: 422 });
        }

        if (!extractedText.trim()) {
            return NextResponse.json({ error: 'No content could be extracted from this URL.' }, { status: 422 });
        }

        // 3. Write extracted text to a temp file
        const fs = await import('fs');
        const path = await import('path');
        const os = await import('os');
        const sanitizedName = displayName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
        const tempFilePath = path.join(os.tmpdir(), `${Date.now()}-${sanitizedName}.txt`);
        fs.writeFileSync(tempFilePath, extractedText, 'utf8');

        let fileDocName = 'unknown';
        try {
            // 4. Upload the text file into the File Search Store
            let operation = await ai.fileSearchStores.uploadToFileSearchStore({
                file: tempFilePath,
                fileSearchStoreName,
                config: {
                    displayName: displayName,
                    mimeType: 'text/plain',
                },
            });

            // 5. Poll until indexing is complete
            while (!operation.done) {
                await new Promise((r) => setTimeout(r, 3000));
                operation = await ai.operations.get({ operation });
            }

            if (operation.error) {
                throw new Error(`Indexing failed: ${JSON.stringify(operation.error)}`);
            }

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            fileDocName = (operation as any).result?.name ?? operation.name ?? 'unknown';

        } finally {
            // Always clean up temp file
            try { fs.unlinkSync(tempFilePath); } catch { /* ignore */ }
        }

        // 6. Save document row to Supabase
        const { data, error } = await supabase.from('documents').insert({
            workspace_id: workspaceId,
            name: displayName,
            type: 'url',
            size: Buffer.byteLength(extractedText, 'utf8'),
            url: url,
            category: 'general',
            tags: [`fileSearchDocName:${fileDocName}`],
            status: 'indexed',
        }).select().single();

        if (error) {
            console.error('Supabase insert error:', error);
            return NextResponse.json({ error: 'URL indexed but failed to save document record' }, { status: 500 });
        }

        return NextResponse.json({
            success: true,
            document: data,
            fileSearchStoreName,
            fileDocName,
        });

    } catch (error) {
        console.error('Add URL error:', error);
        return NextResponse.json({ error: 'Failed to index URL' }, { status: 500 });
    }
}
