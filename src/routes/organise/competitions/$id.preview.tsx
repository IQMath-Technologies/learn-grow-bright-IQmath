import { createFileRoute, getRouteApi } from "@tanstack/react-router";

import { CompetitionDetails } from "@/components/platform/CompetitionDetails";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/organise/competitions/$id/preview")({ component: PreviewTab });

const parent = getRouteApi("/organise/competitions/$id");

function PreviewTab() {
  const competition = parent.useLoaderData();
  return (
    <>
      <p className="mb-3 text-sm text-muted-foreground">This is the page visitors see, with your last saved details.</p>
      <div className="overflow-clip rounded-2xl border border-border bg-card">
        <CompetitionDetails
          competition={competition}
          action={
            <Button type="button" size="lg" className="w-full" disabled>
              Register
            </Button>
          }
        />
      </div>
    </>
  );
}
