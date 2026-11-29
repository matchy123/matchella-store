import { create } from 'zustand';
import { getUsersSavedProducts, saveProductToFavorite } from '@/services/favoriteProduct';

// Wishlist: which product ids are saved, shared by every heart button on the site
interface WishlistState {
    savedIds: string[];
    loaded: boolean;
    load: () => Promise<void>;
    toggle: (productId: string) => Promise<{ saved: boolean; message: string }>;
}

const useWishlistStore = create<WishlistState>((set, get) => ({
    savedIds: [],
    loaded: false,
    load: async () => {
        try {
            const res = await getUsersSavedProducts();
            const items: { _id: string }[] = res.favoriteProducts?.savedItems ?? [];
            set({ savedIds: items.map((p) => p._id), loaded: true });
        } catch {
            set({ loaded: true });
        }
    },
    toggle: async (productId) => {
        const res = await saveProductToFavorite(productId);
        const ids = get().savedIds.filter((id) => id !== productId);
        set({ savedIds: res.saved ? [...ids, productId] : ids });
        return res;
    },
}));

export default useWishlistStore;
