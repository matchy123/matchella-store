'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Check } from 'lucide-react';
import { adminFetch } from '@/lib/adminApi';
import PhotoGrid, { type GridItem } from '@/components/admin/PhotoGrid';
import Image from '@/components/ui/ProductImage';
import LoaderDark from '@/components/ui/loaders/LoaderDark';

type Audience = 'WOMEN' | 'KIDS' | 'ACCESSORIES';
type Item = { id: string; name: string; price: number; active: boolean; createdAt: string; audience: Audience; images: string[]; soldOut: boolean };
type CardKey = 'women' | 'kids' | 'all';
type Picks = { newIn: string[]; bestSellers: string[]; cards: Record<CardKey, string | null> };
type Arrangement = Picks & { products: Item[] };
type State = Picks & { order: string[] };

const ROW_SIZE = 4;
const PAGE_SIZE = 12;
const TABS = [
    { key: 'shop', label: 'Shop pages' },
    { key: 'newIn', label: 'New in' },
    { key: 'bestSellers', label: 'Best sellers' },
    { key: 'cards', label: 'Category cards' },
] as const;
type Tab = (typeof TABS)[number]['key'];

const move = <T,>(list: T[], from: number, to: number) => {
    const next = [...list];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    return next;
};
const chip = (on: boolean) =>
    `shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-colors ${on ? 'bg-espresso-900 text-cream' : 'bg-cream text-espresso-800 hover:bg-oat-200'}`;

