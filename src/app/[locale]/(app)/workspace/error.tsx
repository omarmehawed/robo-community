"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { Container } from "@/components/layouts";
import { Button, Card, CardContent } from "@/components/ui";

export default function WorkspaceError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="bg-surface-secondary py-14">
      <Container size="narrow">
        <Card className="border-danger/30">
          <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
            <span className="bg-danger/10 text-danger flex h-12 w-12 items-center justify-center rounded-full">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="type-h3 text-brand-primary">Unable to load your workspace</h2>
            <p className="type-body-sm text-muted-foreground max-w-md">
              A temporary error occurred while loading your records. Please retry.
            </p>
            {error.digest ? (
              <p className="type-mono text-muted-foreground text-xs">Ref: {error.digest}</p>
            ) : null}
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => reset()}
              leadingIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
            >
              Retry
            </Button>
          </CardContent>
        </Card>
      </Container>
    </section>
  );
}
