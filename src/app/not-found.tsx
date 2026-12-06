import Link from "next/link";
import { RootShell } from "@/components/layouts/root-shell";
import { DEFAULT_LOCALE, getMessages } from "@/i18n";

export default function NotFound() {
  const messages = getMessages(DEFAULT_LOCALE);

  return (
    <RootShell>
      <section className="flex flex-col items-start gap-4 py-12">
        <p className="text-muted-foreground font-mono text-sm">404</p>
        <h1 className="text-2xl font-semibold tracking-tight">{messages.errors.notFoundTitle}</h1>
        <p className="text-muted-foreground text-sm">{messages.errors.notFoundDescription}</p>
        <Link
          href="/"
          className="border-border bg-surface text-foreground rounded-md border px-4 py-2 text-sm font-medium"
        >
          {messages.errors.backHome}
        </Link>
      </section>
    </RootShell>
  );
}
