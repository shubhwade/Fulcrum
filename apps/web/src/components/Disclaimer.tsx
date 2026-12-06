export function Disclaimer({ compact = false }: { compact?: boolean }) {
  return (
    <div
      role="note"
      className={`flex gap-3 rounded-2xl border border-accent-2/30 bg-accent-2/10 text-text ${compact ? 'p-3 text-xs' : 'p-4 text-sm'}`}
    >
      <svg
        className="mt-0.5 shrink-0 text-accent-2"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
        <path d="M12 7v6M12 16.5v.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <p>
        <strong className="font-semibold">Not financial, legal or tax advice.</strong> These are
        estimates from simplified models and the numbers you enter. Real outcomes depend on your
        company&apos;s actual documents and your full tax situation. Talk to a qualified
        professional before acting.
      </p>
    </div>
  );
}
