import { DEFAULT_LOCALE, getMessages } from "@/i18n";

export default function Loading() {
  const messages = getMessages(DEFAULT_LOCALE);

  return (
    <div
      role="status"
      aria-live="polite"
      className="text-muted-foreground flex min-h-[40dvh] items-center justify-center p-6 text-sm"
    >
      {messages.loading.label}
    </div>
  );
}
