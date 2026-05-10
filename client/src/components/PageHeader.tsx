import { ArrowLeft } from "lucide-react";
import { useLocation } from "wouter";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  rightSlot?: React.ReactNode;
  className?: string;
}

export default function PageHeader({
  title,
  subtitle,
  showBack = false,
  rightSlot,
  className,
}: PageHeaderProps) {
  const [, navigate] = useLocation();

  return (
    <header
      className={cn(
        "sticky top-0 z-40 bg-primary text-primary-foreground px-4 py-3 flex items-center gap-3",
        className
      )}
      style={{ boxShadow: "0 2px 8px oklch(0.52 0.22 25 / 0.3)" }}
    >
      {showBack && (
        <button
          onClick={() => window.history.back()}
          className="p-1 -ml-1 rounded-lg hover:bg-white/10 active:bg-white/20 transition-colors"
        >
          <ArrowLeft size={22} />
        </button>
      )}
      <div className="flex-1 min-w-0">
        <h1 className="text-base font-semibold leading-tight truncate">{title}</h1>
        {subtitle && (
          <p className="text-xs text-primary-foreground/70 truncate">{subtitle}</p>
        )}
      </div>
      {rightSlot && <div className="flex items-center gap-2 shrink-0">{rightSlot}</div>}
    </header>
  );
}
