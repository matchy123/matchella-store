import CollectionBrowser from '@/components/shared/CollectionBrowser';
import { firstPage } from '@/server/first-page';

export const dynamic = 'force-dynamic';

export default async function GenderProductsPage({ params }: { params: { Gender: string } }) {
    return <CollectionBrowser key={params.Gender} gender={params.Gender} initial={await firstPage(params.Gender, 'all')} />;
}
