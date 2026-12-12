export default function CategoryFilterStrip({ tags = [], activeTagId, onSelect }) {
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1">
      <button
        type="button"
        onClick={() => onSelect('')}
        className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors border ${
          !activeTagId
            ? 'bg-[#FFB020] text-[#0B0B0F] border-[#FFB020]'
            : 'bg-[#15151D] text-[#9A97A3] border-white/10 hover:text-[#F5F2EA]'
        }`}
      >
        All Shows
      </button>
      {tags.map((tag) => {
        const active = activeTagId === tag.id;
        return (
          <button
            key={tag.id}
            type="button"
            onClick={() => onSelect(active ? '' : tag.id)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors border ${
              active
                ? 'bg-[#FFB020] text-[#0B0B0F] border-[#FFB020]'
                : 'bg-[#15151D] text-[#9A97A3] border-white/10 hover:text-[#F5F2EA]'
            }`}
          >
            {tag.tag_name}
          </button>
        );
      })}
    </div>
  );
}
