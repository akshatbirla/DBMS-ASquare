import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function BreadcrumbTrail({ items = [] }) {
  if (!items.length) return null;

  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-[#9A9AB0] mb-4">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <span key={item.label} className="inline-flex items-center gap-1.5">
            {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-[#3A3A55]" />}
            {item.to && !isLast ? (
              <Link to={item.to} className="hover:text-[#FFB020] transition-colors">
                {item.label}
              </Link>
            ) : (
              <span className={isLast ? 'text-[#F5F2EA] font-semibold' : ''}>{item.label}</span>
            )}
          </span>
        );
      })}
    </nav>
  );
}
