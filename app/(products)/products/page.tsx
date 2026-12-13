import CollectionBrowser from '@/components/shared/CollectionBrowser';
import { firstPage } from '@/server/first-page';

// rendered on each request so stock is current (and the build never needs the database)
export const dynamic = 'force-dynamic';

export default async function ViewAllProductsPage() {
    return <CollectionBrowser initial={await firstPage()} />;
}
