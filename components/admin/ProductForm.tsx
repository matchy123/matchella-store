'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { ChevronLeft, Plus, Trash2, ImagePlus, ArrowLeft, ArrowRight, X } from 'lucide-react';
import { adminFetch } from '@/lib/adminApi';
import LoaderDark from '@/components/ui/loaders/LoaderDark';
import Loader from '@/components/ui/loaders/Loader';

type Category = { id: string; name: string; audience: 'WOMEN' | 'KIDS' | 'ACCESSORIES'; sizes: string[]; pricedBySize?: boolean };
type ColourForm = { key: string; id?: string; name: string; hex: string; images: string[]; stock: Record<string, string> };
export type ProductFormValues = {
    id?: string;
    name: string;
    slug: string;
    description: string;
    price: number;
    sizePrices?: Record<string, number> | null;
    categoryId: string;
    active: boolean;
    colours: { id?: string; name: string; hex: string; images: string[]; stock: Record<string, number> }[];
};

const input =
    'h-11 w-full rounded-xl border border-espresso-900/15 bg-white px-4 text-sm text-espresso-900 focus:border-espresso-900 focus:outline-none';
const label = 'mb-1.5 block text-xs font-bold text-espresso-900';
const newKey = () => Math.random().toString(36).slice(2);

const emptyColour = (): ColourForm => ({ key: newKey(), name: '', hex: '#F1E9D8', images: [], stock: {} });

// Uploads one photo: straight to Cloudinary when it's set up, otherwise to this computer (development)
async function uploadPhoto(file: File): Promise<string> {
    const sign = await adminFetch<any>('/api/admin/uploads/sign', { method: 'POST' });
    const form = new FormData();
    form.append('file', file);
    if (sign.mode === 'cloudinary') {
        form.append('api_key', sign.apiKey);
        form.append('timestamp', String(sign.timestamp));
        form.append('signature', sign.signature);
        form.append('folder', sign.folder);
        const res = await fetch(sign.uploadUrl, { method: 'POST', body: form });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error?.message || 'Upload failed');
        return data.secure_url as string;
    }
    const res = await fetch('/api/admin/uploads/local', { method: 'POST', body: form });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.message || 'Upload failed');
    return data.url as string;
}

