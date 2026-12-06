"use client";

import { DEFAULT_LOCALE, getMessages, getTextDirection } from "@/i18n";

interface GlobalErrorProps {
  reset: () => void;
}

export default function GlobalError({ reset }: GlobalErrorProps) {
  const locale = DEFAULT_LOCALE;
  const messages = getMessages(locale);

  return (
    <html lang={locale} dir={getTextDirection(locale)}>
      <body className="bg-background text-foreground flex min-h-dvh items-center justify-center p-6">
        <div className="flex max-w-md flex-col items-start gap-4">
          <h1 className="text-2xl font-semibold">{messages.errors.unexpectedTitle}</h1>
          <p className="text-muted-foreground text-sm">{messages.errors.unexpectedDescription}</p>
          <button
            type="button"
            onClick={reset}
            className="bg-primary text-primary-foreground rounded-md px-4 py-2 text-sm font-medium"
          >
            {messages.errors.retryAction}
          </button>
        </div>
      </body>
    </html>
  );
}
