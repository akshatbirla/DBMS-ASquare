import BottomSheet from './BottomSheet';

export default function ConfirmSheet({
  open,
  onClose,
  onConfirm,
  title = 'Confirm action',
  message,
  confirmLabel = 'Confirm',
  loading = false,
  danger = true,
}) {
  return (
    <BottomSheet open={open} onClose={onClose} title={title} persistent>
      <p className="text-sm text-[#9A9AB0] leading-relaxed mb-6">{message}</p>
      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          className="px-6 py-3 rounded-full bg-[#1F1F30] border border-[#2A2A40] text-sm font-semibold text-[#F5F2EA] hover:border-[#9A9AB0] min-h-[48px]"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className={`px-6 py-3 rounded-full text-sm font-semibold min-h-[48px] transition-colors disabled:opacity-50 ${
            danger
              ? 'bg-[#F87171] hover:bg-red-500 text-[#0B0B14]'
              : 'bg-[#FFB020] hover:bg-[#E69E00] text-[#0B0B14]'
          }`}
        >
          {loading ? 'Working...' : confirmLabel}
        </button>
      </div>
    </BottomSheet>
  );
}
