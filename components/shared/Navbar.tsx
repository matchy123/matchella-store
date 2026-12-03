'use client'

import { useState, useRef, useEffect } from 'react'
import { Dialog, DialogBackdrop, DialogPanel } from '@headlessui/react';
import { Menu as MenuIcon, Search as SearchIcon, ShoppingBag, X as XIcon, Heart, ChevronDownIcon } from 'lucide-react';
import { navigation } from '@/constants/navigation';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { getCart } from '@/services/cart';
import useCartStore from '@/store/cartStore';
import useFirstNameStore from '@/store/usernameStore';
import useWishlistStore from '@/store/favoriteProductStore';
import { getMe } from '@/services/order';
import { paymentsEnabled } from '@/lib/features';
import DropDown from '../ui/DropDown';
import ProductDropdown from '../ui/ProductDropdown';
import Logo from './Logo';

const navText = 'text-[11px] font-bold uppercase tracking-[0.14em]';

export default function Navbar() {
    const [open, setOpen] = useState(false)
    const { firstname, setFirstname } = useFirstNameStore();
    const cartItemCount = useCartStore((state) => state.cart.items.length);
    const setGlobalCart = useCartStore((state) => state.setGlobalCart);

    const [showUserMenu, setShowUserMenu] = useState(false);
    const [openCategory, setOpenCategory] = useState<string | null>(null);
    const navRef = useRef<HTMLElement | null>(null);

    // On the home page the header floats transparently over the hero until you scroll
    const pathname = usePathname();
    const [scrolled, setScrolled] = useState(false);
    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 24);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);
    const overHero = pathname === '/' && !scrolled && !open;

    function closeMenus() {
        setShowUserMenu(false);
        setOpenCategory(null);
    }

    // Close desktop menus on outside click or Escape
    useEffect(() => {
        function handlePointer(event: MouseEvent) {
            if (navRef.current && !navRef.current.contains(event.target as Node)) closeMenus();
        }
        function handleKey(event: KeyboardEvent) {
            if (event.key === 'Escape') closeMenus();
        }
        document.addEventListener('mousedown', handlePointer);
        document.addEventListener('keydown', handleKey);
        return () => {
            document.removeEventListener('mousedown', handlePointer);
            document.removeEventListener('keydown', handleKey);
        };
    }, []);

    // Load the wishlist (again after signing in or out) so every heart shows the right state
    useEffect(() => {
        useWishlistStore.getState().load();
    }, [firstname]);

    // Who is signed in: show the remembered name straight away, then confirm with the server
    // (this also picks up sign-ins that happened elsewhere, e.g. coming back from Google)
    useEffect(() => {
        const storedFirstname = localStorage.getItem('firstname');
        if (storedFirstname) setFirstname(storedFirstname);
        getMe()
            .then(({ user }) => {
                localStorage.setItem('firstname', user.firstname);
                setFirstname(user.firstname);
            })
            .catch((err) => {
                if (err?.response?.status === 401) {
                    localStorage.removeItem('firstname');
                    setFirstname('');
                }
            });
    }, [setFirstname]);

    useEffect(() => {
        async function fetchCart() {
            try {
                const res = await getCart();
                useCartStore.getState().setGlobalCart(res.cart);
            } catch {
                setGlobalCart({ items: [], subtotal: 0, deliveryFee: 0, totalPrice: 0 });
            }
        }
        fetchCart();
    }, [firstname]);

    function toggleCategory(id: string) {
        setShowUserMenu(false);
        setOpenCategory((prev) => (prev === id ? null : id));
    }

    function toggleUserMenu() {
        setOpenCategory(null);
        setShowUserMenu((prev) => !prev);
    }

    const iconLink = 'relative p-2 text-espresso-900 transition-colors hover:text-espresso-500';

    return (
        <div
            className={`sticky top-0 z-50 w-full transition-colors duration-300 ${
                overHero ? 'bg-transparent' : 'bg-cream/95 backdrop-blur supports-[backdrop-filter]:bg-cream/85'
            }`}
        >
            {/* Mobile slide-over menu */}
            <Dialog open={open} onClose={setOpen} className="relative z-50 lg:hidden">
                <DialogBackdrop
                    transition
                    className="fixed inset-0 bg-espresso-950/40 transition-opacity duration-300 ease-linear data-[closed]:opacity-0"
                />
                <div className="fixed inset-0 z-50 flex">
                    <DialogPanel
                        transition
                        className="relative flex w-full max-w-xs transform flex-col overflow-y-auto bg-cream transition duration-300 ease-in-out data-[closed]:-translate-x-full"
                    >
                        <div className="flex items-center justify-between border-b border-espresso-900/10 px-5 py-4">
                            <Link href="/" onClick={() => setOpen(false)} aria-label="Matchella home">
                                <Logo className="h-14 w-auto" />
                            </Link>
                            <button type="button" onClick={() => setOpen(false)} className="-mr-1.5 p-1.5 text-espresso-900">
                                <span className="sr-only">Close menu</span>
                                <XIcon aria-hidden="true" strokeWidth={1.5} className="size-6" />
                            </button>
                        </div>

                        <div className="px-5 py-6">
                            {navigation.categories.map((category) => (
                                <div key={category.id} className="mb-8 last:mb-0">
                                    <p className="font-wide text-base text-espresso-900">{category.name}</p>
                                    <ul className="mt-3 flex flex-col space-y-3">
                                        {category.sections.flatMap((section) => section.items).map((item) => (
                                            <li key={item.href}>
                                                <Link
                                                    href={item.href}
                                                    onClick={() => setOpen(false)}
                                                    className="text-sm text-espresso-700 transition-colors hover:text-espresso-900"
                                                >
                                                    {item.name}
                                                </Link>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>

                        <div className="space-y-4 border-t border-espresso-900/10 px-5 py-6">
                            {navigation.pages.map((page) => (
                                <Link key={page.name} href={page.href} onClick={() => setOpen(false)} className="btn btn-butter w-full">
                                    {page.name}
                                </Link>
                            ))}
                        </div>

                        <div className="mt-auto space-y-4 border-t border-espresso-900/10 px-5 py-6 text-sm">
                            {firstname ? (
                                <>
                                    <p className="eyebrow">Hi, {firstname}</p>
                                    <Link href="/customer" onClick={() => setOpen(false)} className="block text-espresso-700 hover:text-espresso-900">My account</Link>
                                    {paymentsEnabled && (
                                        <Link href="/customer/orders" onClick={() => setOpen(false)} className="block text-espresso-700 hover:text-espresso-900">Your orders</Link>
                                    )}
                                    <Link href="/customer/wishlist" onClick={() => setOpen(false)} className="block text-espresso-700 hover:text-espresso-900">Wishlist</Link>
                                </>
                            ) : (
                                <>
                                    <Link href="/sign-in" onClick={() => setOpen(false)} className="block text-espresso-700 hover:text-espresso-900">Sign in</Link>
                                    <Link href="/register" onClick={() => setOpen(false)} className="block text-espresso-700 hover:text-espresso-900">Create an account</Link>
                                </>
                            )}
                        </div>
                    </DialogPanel>
                </div>
            </Dialog>

            <header className={`border-b transition-colors duration-300 ${overHero ? 'border-transparent' : 'border-espresso-900/10'}`}>
                <nav ref={navRef} aria-label="Top" className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-20 lg:px-10">
                    {/* Left: menu button (mobile) + wordmark */}
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setOpen(true)}
                            className="-ml-1.5 p-1.5 text-espresso-900 lg:hidden"
                        >
                            <span className="sr-only">Open menu</span>
                            <MenuIcon aria-hidden="true" strokeWidth={1.5} className="size-6" />
                        </button>
                        <Link href="/" onClick={closeMenus} aria-label="Matchella home" className="shrink-0">
                            <Logo priority className="h-14 w-auto lg:h-16" />
                        </Link>
                    </div>

                    {/* Centre: categories (desktop) */}
                    <ul className={`hidden items-center gap-x-8 text-espresso-900 lg:flex ${navText}`}>
                        {navigation.categories.map((category) => {
                            const links = category.sections.flatMap((section) =>
                                section.items.map((item) => ({ name: item.name, href: item.href }))
                            );
                            const isOpen = openCategory === category.id;
                            return (
                                <li key={category.id} className="relative">
                                    <button
                                        onClick={() => toggleCategory(category.id)}
                                        aria-expanded={isOpen}
                                        className={`inline-flex items-center gap-1 uppercase transition-colors ${isOpen ? 'text-espresso-500' : 'hover:text-espresso-500'}`}
                                    >
                                        {category.name}
                                        <ChevronDownIcon className={`h-3.5 w-3.5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                                    </button>
                                    {isOpen && (
                                        <div className="absolute left-1/2 top-full z-40 -translate-x-1/2 pt-4">
                                            <div className="animate-nav-flyout">
                                                <ProductDropdown links={links} onNavigate={closeMenus} />
                                            </div>
                                        </div>
                                    )}
                                </li>
                            );
                        })}
                    </ul>

                    {/* Right: account + icons */}
                    <div className="flex items-center">
                        <div className="relative mr-3 hidden lg:flex">
                            {firstname ? (
                                <button
                                    onClick={toggleUserMenu}
                                    className={`inline-flex items-center gap-1 text-espresso-900 outline-none hover:text-espresso-500 ${navText}`}
                                >
                                    Hi, {firstname}
                                    <ChevronDownIcon className={`h-4 w-4 transition-transform duration-200 ${showUserMenu ? 'rotate-180' : ''}`} />
                                </button>
                            ) : (
                                <Link href="/sign-in" className={`text-espresso-900 hover:text-espresso-500 ${navText}`}>
                                    Sign in
                                </Link>
                            )}
                            {showUserMenu && firstname && <DropDown onNavigate={closeMenus} />}
                        </div>

                        <Link href="/search" onClick={closeMenus} className={iconLink}>
                            <span className="sr-only">Search</span>
                            <SearchIcon aria-hidden="true" strokeWidth={1.75} className="size-5" />
                        </Link>
                        <Link href="/customer/wishlist" onClick={closeMenus} className={`${iconLink} hidden sm:block`}>
                            <span className="sr-only">Wishlist</span>
                            <Heart aria-hidden="true" strokeWidth={1.75} className="size-5" />
                        </Link>
                        <Link href="/cart" onClick={closeMenus} className={iconLink}>
                            <span className="sr-only">Bag</span>
                            <ShoppingBag aria-hidden="true" strokeWidth={1.75} className="size-5" />
                            {cartItemCount > 0 && (
                                <span className="absolute right-0 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-butter px-1 text-[9px] font-bold leading-none text-espresso-900">
                                    {cartItemCount}
                                </span>
                            )}
                        </Link>

                        <Link href="/products" onClick={closeMenus} className="btn btn-butter btn-sm ml-3 hidden lg:inline-flex">
                            Shop now
                        </Link>
                    </div>
                </nav>
            </header>
        </div>
    )
}
