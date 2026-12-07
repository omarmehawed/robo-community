import { Container } from "@/components/layouts";
import { Card, CardContent, Skeleton } from "@/components/ui";

export default function PublicLoading() {
  return (
    <div className="flex flex-col" aria-busy="true" aria-live="polite">
      <div className="bg-brand-primary/95 py-16">
        <Container size="dashboard">
          <div className="flex flex-col gap-3">
            <Skeleton className="h-4 w-28 bg-white/15" />
            <Skeleton className="h-10 w-96 max-w-full bg-white/20" />
            <Skeleton className="h-5 w-120 max-w-full bg-white/15" />
          </div>
        </Container>
      </div>
      <section className="bg-surface-secondary py-14">
        <Container size="dashboard">
          <div className="grid gap-6 md:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="flex flex-col gap-3 p-5">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                </CardContent>
              </Card>
            ))}
          </div>
        </Container>
      </section>
    </div>
  );
}
