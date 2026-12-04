// M-Pesa badge shown at checkout
export function MpesaMark() {
  return (
    <span className="inline-flex items-center gap-1.5" title="M-Pesa">
      <span className="flex h-6 shrink-0 items-center whitespace-nowrap rounded-[3px] bg-[#4CAF50] px-2 text-[11px] font-bold tracking-tight text-white">
        M-PESA
      </span>
      <span className="whitespace-nowrap text-sm font-medium text-ink-900">Lipa na M-Pesa</span>
    </span>
  );
}
