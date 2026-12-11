import { Sparkles } from 'lucide-react';

export default function EmptyArena({
  title = 'No shows in this arena yet',
  subtitle = 'Check back soon or adjust your filters to discover campus shows.',
  actionLabel,
  onAction,
}) {
  return (
    <div className="bg-[#171724] border border-[#2A2A40] rounded-[20px] p-10 text-center flex flex-col items-center justify-center">
      <div className="w-14 h-14 rounded-full bg-[#1F1F30] border border-[#2A2A40] flex items-center justify-center text-[#FFB020] mb-4">
        <Sparkles className="w-6 h-6" />
      </div>
      <h3 className="font-display text-xl font-bold text-[#F5F2EA]">{title}</h3>
      <p className="text-sm text-[#9A9AB0] max-w-md mt-2">{subtitle}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-6 px-6 py-3 rounded-full bg-[#FFB020] hover:bg-[#E69E00] text-[#0B0B14] text-sm font-semibold transition-colors min-h-[48px]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
