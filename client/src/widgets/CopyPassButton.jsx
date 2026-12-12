import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

export default function CopyPassButton({ code, label = 'Copy' }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success(`Copied pass code ${code}`);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error('Could not copy pass code');
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0B0B0F] border border-white/10 hover:border-[#FFB020] text-[11px] font-semibold text-[#F5F2EA] transition-colors"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-[#FFB020]" />}
      {copied ? 'Copied' : label}
    </button>
  );
}
