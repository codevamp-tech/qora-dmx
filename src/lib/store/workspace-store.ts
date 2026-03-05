import { create } from 'zustand';
import { Workspace, KnowledgeDocument, BrandConfig, VerticalType, DocumentCategory } from '@/types';
import { generateId } from '@/lib/utils';
import { createClient } from '@/lib/supabase/browser';

const supabase = createClient();

interface WorkspaceState {
    workspaces: Workspace[];
    activeWorkspace: Workspace | null;
    isOnboarding: boolean;
    isInitialized: boolean;

    // Actions
    initializeStore: () => Promise<void>;
    setActiveWorkspace: (workspace: Workspace) => void;
    createWorkspace: (data: {
        businessName: string;
        vertical: VerticalType;
        targetAudience: string;
        brand: BrandConfig;
    }) => Promise<Workspace>;
    updateWorkspace: (id: string, updates: Partial<Workspace>) => void;
    deleteWorkspace: (id: string) => void;
    addDocument: (workspaceId: string, doc: Omit<KnowledgeDocument, 'id' | 'uploadedAt' | 'status'>) => void;
    removeDocument: (workspaceId: string, docId: string) => void;
    addLocalDocument: (workspaceId: string, doc: KnowledgeDocument) => void;
    removeLocalDocument: (workspaceId: string, docId: string) => void;
    setOnboarding: (value: boolean) => void;
}

