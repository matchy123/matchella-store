'use client';

import { useState } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import Image from '@/components/ui/ProductImage';

export type GridItem = { id: string; name: string; image?: string; tags?: string[]; faded?: boolean };

type Props = {
    items: GridItem[];
    onMove: (from: number, to: number) => void;
    onRemove?: (id: string) => void;
    className?: string;
    pageSize?: number; // shows where each shop page starts
};

// Photos you can move: drag with a mouse, or tap one and then tap the spot it should go to
export default function PhotoGrid({ items, onMove, onRemove, className = '', pageSize }: Props) {
    const [picked, setPicked] = useState<string | null>(null);
    const [over, setOver] = useState<string | null>(null);
    const pickedIndex = items.findIndex((i) => i.id === picked);

    function place(to: number) {
        if (pickedIndex !== -1 && pickedIndex !== to) onMove(pickedIndex, to);
        setPicked(null);
        setOver(null);
    }

    return (
        <ul className={`grid gap-3 ${className}`}>
            {items.map((item, i) => {
                const isPicked = item.id === picked;
                // hidden designs take no spot in the shop, so they aren't numbered
                const spot = items.slice(0, i).filter((x) => !x.faded).length;
                return (
                    <li key={item.id} className="min-w-0">
                        {pageSize && items.length > pageSize ? (
                            <p className="mb-1 h-4 truncate text-[10px] font-bold uppercase tracking-wider text-espresso-600">
                                {!item.faded && spot % pageSize === 0 ? `Page ${spot / pageSize + 1}` : ''}
                            </p>
                        ) : null}
                        <div
                            draggable
                            onDragStart={(e) => {
                                e.dataTransfer.effectAllowed = 'move';
                                e.dataTransfer.setData('text/plain', item.id);
                                setPicked(item.id);
                            }}
                            onDragEnd={() => {
                                setPicked(null);
                                setOver(null);
                            }}
                            onDragOver={(e) => {
                                if (pickedIndex === -1) return; // dragged from somewhere else
                                e.preventDefault();
                                setOver(item.id);
                            }}
                            onDrop={(e) => {
                                e.preventDefault();
                                place(i);
                            }}
                            className={`relative aspect-[3/4] cursor-grab overflow-hidden rounded-2xl bg-oat-100 ring-offset-2 ring-offset-oat-50 transition ${
                                isPicked ? 'scale-95 ring-4 ring-espresso-900' : over === item.id ? 'ring-4 ring-butter-400' : ''
                            }`}
                        >
                            {/* a div, because Firefox can't drag something that starts on a <button> */}
                            <div
                                role="button"
                                tabIndex={0}
                                aria-label={picked && !isPicked ? `Move here: position ${i + 1}` : `${item.name}, position ${i + 1}. Tap to move`}
                                aria-pressed={isPicked}
                                onClick={() => (pickedIndex === -1 ? setPicked(item.id) : place(i))}
                                onKeyDown={(e) => {
                                    if (e.key !== 'Enter' && e.key !== ' ') return;
                                    e.preventDefault();
                                    if (pickedIndex === -1) setPicked(item.id);
                                    else place(i);
                                }}
                                className="absolute inset-0"
                            >
                                {item.image ? (
                                    <Image
                                        src={item.image}
                                        alt=""
                                        fill
                                        draggable={false}
                                        sizes="(min-width: 768px) 200px, 45vw"
                                        className={`pointer-events-none object-cover ${item.faded ? 'opacity-40' : ''}`}
                                    />
                                ) : (
                                    <span className="text-xs text-espresso-600">No photo</span>
                                )}
                            </div>
                            <span className="pointer-events-none absolute left-2 top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-espresso-900 px-1.5 text-[11px] font-bold text-cream">
                                {item.faded ? '–' : spot + 1}
                            </span>
                            {onRemove && (
                                <button
                                    type="button"
                                    aria-label={`Remove ${item.name}`}
                                    onClick={() => onRemove(item.id)}
                                    className="absolute right-2 top-2 rounded-full bg-cream/95 p-1.5 text-espresso-700 hover:text-red-700"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            )}
                            <div className="pointer-events-none absolute inset-x-2 bottom-2 flex items-end justify-between">
                                <button
                                    type="button"
                                    aria-label={`Move ${item.name} earlier`}
                                    disabled={i === 0}
                                    onClick={() => onMove(i, i - 1)}
                                    className="pointer-events-auto rounded-full bg-cream/95 p-2 disabled:invisible"
                                >
                                    <ArrowLeft className="h-3.5 w-3.5" />
                                </button>
                                <button
                                    type="button"
                                    aria-label={`Move ${item.name} later`}
                                    disabled={i === items.length - 1}
                                    onClick={() => onMove(i, i + 1)}
                                    className="pointer-events-auto rounded-full bg-cream/95 p-2 disabled:invisible"
                                >
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </button>
                            </div>
                        </div>
                        <p className="mt-1.5 truncate text-xs text-espresso-800">{item.name}</p>
                        {item.tags?.length ? <p className="truncate text-[11px] font-bold text-espresso-600">{item.tags.join(' · ')}</p> : null}
                    </li>
                );
            })}
        </ul>
    );
}
