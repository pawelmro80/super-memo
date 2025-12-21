import { supabase } from './supabase';

interface OutboxItem {
    id: string;
    table: string;
    payload: any;
    timestamp: number;
}

const STORAGE_KEY = 'outbox';

export const SyncManager = {
    addToOutbox(table: string, payload: any) {
        const item: OutboxItem = {
            id: crypto.randomUUID(),
            table,
            payload,
            timestamp: Date.now()
        };
        const current = this.getOutbox();
        current.push(item);
        this.saveOutbox(current);
    },

    getOutbox(): OutboxItem[] {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        } catch {
            return [];
        }
    },

    saveOutbox(items: OutboxItem[]) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    },

    async processOutbox() {
        const items = this.getOutbox();
        if (items.length === 0) return;

        const remainingItems: OutboxItem[] = [];

        for (const item of items) {
            try {
                // Try to insert
                const { error } = await supabase.from(item.table).insert(item.payload);

                if (error) {
                    console.error('Sync failed for item', item.id, error);
                    // Keep it
                    remainingItems.push(item);
                }
                // If success, we don't push it to remaining, effectively removing it
            } catch (e) {
                console.error('Sync exception', e);
                remainingItems.push(item);
            }
        }

        this.saveOutbox(remainingItems);
    },

    init() {
        if (typeof window !== 'undefined') {
            window.addEventListener('online', () => {
                console.log('Online detected. Syncing...');
                this.processOutbox();
            });
        }
    }
};