export default function ArrangePage() {
    const [products, setProducts] = useState<Item[] | null>(null);
    const [state, setState] = useState<State | null>(null);
    const [saved, setSaved] = useState('');
    const [tab, setTab] = useState<Tab>('shop');
    const [view, setView] = useState<'ALL' | Audience>('ALL');
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    function load(d: Arrangement) {
        const next: State = { order: d.products.map((p) => p.id), newIn: d.newIn, bestSellers: d.bestSellers, cards: d.cards };
        setProducts(d.products);
        setState(next);
        setSaved(JSON.stringify(next));
    }

    useEffect(() => {
        adminFetch<Arrangement>('/api/admin/arrange').then(load).catch((e) => setError(e.message));
    }, []);

    const dirty = !!state && JSON.stringify(state) !== saved;

    // warn before closing the page with changes not saved
    useEffect(() => {
        if (!dirty) return;
        const warn = (e: BeforeUnloadEvent) => e.preventDefault();
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [dirty]);

    async function save() {
        setSaving(true);
        try {
            load(await adminFetch<Arrangement>('/api/admin/arrange', { method: 'PUT', body: state }));
            toast.success('Saved. The shop is updated.');
        } catch (err: any) {
            toast.error(err.message);
        } finally {
            setSaving(false);
        }
    }

    if (error) return <p className="text-sm text-red-600">{error}</p>;
    if (!products || !state) return <LoaderDark />;

    const byId = new Map(products.map((p) => [p.id, p]));
    const items = (list: string[]) => list.flatMap((id) => byId.get(id) ?? []);
    const toGrid = (p: Item): GridItem => ({
        id: p.id,
        name: p.name,
        image: p.images[0],
        faded: !p.active,
        tags: [...(p.active ? [] : ['Hidden']), ...(p.soldOut ? ['Sold out'] : [])],
    });

    // Women / Kids: move only within that group, leaving the other group's spots alone
    const shown = state.order.filter((id) => view === 'ALL' || byId.get(id)?.audience === view);
    function moveInShop(from: number, to: number) {
        const reordered = move(shown, from, to);
        const group = new Set(shown);
        let n = 0;
        setState({ ...state!, order: state!.order.map((id) => (group.has(id) ? reordered[n++] : id)) });
    }

    return (
        <div className="max-w-6xl">
            <h1 className="font-wide text-3xl text-espresso-900">Arrange shop</h1>
            <p className="mt-2 text-sm text-espresso-700">Drag a photo to its new spot, or tap it and then tap where it should go.</p>

            <div className="mt-6 flex gap-2 overflow-x-auto pb-1">
                {TABS.map((t) => (
                    <button key={t.key} onClick={() => setTab(t.key)} aria-pressed={tab === t.key} className={chip(tab === t.key)}>
                        {t.label}
                    </button>
                ))}
            </div>

            <div className="mt-6">
                {tab === 'shop' && (
                    <>
                        <div className="mb-5 flex flex-wrap items-center gap-4 text-xs text-espresso-700">
                            <span>Arrange</span>
                            {([['ALL', 'All products'], ['WOMEN', 'Women'], ['KIDS', 'Kids'], ['ACCESSORIES', 'Accessories']] as const).map(([key, text]) => (
                                <button
                                    key={key}
                                    onClick={() => setView(key)}
                                    aria-pressed={view === key}
                                    className={view === key ? 'font-bold text-espresso-900 underline underline-offset-4' : 'hover:text-espresso-900'}
                                >
                                    {text}
                                </button>
                            ))}
                        </div>
                        {shown.length === 0 ? (
                            <p className="text-sm text-espresso-600">No designs here yet.</p>
                        ) : (
                            <PhotoGrid key={view} items={items(shown).map(toGrid)} onMove={moveInShop} pageSize={PAGE_SIZE} className="grid-cols-2 sm:grid-cols-3 xl:grid-cols-4" />
                        )}
                        <p className="mt-6 text-xs text-espresso-600">A design you add later goes first until you move it. Shoppers who sort by price see price order instead.</p>
                    </>
                )}

                {(tab === 'newIn' || tab === 'bestSellers') && (
                    <RowPicker
                        key={tab}
                        picked={items(state[tab])}
                        all={items(state.order)}
                        toGrid={toGrid}
                        fill={tab === 'newIn'}
                        onChange={(list) => setState({ ...state, [tab]: list })}
                    />
                )}

                {tab === 'cards' && (
                    <CardPicker products={items(state.order).filter((p) => p.active)} cards={state.cards} onChange={(cards) => setState({ ...state, cards })} />
                )}
            </div>

            <div className="sticky bottom-0 z-20 mt-8 flex items-center justify-between gap-3 border-t border-espresso-900/10 bg-oat-50/95 py-4 backdrop-blur">
                <span className="text-xs text-espresso-700">{dirty ? 'Changes not saved yet' : 'Everything is saved'}</span>
                <div className="flex gap-3">
                    <button onClick={() => setState(JSON.parse(saved))} disabled={!dirty || saving} className="btn btn-outline">Undo</button>
                    <button onClick={save} disabled={!dirty || saving} className="btn btn-butter">{saving ? 'Saving…' : 'Save'}</button>
                </div>
            </div>
        </div>
    );
}

function RowPicker({ picked, all, toGrid, fill, onChange }: { picked: Item[]; all: Item[]; toGrid: (p: Item) => GridItem; fill: boolean; onChange: (ids: string[]) => void }) {
    const ids = picked.map((p) => p.id);
    const full = ids.length >= ROW_SIZE;
    const visible = picked.filter((p) => p.active);
    const auto = fill
        ? all
              .filter((p) => p.active && !ids.includes(p.id))
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
              .slice(0, Math.max(0, ROW_SIZE - visible.length))
        : [];

    return (
        <>
            <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-espresso-900">In this row ({ids.length} of {ROW_SIZE})</h2>
            <p className="mb-4 mt-1 text-xs text-espresso-600">
                {fill ? 'Empty spots are filled with your newest designs.' : 'The row stays off the home page until you choose at least one design.'} Hidden designs are not shown.
            </p>
            {ids.length > 0 ? (
                <PhotoGrid
                    items={picked.map(toGrid)}
                    onMove={(from, to) => onChange(move(ids, from, to))}
                    onRemove={(id) => onChange(ids.filter((x) => x !== id))}
                    className="grid-cols-2 md:grid-cols-4"
                />
            ) : (
                <p className="rounded-2xl border-2 border-dashed border-espresso-900/20 p-6 text-sm text-espresso-600">Nothing chosen yet. Tap a photo below.</p>
            )}
            {auto.length > 0 && (
                <div className="mt-5">
                    <p className="text-xs text-espresso-600">Filled automatically after these:</p>
                    <div className="mt-2 flex gap-2">
                        {auto.map((p) => (
                            <div key={p.id} title={p.name} className="relative h-24 w-[72px] overflow-hidden rounded-xl bg-oat-100 opacity-70">
                                {p.images[0] && <Image src={p.images[0]} alt={p.name} fill sizes="72px" className="object-cover" />}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <h2 className="mb-4 mt-10 text-xs font-bold uppercase tracking-[0.12em] text-espresso-900">
                {full ? 'Row is full: remove one to add another' : 'Tap a design to add it'}
            </h2>
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {all.filter((p) => p.active).map((p) => {
                    const on = ids.includes(p.id);
                    return (
                        <li key={p.id} className="min-w-0">
                            <button
                                onClick={() => onChange(on ? ids.filter((x) => x !== p.id) : [...ids, p.id])}
                                disabled={full && !on}
                                aria-pressed={on}
                                aria-label={`${on ? 'Remove' : 'Add'} ${p.name}`}
                                className={`relative block aspect-[3/4] w-full overflow-hidden rounded-xl bg-oat-100 disabled:opacity-40 ${on ? 'ring-4 ring-espresso-900' : ''}`}
                            >
                                {p.images[0] && <Image src={p.images[0]} alt="" fill sizes="(min-width: 1024px) 160px, 30vw" className="object-cover" />}
                                {on && <span className="absolute right-2 top-2 rounded-full bg-espresso-900 p-1 text-cream"><Check className="h-3 w-3" /></span>}
                            </button>
                            <p className="mt-1 truncate text-[11px] text-espresso-700">{p.name}{p.soldOut ? ' · Sold out' : ''}</p>
                        </li>
                    );
                })}
            </ul>
        </>
    );
}

function CardPicker({ products, cards, onChange }: { products: Item[]; cards: Record<CardKey, string | null>; onChange: (c: Record<CardKey, string | null>) => void }) {
    const [card, setCard] = useState<CardKey>('women');
    const labels: Record<CardKey, string> = { women: 'Women', kids: 'Kids', all: 'Shop all' };
    const photos = products
        .filter((p) => card === 'all' || p.audience === card.toUpperCase())
        .flatMap((p) => p.images.map((url) => ({ url, name: p.name })))
        .filter((x, i, list) => list.findIndex((y) => y.url === x.url) === i);
    // a chosen photo stops counting if its product is hidden or the photo is removed
    const usable = new Set(products.flatMap((p) => p.images));
    const live = (key: CardKey) => (cards[key] && usable.has(cards[key]!) ? cards[key] : null);

    return (
        <>
            <div className="grid max-w-2xl grid-cols-3 gap-3">
                {(Object.keys(labels) as CardKey[]).map((key) => (
                    <button key={key} onClick={() => setCard(key)} aria-pressed={card === key} className="min-w-0 text-left">
                        <span className={`relative flex aspect-[4/5] items-center justify-center overflow-hidden rounded-2xl bg-oat-100 text-xs text-espresso-600 ${card === key ? 'ring-4 ring-espresso-900' : ''}`}>
                            {live(key) ? <Image src={live(key)!} alt="" fill sizes="220px" className="origin-top scale-[1.1] object-cover" /> : 'Automatic'}
                        </span>
                        <span className="mt-1.5 block text-sm font-bold text-espresso-900">{labels[key]}</span>
                    </button>
                ))}
            </div>
            <div className="mb-4 mt-8 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-espresso-900">Photo for {labels[card]}</h2>
                {cards[card] && (
                    <button onClick={() => onChange({ ...cards, [card]: null })} className="text-xs text-espresso-600 underline underline-offset-4">Choose automatically</button>
                )}
            </div>
            {photos.length === 0 ? (
                <p className="text-sm text-espresso-600">No photos here yet. Add a design with photos first.</p>
            ) : (
                <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                    {photos.map((p) => (
                        <li key={p.url}>
                            <button
                                onClick={() => onChange({ ...cards, [card]: p.url })}
                                aria-pressed={cards[card] === p.url}
                                aria-label={`Use photo of ${p.name}`}
                                className={`relative block aspect-[4/5] w-full overflow-hidden rounded-xl bg-oat-100 ${cards[card] === p.url ? 'ring-4 ring-espresso-900' : ''}`}
                            >
                                <Image src={p.url} alt="" fill sizes="(min-width: 1024px) 160px, 30vw" className="object-cover" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </>
    );
}
