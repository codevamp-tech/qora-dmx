import { supabase } from '@/lib/supabase/client';

/**
 * Returns the File Search Store name for a workspace, creating one if it doesn't exist.
 * Shared by /api/documents/upload and /api/documents/add-url.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function getOrCreateFileSearchStore(ai: any, workspaceId: string): Promise<string> {
    const { data: ws } = await supabase
        .from('workspaces')
        .select('file_search_store_name')
        .eq('id', workspaceId)
        .single();

    if (ws?.file_search_store_name) {
        return ws.file_search_store_name;
    }

    const store = await ai.fileSearchStores.create({
        config: { displayName: `workspace-${workspaceId}` },
    });

    await supabase
        .from('workspaces')
        .update({ file_search_store_name: store.name })
        .eq('id', workspaceId);

    return store.name;
}
