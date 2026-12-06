"use client";

import { Check, ChevronsUpDown, Search } from "lucide-react";
import { Popover } from "radix-ui";
import { useId, useMemo, useState } from "react";
import { cn } from "@/lib/utilities";

export interface ComboboxOption {
  value: string;
  label: string;
}

export interface ComboboxProps {
  options: readonly ComboboxOption[];
  value?: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyLabel?: string;
  disabled?: boolean;
  className?: string;
}

export function Combobox({
  options,
  value,
  onValueChange,
  placeholder = "Select an option...",
  searchPlaceholder = "Search...",
  emptyLabel = "No matching options.",
  disabled = false,
  className,
}: ComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const listboxId = useId();

  const selected = options.find((opt) => opt.value === value);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.label.toLowerCase().includes(q));
  }, [options, query]);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          disabled={disabled}
          className={cn(
            "border-input bg-surface text-foreground flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-md border px-3 py-2 text-start text-sm disabled:cursor-not-allowed disabled:opacity-50",
            className,
          )}
        >
          <span className={cn(!selected && "text-muted-foreground")}>
            {selected ? selected.label : placeholder}
          </span>
          <ChevronsUpDown className="text-muted-foreground h-4 w-4 shrink-0" aria-hidden="true" />
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={4}
          className="border-border-subtle bg-surface-elevated shadow-elevated z-[var(--z-dropdown)] w-[var(--radix-popover-trigger-width)] rounded-md border p-2"
        >
          <div className="relative mb-2">
            <Search
              className="text-muted-foreground pointer-events-none absolute inset-y-0 start-2.5 my-auto h-3.5 w-3.5"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="border-input bg-surface text-foreground placeholder:text-muted-foreground h-8 w-full rounded-sm border ps-8 pe-2 text-sm"
            />
          </div>

          <ul id={listboxId} role="listbox" className="max-h-56 overflow-y-auto">
            {filtered.length === 0 ? (
              <li className="text-muted-foreground px-2 py-3 text-center text-xs">{emptyLabel}</li>
            ) : (
              filtered.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <li key={opt.value} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onClick={() => {
                        onValueChange(opt.value);
                        setOpen(false);
                        setQuery("");
                      }}
                      className="hover:bg-muted flex w-full cursor-pointer items-center justify-between rounded-sm px-2.5 py-1.5 text-start text-sm"
                    >
                      <span>{opt.label}</span>
                      {isSelected ? (
                        <Check className="text-primary h-4 w-4" aria-hidden="true" />
                      ) : null}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
