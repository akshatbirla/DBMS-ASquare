import { Moon } from 'lucide-react';

export default function ThemeNote() {
  return (
    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#171724] border border-[#2A2A40] text-xs text-[#9A9AB0]">
      <Moon className="w-3.5 h-3.5 text-[#FFB020]" />
      <span>Midnight Poster Theme (Dark-only by design)</span>
    </div>
  );
}
