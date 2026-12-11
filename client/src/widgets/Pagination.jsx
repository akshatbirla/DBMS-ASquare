import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ pageInfo, onPageChange }) {
  if (!pageInfo || pageInfo.totalPages <= 1) return null;
  const { page, totalPages, total } = pageInfo;

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 pt-4">
      <p className="text-xs text-[#9A9AB0]">
        Page <span className="text-[#F5F2EA] font-semibold">{page}</span> of{' '}
        <span className="text-[#F5F2EA] font-semibold">{totalPages}</span> ({total} total)
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#171724] border border-[#2A2A40] text-xs font-semibold text-[#F5F2EA] disabled:opacity-40 hover:border-[#FFB020] min-h-[40px]"
        >
          <ChevronLeft className="w-4 h-4" />
          Prev
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#171724] border border-[#2A2A40] text-xs font-semibold text-[#F5F2EA] disabled:opacity-40 hover:border-[#FFB020] min-h-[40px]"
        >
          Next
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
