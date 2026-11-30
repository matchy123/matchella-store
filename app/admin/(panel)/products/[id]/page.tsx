'use client';

import { useEffect, useState } from 'react';
import ProductForm, { type ProductFormValues } from '@/components/admin/ProductForm';
import LoaderDark from '@/components/ui/loaders/LoaderDark';
import { adminFetch } from '@/lib/adminApi';

export default function EditProductPage({ params }: { params: { id: string } }) {
    const [product, setProduct] = useState<ProductFormValues | null>(null);
    const [error, setError] = useState('');

    useEffect(() => {
        adminFetch<{ product: ProductFormValues }>(`/api/admin/products/${params.id}`)
            .then((d) => setProduct(d.product))
            .catch((e) => setError(e.message));
    }, [params.id]);

    if (error) return <p className="text-sm text-red-600">{error}</p>;
    if (!product) return <LoaderDark />;
    return <ProductForm initial={product} />;
}
