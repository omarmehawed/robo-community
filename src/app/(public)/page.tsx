import { DEFAULT_LOCALE, getMessages } from "@/i18n";
import { getSystemInfo } from "@/modules/system";

export default function HomePage() {
  const messages = getMessages(DEFAULT_LOCALE);
  const system = getSystemInfo();

  return (
    <section className="flex flex-col gap-6">
      <header className="border-border flex flex-col gap-2 border-b pb-6">
        <span className="border-border bg-surface text-muted-foreground w-fit rounded-full border px-3 py-1 text-xs font-medium">
          {messages.app.phaseTag}
        </span>
        <h1 className="text-3xl font-semibold tracking-tight">{messages.app.heading}</h1>
        <p className="text-muted-foreground max-w-2xl text-sm">{messages.app.description}</p>
      </header>

      <dl className="grid gap-4 sm:grid-cols-2">
        <div className="border-border bg-surface rounded-lg border p-4">
          <dt className="text-muted-foreground text-xs font-medium">
            {messages.status.architectureLabel}
          </dt>
          <dd className="mt-1 text-sm font-medium">{messages.status.architectureValue}</dd>
        </div>

        <div className="border-border bg-surface rounded-lg border p-4">
          <dt className="text-muted-foreground text-xs font-medium">
            {messages.status.healthEndpointLabel}
          </dt>
          <dd className="mt-1 font-mono text-sm">
            /api/health <span className="text-muted-foreground">({system.version})</span>
          </dd>
        </div>
      </dl>
    </section>
  );
}
