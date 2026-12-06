import { notFound } from "next/navigation";
import { ShowcaseClient } from "./_components/showcase-client";

export const dynamic = "force-dynamic";

/**
 * Internal Design System Showcase.
 * Strictly blocked on the server in production (returns HTTP 404).
 */
export default function DesignSystemPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <ShowcaseClient />;
}
