import 'server-only';
import { queryProducts } from './catalog';

/**
 * Page 1 of a shop page, loaded on the server so products and photos arrive with the page.
 * If the database is slow or down, returns null and the page loads products in the browser as before.
 */
export async function firstPage(audience?: string, category?: string) {
    try {
        const { products, totalPages } = await queryProducts({ audience, category, page: 1 });
        return { products, totalPages };
    } catch (err) {
        console.error('Could not load products on the server', err);
        return null;
    }
}
