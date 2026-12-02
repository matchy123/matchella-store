'use client';

import { useCallback } from 'react';
import { useParams } from 'next/navigation';
import axiosInstance from '@/lib/axiosInstance';
import { titleFromSlug } from '@/lib/format';
import ProductBrowser, { FetchOpts } from '@/components/shared/ProductBrowser';


function CategoryAndGenderProductsPage() {
  const params = useParams();
  const gender = Array.isArray(params.Gender) ? params.Gender[0] : params.Gender ?? '';
  const category = Array.isArray(params.Category) ? params.Category[0] : params.Category ?? '';

  const fetcher = useCallback(
    async (opts: FetchOpts) => {
      const res = await axiosInstance.get(`/products/${gender}/${category}`, { params: opts });
      return { products: res.data.products ?? [], totalPages: res.data.totalPages ?? 1 };
    },
    [gender, category]
  );

  return (
    <ProductBrowser
      fetcher={fetcher}
      title={titleFromSlug(category)}
      breadcrumb={[
        { label: 'Home', href: '/' },
        { label: 'Shop', href: '/products' },
        { label: titleFromSlug(gender), href: `/products/collections/${gender}` },
        { label: titleFromSlug(category) },
      ]}
    />
  );
}

export default CategoryAndGenderProductsPage;
