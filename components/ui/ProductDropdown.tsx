'use client'

import Link from "next/link"

export default function ProductDropdown({ links, onNavigate }: ProductDropdownProps) {
    return (
        <div className="min-w-[13rem] overflow-hidden rounded-2xl border border-espresso-900/10 bg-cream shadow-[0_18px_40px_-20px_rgba(62,39,35,0.35)]">
            <ul className="py-2">
                {links.map((link) => (
                    <li key={link.href}>
                        <Link
                            href={link.href}
                            onClick={onNavigate}
                            className="block px-4 py-2.5 text-[11px] uppercase tracking-[0.18em] text-espresso-700 transition-colors hover:bg-butter-100 hover:text-espresso-900"
                        >
                            {link.name}
                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    )
}
