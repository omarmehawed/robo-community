"use client";

import { useEffect } from "react";
import { DEFAULT_LOCALE, getMessages } from "@/i18n";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  const messages = getMessages(DEFAULT_LOCALE);

  useEffect(() => {
    // Only log the opaque digest on the client; never expose internal stack details.
    if (error.digest) {
      console.error("Application error digest:", error.digest);
    }
  }, [error.digest]);

  return (
    <section className="mx-auto flex min-h-[50dvh] max-w-xl flex-col items-start justify-center gap-4 px-6 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">{messages.errors.unexpectedTitle}</h1>
      <p className="text-muted-foreground text-sm">{messages.errors.unexpectedDescription}</p>
      <button
        type="button"
        onClick={reset}
        className="bg-primary text-primary-foreground rounded-md px-4 py-2 text-sm font-medium"
      >
        {messages.errors.retryAction}
      </button>
    </section>
  );
}
