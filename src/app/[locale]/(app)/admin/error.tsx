"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button, Card, CardContent } from "@/components/ui";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-2xl py-12">
      <Card className="border-danger/30">
        <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
          <span className="bg-danger/10 text-danger flex h-12 w-12 items-center justify-center rounded-full">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="type-h3 text-brand-primary">Unable to load this admin section</h2>
          <p className="type-body-sm text-muted-foreground max-w-md">
            An unexpected error interrupted data loading. Your permissions and saved records were
            not affected.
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
            Try Again
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
