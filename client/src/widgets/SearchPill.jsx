import { Search, X } from 'lucide-react';

export default function SearchPill({ value, onChange, placeholder = 'Search shows, venues, tags...', className = '' }) {
  return (
    <div
      className={`relative flex items-center bg-[#171724] border border-[#2A2A40] focus-within:border-[#FFB020] rounded-full px-4 py-2.5 transition-colors ${className}`}
    >
      <Search className="w-4 h-4 text-[#9A9AB0] shrink-0 mr-2.5" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-transparent text-sm text-[#F5F2EA] placeholder-[#9A9AB0] focus:outline-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="ml-2 text-[#9A9AB0] hover:text-[#F5F2EA] p-0.5 rounded-full"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