// Maps Supabase DB row to our Workspace Type
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mapWorkspaceFromDB = (dbWorkspace: any, dbDocuments: any[]): Workspace => ({
    id: dbWorkspace.id,
    businessName: dbWorkspace.business_name,
    vertical: dbWorkspace.vertical as VerticalType,
    targetAudience: dbWorkspace.target_audience,
    brand: {
        name: dbWorkspace.brand_name,
        colors: dbWorkspace.brand_colors,
        voice: dbWorkspace.brand_voice,
        toneRules: dbWorkspace.brand_tone_rules,
        restrictedClaims: dbWorkspace.brand_restricted_claims,
        complianceNotes: dbWorkspace.brand_compliance_notes,
        logo: dbWorkspace.brand_logo,
    },
    documents: dbDocuments.map(d => ({
        id: d.id,
        name: d.name,
        type: d.type,
        size: d.size,
        url: d.url,
        category: d.category as DocumentCategory,
        tags: d.tags,
        status: d.status,
        uploadedAt: new Date(d.uploaded_at),
    })),
    createdAt: new Date(dbWorkspace.created_at),
    updatedAt: new Date(dbWorkspace.updated_at),
});

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
    workspaces: [],
    activeWorkspace: null,
    isOnboarding: false,
    isInitialized: false,

    initializeStore: async () => {
        if (get().isInitialized) return;

        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error('Not authenticated');

            const { data: userData } = await supabase.from('users').select('workspaces').eq('id', user.id).single();
            const workspaceIds = userData?.workspaces || [];

            if (workspaceIds.length === 0) {
                set({ workspaces: [], activeWorkspace: null, isInitialized: true });
                return;
            }

            const [wsResponse, docsResponse] = await Promise.all([
                supabase.from('workspaces').select('*').in('id', workspaceIds).order('created_at', { ascending: false }),
                supabase.from('documents').select('*').in('workspace_id', workspaceIds)
            ]);

            if (wsResponse.error) throw wsResponse.error;
            if (docsResponse.error) throw docsResponse.error;

            const workspaces: Workspace[] = wsResponse.data.map(ws => {
                const wsDocs = docsResponse.data.filter(d => d.workspace_id === ws.id);
                return mapWorkspaceFromDB(ws, wsDocs);
            });

            let active = workspaces.length > 0 ? workspaces[0] : null;
            if (typeof window !== 'undefined') {
                const savedId = localStorage.getItem('qora-active-workspace-id');
                if (savedId) {
                    const found = workspaces.find(w => w.id === savedId);
                    if (found) active = found;
                }
            }

            set({
                workspaces,
                activeWorkspace: active,
                isInitialized: true
            });
        } catch (error) {
            console.error('Error fetching from Supabase:', error);
            set({ isInitialized: true });
        }
    },

    setActiveWorkspace: (workspace) => {
        if (typeof window !== 'undefined') {
            localStorage.setItem('qora-active-workspace-id', workspace.id);
        }
        set({ activeWorkspace: workspace });
    },

    createWorkspace: async (data) => {
        const newWorkspace: Workspace = {
            id: crypto.randomUUID(),
            ...data,
            documents: [],
            createdAt: new Date(),
            updatedAt: new Date(),
        };

        // Persist to Supabase first — throw on error so callers can handle it
        const { error } = await supabase.from('workspaces').insert({
            id: newWorkspace.id,
            business_name: newWorkspace.businessName,
            vertical: newWorkspace.vertical,
            target_audience: newWorkspace.targetAudience,
            brand_name: newWorkspace.brand.name,
            brand_colors: newWorkspace.brand.colors,
            brand_voice: newWorkspace.brand.voice || '',
            brand_tone_rules: newWorkspace.brand.toneRules,
            brand_restricted_claims: newWorkspace.brand.restrictedClaims,
            brand_compliance_notes: newWorkspace.brand.complianceNotes || '',
            brand_logo: newWorkspace.brand.logo,
        });

        if (error) {
            console.error('Failed to create workspace in Supabase:', error);
            throw new Error(error.message);
        }

        // Connect Workspace to Authenticated User
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
            const { data: userData } = await supabase.from('users').select('workspaces').eq('id', user.id).single();
            const existingWorkspaces = userData?.workspaces || [];
            await supabase.from('users').update({
                workspaces: [...existingWorkspaces, newWorkspace.id]
            }).eq('id', user.id);
        }

        // Update local store after successful DB insert
        set((state) => ({
            workspaces: [...state.workspaces, newWorkspace],
            activeWorkspace: newWorkspace,
            isOnboarding: false,
        }));

        return newWorkspace;
    },

    updateWorkspace: (id, updates) => {
        // Optimistic Update
        set((state) => ({
            workspaces: state.workspaces.map((w) =>
                w.id === id ? { ...w, ...updates, updatedAt: new Date() } : w
            ),
            activeWorkspace:
                state.activeWorkspace?.id === id
                    ? { ...state.activeWorkspace, ...updates, updatedAt: new Date() }
                    : state.activeWorkspace,
        }));

        // Background sync
        // Note: For a robust system, we would map `updates` to snake_case DB columns
        // For simplicity in this mock, we only sync if brand or core info updates
        const dbUpdates: Record<string, any> = {};
        if (updates.businessName) dbUpdates.business_name = updates.businessName;
        if (updates.targetAudience) dbUpdates.target_audience = updates.targetAudience;
        if (updates.brand) {
            if (updates.brand.name) dbUpdates.brand_name = updates.brand.name;
            if (updates.brand.logo) dbUpdates.brand_logo = updates.brand.logo;
            if (updates.brand.voice) dbUpdates.brand_voice = updates.brand.voice;
            if (updates.brand.colors) dbUpdates.brand_colors = updates.brand.colors;
            if (updates.brand.toneRules) dbUpdates.brand_tone_rules = updates.brand.toneRules;
            if (updates.brand.restrictedClaims) dbUpdates.brand_restricted_claims = updates.brand.restrictedClaims;
        }

        if (Object.keys(dbUpdates).length > 0) {
            supabase.from('workspaces').update(dbUpdates).eq('id', id).then(({ error }) => {
                if (error) console.error('Failed to update workspace on Supabase:', error);
            });
        }
    },

    deleteWorkspace: (id) => {
        set((state) => {
            const filtered = state.workspaces.filter((w) => w.id !== id);
            const nextActive = state.activeWorkspace?.id === id ? filtered[0] || null : state.activeWorkspace;

            if (typeof window !== 'undefined') {
                if (nextActive) {
                    localStorage.setItem('qora-active-workspace-id', nextActive.id);
                } else {
                    localStorage.removeItem('qora-active-workspace-id');
                }
            }

            return {
                workspaces: filtered,
                activeWorkspace: nextActive,
            };
        });

        supabase.from('workspaces').delete().eq('id', id).then(({ error }) => {
            if (error) console.error('Failed to delete workspace from Supabase:', error);
        });
    },

    addDocument: (workspaceId, doc) => {
        const newDoc: KnowledgeDocument = {
            ...doc,
            id: crypto.randomUUID(),
            status: 'processing',
            uploadedAt: new Date(),
        };
        const { updateWorkspace } = get();

        // Optimistic Local State
        set((state) => {
            const workspace = state.workspaces.find((w) => w.id === workspaceId);
            if (workspace) {
                updateWorkspace(workspaceId, { documents: [...workspace.documents, newDoc] });
            }
            return {};
        });

        // Supabase DB Sync
        supabase.from('documents').insert({
            id: newDoc.id,
            workspace_id: workspaceId,
            name: newDoc.name,
            type: newDoc.type,
            size: newDoc.size,
            url: newDoc.url,
            category: newDoc.category,
            tags: newDoc.tags,
            status: 'processing'
        }).then(({ error }) => {
            if (error) {
                console.error('Failed to save document to Supabase:', error);
                return;
            }

            // Simulate RAG Indexing Delay
            setTimeout(() => {
                supabase.from('documents').update({ status: 'indexed' }).eq('id', newDoc.id).then(() => {
                    set((state) => {
                        const workspace = state.workspaces.find((w) => w.id === workspaceId);
                        if (workspace) {
                            const updatedDocs = workspace.documents.map((d) =>
                                d.id === newDoc.id ? { ...d, status: 'indexed' as const } : d
                            );
                            get().updateWorkspace(workspaceId, { documents: updatedDocs });
                        }
                        return {};
                    });
                });
            }, 3000);
        });
    },

    removeDocument: (workspaceId, docId) => {
        set((state) => {
            const workspace = state.workspaces.find((w) => w.id === workspaceId);
            if (workspace) {
                get().updateWorkspace(workspaceId, {
                    documents: workspace.documents.filter((d) => d.id !== docId),
                });
            }
            return {};
        });

        supabase.from('documents').delete().eq('id', docId).then(({ error }) => {
            if (error) console.error('Failed to delete doc from Supabase:', error);
        });
    },

    addLocalDocument: (workspaceId, doc) => {
        set((state) => {
            const workspace = state.workspaces.find((w) => w.id === workspaceId);
            if (workspace) {
                get().updateWorkspace(workspaceId, { documents: [...workspace.documents, doc] });
            }
            return {};
        });
    },

    removeLocalDocument: (workspaceId, docId) => {
        set((state) => {
            const workspace = state.workspaces.find((w) => w.id === workspaceId);
            if (workspace) {
                get().updateWorkspace(workspaceId, {
                    documents: workspace.documents.filter((d) => d.id !== docId),
                });
            }
            return {};
        });
    },

    setOnboarding: (value) => set({ isOnboarding: value }),
}));
