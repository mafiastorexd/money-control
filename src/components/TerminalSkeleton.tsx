export default function TerminalSkeleton({ label = 'Querying local SQLite vault...' }: { label?: string }) {
  return (
    <div
      aria-busy="true"
      aria-label={label}
      className="rounded-[6px] border border-[#36342F] bg-[#181816] p-4 font-mono"
    >
      <div className="flex items-center gap-2.5 text-xs text-[#9C988E] mb-3">
        <span className="w-2 h-2 rounded-full bg-[#D97757] animate-pulse" />
        <span>● {label}</span>
      </div>
      <div className="border-l-2 border-[#36342F] pl-[14px] space-y-2.5">
        <div className="h-[14px] w-[85%] rounded-[3px] cli-shimmer" />
        <div className="h-[14px] w-[65%] rounded-[3px] cli-shimmer" />
        <div className="h-[14px] w-[45%] rounded-[3px] cli-shimmer" />
      </div>
    </div>
  );
}
