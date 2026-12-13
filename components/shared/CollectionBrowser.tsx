'use client';

import { useCallback } from 'react';
import axiosInstance from '@/lib/axiosInstance';
import { titleFromSlug } from '@/lib/format';
import ProductBrowser, { FetchOpts } from '@/components/shared/ProductBrowser';

type Props = {
    /** e.g. "women", "kids", "accessories"; empty = the whole shop */
    gender?: string;
    /** a category slug, e.g. "bonnets" */
    category?: string;
    /** the first page, loaded on the server */
    initial: { products: Product[]; totalPages: number } | null;
};

// Shop all, a collection (Women, Kids, Accessories) or one category inside it
export default function CollectionBrowser({ gender, category, initial }: Props) {
    const fetcher = useCallback(
        async (opts: FetchOpts) => {
            const path = !gender ? '/products' : `/products/${gender}/${category || 'all'}`;
            const res = await axiosInstance.get(path, { params: opts });
            return { products: res.data.products ?? [], totalPages: res.data.totalPages ?? 1 };
        },
        [gender, category]
    );

    if (!gender) return <ProductBrowser fetcher={fetcher} title="Shop all" initial={initial} />;

    const breadcrumb = category
        ? [
              { label: 'Home', href: '/' },
              { label: 'Shop', href: '/products' },
              { label: titleFromSlug(gender), href: `/products/collections/${gender}` },
              { label: titleFromSlug(category) },
          ]
        : [{ label: 'Home', href: '/' }, { label: 'Shop', href: '/products' }, { label: titleFromSlug(gender) }];

    return <ProductBrowser fetcher={fetcher} title={titleFromSlug(category || gender)} breadcrumb={breadcrumb} initial={initial} />;
}
