export function LoadingStrip({ label }) {
  return (
    <div className="rounded-[8px] border border-acid/20 bg-acid/10 px-4 py-3 text-sm font-semibold text-paper">
      <span className="mr-2 inline-block h-2 w-2 animate-pulse rounded-[3px] bg-acid" />
      {label}
    </div>
  );
}
