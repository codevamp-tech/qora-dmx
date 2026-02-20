import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
    try {
        const formData = await request.formData();
        const file = formData.get('file') as File | null;

        if (!file) {
            return NextResponse.json({ error: 'No file provided' }, { status: 400 });
        }

        const apiKey = process.env.GOOGLE_API_KEY;
        if (!apiKey) {
            return NextResponse.json({ error: 'Google API key not configured' }, { status: 500 });
        }

        // Dynamically import the Google AI SDK to avoid edge runtime issues
        const { GoogleGenAI } = await import('@google/genai');
        const ai = new GoogleGenAI({ apiKey });

        // Convert the file to a buffer and create a temporary file or upload directly 
        // Note: The new @google/genai SDK provides ai.files.upload
        // To upload a web File object we need to create a temporary temp file since 
        // it expects a local file path.

        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        const fs = await import('fs');
        const path = await import('path');
        const os = await import('os');

        const tempFilePath = path.join(os.tmpdir(), file.name);
        fs.writeFileSync(tempFilePath, buffer);

        // Upload to Google File API
        const uploadedFile = await ai.files.upload({
            file: tempFilePath,
            config: {
                mimeType: file.type,
                displayName: file.name
            }
        });

        // Clean up temp file
        fs.unlinkSync(tempFilePath);

        return NextResponse.json({
            googleFileId: uploadedFile.name,
            googleFileUri: uploadedFile.uri,
            mimeType: uploadedFile.mimeType,
            size: uploadedFile.sizeBytes
        });

    } catch (error) {
        console.error('File upload error:', error);
        return NextResponse.json({ error: 'Failed to upload file to Google GenAI' }, { status: 500 });
    }
}