export default function ProductForm({ initial }: { initial?: ProductFormValues }) {
    const router = useRouter();
    const editing = Boolean(initial?.id);
    const [categories, setCategories] = useState<Category[]>([]);
    const [name, setName] = useState(initial?.name ?? '');
    const [description, setDescription] = useState(initial?.description ?? '');
    const [price, setPrice] = useState(initial ? String(initial.price) : '');
    const [sizePrices, setSizePrices] = useState<Record<string, string>>(
        Object.fromEntries(Object.entries(initial?.sizePrices ?? {}).map(([s, n]) => [s, String(n)]))
    );
    const [categoryId, setCategoryId] = useState(initial?.categoryId ?? '');
    const [active, setActive] = useState(initial?.active ?? true);
    const [colours, setColours] = useState<ColourForm[]>(
        initial?.colours.map((c) => ({
            key: newKey(),
            id: c.id,
            name: c.name,
            hex: c.hex,
            images: c.images,
            stock: Object.fromEntries(Object.entries(c.stock).map(([s, n]) => [s, String(n)])),
        })) ?? [emptyColour()]
    );
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState<string | null>(null);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const fileInputs = useRef<Record<string, HTMLInputElement | null>>({});

    useEffect(() => {
        adminFetch<{ categories: Category[] }>('/api/admin/categories')
            .then((d) => {
                setCategories(d.categories);
                if (!initial && d.categories[0]) setCategoryId(d.categories[0].id);
            })
            .catch((e) => toast.error(e.message));
    }, [initial]);

    const category = categories.find((c) => c.id === categoryId);
    const sizes = category?.sizes ?? [];
    const bySize = Boolean(category?.pricedBySize);
    const update = (key: string, patch: Partial<ColourForm>) => setColours((cs) => cs.map((c) => (c.key === key ? { ...c, ...patch } : c)));

    async function addPhotos(colour: ColourForm, files: FileList | null) {
        if (!files?.length) return;
        setUploading(colour.key);
        try {
            const urls: string[] = [];
            for (const file of Array.from(files)) urls.push(await uploadPhoto(file));
            setColours((cs) => cs.map((c) => (c.key === colour.key ? { ...c, images: [...c.images, ...urls] } : c)));
            toast.success(urls.length === 1 ? 'Photo added' : `${urls.length} photos added`);
        } catch (err: any) {
            toast.error(err.message);
        } finally {
            setUploading(null);
            const el = fileInputs.current[colour.key];
            if (el) el.value = '';
        }
    }

    function movePhoto(colour: ColourForm, index: number, dir: -1 | 1) {
        const images = [...colour.images];
        const target = index + dir;
        if (target < 0 || target >= images.length) return;
        [images[index], images[target]] = [images[target], images[index]];
        update(colour.key, { images });
    }

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();
        const body = {
            name,
            slug: initial?.slug,
            description,
            // bonnets: one price per size; the lowest is also sent as the main price
            price: bySize ? Math.min(...sizes.map((s) => Number(sizePrices[s] || 0) || Infinity)) : Number(price),
            ...(bySize ? { sizePrices: Object.fromEntries(sizes.map((s) => [s, Number(sizePrices[s] || 0)])) } : {}),
            categoryId,
            active,
            colours: colours.map((c) => ({
                id: c.id,
                name: c.name,
                hex: c.hex,
                images: c.images,
                stock: Object.fromEntries(sizes.map((s) => [s, Math.max(0, Math.floor(Number(c.stock[s] || 0)))])),
            })),
        };
        setSaving(true);
        try {
            if (editing) await adminFetch(`/api/admin/products/${initial!.id}`, { method: 'PUT', body });
            else await adminFetch('/api/admin/products', { method: 'POST', body });
            toast.success(editing ? 'Product saved' : 'Product added');
            router.push('/admin/products');
            router.refresh();
        } catch (err: any) {
            toast.error(err.message);
        } finally {
            setSaving(false);
        }
    }

    async function onDelete() {
        if (!confirmDelete) return setConfirmDelete(true);
        try {
            await adminFetch(`/api/admin/products/${initial!.id}`, { method: 'DELETE' });
            toast.success('Product deleted');
            router.push('/admin/products');
            router.refresh();
        } catch (err: any) {
            toast.error(err.message);
        }
    }

    return (
        <form onSubmit={onSubmit} className="max-w-4xl">
            <Link href="/admin/products" className="inline-flex items-center gap-1 text-xs text-espresso-600 hover:text-espresso-900">
                <ChevronLeft className="h-3.5 w-3.5" /> All products
            </Link>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
                <h1 className="font-wide text-3xl text-espresso-900">{editing ? 'Edit product' : 'Add product'}</h1>
                {editing && initial?.slug && (
                    <a href={`/products/${initial.slug}`} target="_blank" rel="noopener noreferrer" className="text-xs text-espresso-600 underline underline-offset-4">
                        View in shop
                    </a>
                )}
            </div>

            {/* Details */}
            <section className="mt-8 space-y-5 rounded-3xl bg-cream p-6 shadow-sm">
                <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-espresso-900">Details</h2>
                <div>
                    <label className={label} htmlFor="p-name">Name</label>
                    <input id="p-name" className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Classic Button-Up Set" />
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                    {bySize ? (
                        <div>
                            <p className={label}>Price per size (KES)</p>
                            <div className="grid grid-cols-2 gap-3">
                                {sizes.map((size) => (
                                    <label key={size} className="flex items-center gap-2 rounded-xl border border-espresso-900/15 bg-white px-3">
                                        <span className="text-sm font-bold text-espresso-900">{size}</span>
                                        <input
                                            inputMode="numeric"
                                            aria-label={`Price for size ${size}`}
                                            value={sizePrices[size] ?? ''}
                                            onChange={(e) => setSizePrices((p) => ({ ...p, [size]: e.target.value.replace(/[^0-9]/g, '') }))}
                                            placeholder="0"
                                            className="h-11 w-full min-w-0 bg-transparent text-sm text-espresso-900 focus:outline-none"
                                        />
                                    </label>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <div>
                            <label className={label} htmlFor="p-price">Price (KES, same for every size)</label>
                            <input id="p-price" className={input} inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^0-9]/g, ''))} placeholder="3800" />
                        </div>
                    )}
                    <div>
                        <label className={label} htmlFor="p-category">Category</label>
                        <select id="p-category" className={input} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                            {categories.map((c) => (
                                <option key={c.id} value={c.id}>{c.name} ({c.sizes.join(', ')})</option>
                            ))}
                        </select>
                    </div>
                </div>
                <div>
                    <label className={label} htmlFor="p-desc">Description</label>
                    <textarea
                        id="p-desc"
                        rows={4}
                        className={`${input} h-auto py-3`}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Fabric, fit and what makes it special"
                    />
                </div>
                <label className="flex items-center gap-3 text-sm text-espresso-900">
                    <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="h-4 w-4 accent-[#3E2723]" />
                    Show in the shop <span className="text-espresso-600">(untick to hide it without deleting)</span>
                </label>
            </section>

            {/* Colours */}
            <section className="mt-6 space-y-5">
                <div className="flex items-center justify-between">
                    <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-espresso-900">Colours, photos &amp; stock</h2>
                    <button type="button" onClick={() => setColours((cs) => [...cs, emptyColour()])} className="btn btn-outline btn-sm">
                        <Plus className="h-3.5 w-3.5" /> Add colour
                    </button>
                </div>

                {colours.map((colour, ci) => (
                    <div key={colour.key} className="rounded-3xl bg-cream p-6 shadow-sm">
                        <div className="flex flex-wrap items-end gap-4">
                            <div className="min-w-[180px] flex-1">
                                <label className={label} htmlFor={`c-name-${colour.key}`}>Colour name</label>
                                <input id={`c-name-${colour.key}`} className={input} value={colour.name} onChange={(e) => update(colour.key, { name: e.target.value })} placeholder="e.g. Sage" />
                            </div>
                            <div>
                                <label className={label} htmlFor={`c-hex-${colour.key}`}>Swatch</label>
                                <input
                                    id={`c-hex-${colour.key}`}
                                    type="color"
                                    value={colour.hex}
                                    onChange={(e) => update(colour.key, { hex: e.target.value.toUpperCase() })}
                                    className="h-11 w-16 cursor-pointer rounded-xl border border-espresso-900/15 bg-white p-1"
                                />
                            </div>
                            {colours.length > 1 && (
                                <button
                                    type="button"
                                    onClick={() => setColours((cs) => cs.filter((c) => c.key !== colour.key))}
                                    className="flex h-11 items-center gap-1.5 rounded-xl px-3 text-xs text-espresso-600 hover:bg-red-50 hover:text-red-700"
                                >
                                    <Trash2 className="h-4 w-4" /> Remove colour
                                </button>
                            )}
                        </div>

                        {/* Photos */}
                        <div className="mt-5">
                            <p className={label}>Photos {ci === 0 && <span className="font-normal text-espresso-600">(the first photo of the first colour is the main shop photo)</span>}</p>
                            <div className="flex flex-wrap gap-3">
                                {colour.images.map((src, i) => (
                                    <div key={src + i} className="group relative h-32 w-24 overflow-hidden rounded-xl bg-oat-100">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img src={src} alt="" className="h-full w-full object-cover" />
                                        <div className="absolute inset-x-1 bottom-1 flex justify-between opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
                                            <button type="button" aria-label="Move left" onClick={() => movePhoto(colour, i, -1)} className="rounded-full bg-cream/95 p-1"><ArrowLeft className="h-3 w-3" /></button>
                                            <button type="button" aria-label="Move right" onClick={() => movePhoto(colour, i, 1)} className="rounded-full bg-cream/95 p-1"><ArrowRight className="h-3 w-3" /></button>
                                        </div>
                                        <button
                                            type="button"
                                            aria-label="Remove photo"
                                            onClick={() => update(colour.key, { images: colour.images.filter((_, j) => j !== i) })}
                                            className="absolute right-1 top-1 rounded-full bg-cream/95 p-1 text-espresso-700 hover:text-red-700"
                                        >
                                            <X className="h-3 w-3" />
                                        </button>
                                        {i === 0 && <span className="absolute left-1 top-1 rounded-full bg-espresso-900 px-1.5 text-[9px] font-bold text-cream">Main</span>}
                                    </div>
                                ))}
                                <button
                                    type="button"
                                    onClick={() => fileInputs.current[colour.key]?.click()}
                                    disabled={uploading === colour.key}
                                    className="flex h-32 w-24 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-espresso-900/20 text-xs text-espresso-600 hover:border-espresso-900 hover:text-espresso-900"
                                >
                                    {uploading === colour.key ? <LoaderDark /> : <><ImagePlus className="h-5 w-5" /> Add photos</>}
                                </button>
                                <input
                                    ref={(el) => { fileInputs.current[colour.key] = el; }}
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    multiple
                                    hidden
                                    onChange={(e) => addPhotos(colour, e.target.files)}
                                />
                            </div>
                        </div>

                        {/* Stock */}
                        <div className="mt-5">
                            <p className={label}>Stock per size</p>
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                {sizes.map((size) => (
                                    <label key={size} className="flex items-center gap-2 rounded-xl border border-espresso-900/15 bg-white px-3">
                                        <span className="w-10 text-sm font-bold text-espresso-900">{size}</span>
                                        <input
                                            inputMode="numeric"
                                            aria-label={`Stock for size ${size}`}
                                            value={colour.stock[size] ?? ''}
                                            onChange={(e) => update(colour.key, { stock: { ...colour.stock, [size]: e.target.value.replace(/[^0-9]/g, '') } })}
                                            placeholder="0"
                                            className="h-11 w-full min-w-0 bg-transparent text-sm text-espresso-900 focus:outline-none"
                                        />
                                    </label>
                                ))}
                            </div>
                        </div>
                    </div>
                ))}
            </section>

            {/* Actions */}
            <div className="sticky bottom-0 mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-espresso-900/10 bg-oat-50/95 py-4 backdrop-blur">
                {editing ? (
                    <button type="button" onClick={onDelete} onBlur={() => setConfirmDelete(false)} className={`btn btn-sm ${confirmDelete ? 'bg-red-600 text-white hover:bg-red-700' : 'text-red-700 hover:bg-red-50'}`}>
                        <Trash2 className="h-3.5 w-3.5" /> {confirmDelete ? 'Tap again to delete for good' : 'Delete product'}
                    </button>
                ) : (
                    <span />
                )}
                <div className="flex gap-3">
                    <Link href="/admin/products" className="btn btn-outline">Cancel</Link>
                    <button type="submit" disabled={saving || !!uploading} className="btn btn-butter min-w-[140px]">
                        {saving ? <Loader /> : editing ? 'Save changes' : 'Add product'}
                    </button>
                </div>
            </div>
        </form>
    );
}
