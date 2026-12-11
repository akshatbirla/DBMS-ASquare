import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function SlideOver({ open, onClose, title, subtitle, children }) {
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
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#171724] border-l border-[#2A2A40] h-full p-6 sm:p-7 overflow-y-auto shadow-deep"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#2A2A40] mb-6">
          <div>
            <h3 className="font-display text-xl font-bold text-[#F5F2EA]">{title}</h3>
            {subtitle && <p className="text-sm text-[#9A9AB0] mt-1">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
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
