import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  persistent = false,
  children,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm"
      onClick={() => {
        if (!persistent) onClose();
      }}
    >
      <div
        className="w-full max-w-xl bg-[#171724] border-t border-x border-[#2A2A40] rounded-t-[20px] p-6 sm:p-7 shadow-deep max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-12 h-1.5 bg-[#2A2A40] rounded-full mx-auto mb-5" />
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h3 className="font-display text-xl font-bold text-[#F5F2EA]">{title}</h3>
            {subtitle && <p className="text-sm text-[#9A9AB0] mt-1">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sheet"
            className="w-10 h-10 rounded-full bg-[#1F1F30] border border-[#2A2A40] hover:border-[#FFB020] flex items-center justify-center text-[#F5F2EA] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
