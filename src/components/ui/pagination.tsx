import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utilities";
import { Button } from "./button";

export interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  previousLabel?: string;
  nextLabel?: string;
  className?: string;
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
  previousLabel = "Previous",
  nextLabel = "Next",
  className,
}: PaginationProps) {
  const safeTotal = Math.max(1, totalPages);
  const pages = Array.from({ length: safeTotal }, (_, i) => i + 1);

  return (
    <nav
      aria-label="Pagination"
      className={cn("flex flex-wrap items-center justify-between gap-2", className)}
    >
      <Button
        variant="outline"
        size="sm"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        leadingIcon={<ChevronLeft className="h-4 w-4 rtl:rotate-180" />}
      >
        {previousLabel}
      </Button>

      <div className="flex items-center gap-1">
        {pages.map((num) => (
          <Button
            key={num}
            variant={num === page ? "primary" : "ghost"}
            size="sm"
            aria-current={num === page ? "page" : undefined}
            onClick={() => onPageChange(num)}
            className="min-w-8 px-2 tabular-nums"
          >
            {num}
          </Button>
        ))}
      </div>

      <Button
        variant="outline"
        size="sm"
        disabled={page >= safeTotal}
        onClick={() => onPageChange(page + 1)}
        trailingIcon={<ChevronRight className="h-4 w-4 rtl:rotate-180" />}
      >
        {nextLabel}
      </Button>
    </nav>
  );
}
