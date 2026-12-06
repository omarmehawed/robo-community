"use client";

import { Check, Share2 } from "lucide-react";
import { useState } from "react";
import { Button, useToast } from "@/components/ui";

export interface ShareButtonProps {
  title: string;
  label: string;
  copiedMessage: string;
}

/**
 * Uses the native Web Share API where supported, with a working clipboard copy fallback.
 */
export function ShareButton({ title, label, copiedMessage }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);
  const { notify } = useToast();

  const handleShare = async () => {
    const url = window.location.href;
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // Fall through to clipboard copy if user cancels or share is unsupported in headless mode
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      notify({ variant: "success", title: copiedMessage });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      notify({ variant: "info", title: url });
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleShare}
      leadingIcon={copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
    >
      {label}
    </Button>
  );
}
