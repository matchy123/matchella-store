import Link from 'next/link'
import React from 'react'
import { FaWhatsapp } from 'react-icons/fa'
import { siteConfig } from '@/lib/site'

export default function WhatsappIcon() {
  return (
    <div className="fixed bottom-4 right-4 z-20 sm:right-6">
      <Link
        href={`https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent('Hi Matchella! I have a question about an order.')}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Matchella on WhatsApp"
      >
        <FaWhatsapp className="h-12 w-12 rounded-full bg-[#25D366] p-2.5 text-white shadow-lg transition-opacity hover:opacity-90 sm:h-14 sm:w-14 sm:p-3" />
      </Link>
    </div>
  )
}
