"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

interface PaginationBarProps {
  page: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  onPageChange: (nextPage: number) => void;
  className?: string;
}

export function PaginationBar({
  page,
  totalPages,
  hasPreviousPage,
  hasNextPage,
  onPageChange,
  className = "",
}: PaginationBarProps) {
  const tCommon = useTranslations("common");

  if (totalPages <= 1) return null;

  return (
    <div
      className={`flex items-center justify-between gap-3 pt-3 text-xs ${className}`}
    >
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={!hasPreviousPage || page <= 1}
        onClick={() => onPageChange(Math.max(1, page - 1))}
      >
        {tCommon("previous")}
      </Button>
      <span className="text-muted-foreground tabular-nums">
        {tCommon("pageOf", { page, total: totalPages })}
      </span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={!hasNextPage || page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        {tCommon("next")}
      </Button>
    </div>
  );
}
