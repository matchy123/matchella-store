import CollectionBrowser from '@/components/shared/CollectionBrowser';
import { firstPage } from '@/server/first-page';

export const dynamic = 'force-dynamic';

export default async function CategoryAndGenderProductsPage({ params }: { params: { Gender: string; Category: string } }) {
    return <CollectionBrowser key={params.Gender + "/" + params.Category} gender={params.Gender} category={params.Category} initial={await firstPage(params.Gender, params.Category)} />;
}
