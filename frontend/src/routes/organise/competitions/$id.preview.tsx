import { createFileRoute, getRouteApi } from "@tanstack/react-router";

import { CompetitionDetails } from "@/components/platform/CompetitionDetails";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/organise/competitions/$id/preview")({ component: PreviewTab });

const parent = getRouteApi("/organise/competitions/$id");

function PreviewTab() {
  const competition = parent.useLoaderData();
  return (
    <>
      <p className="mb-4 text-muted-foreground">This is the page visitors see, with your last saved details.</p>
      <div className="overflow-clip rounded-3xl border border-border bg-card">
        <CompetitionDetails
          competition={competition}
          action={
            <Button type="button" size="xl" className="w-full" disabled>
              Register
            </Button>
          }
        />
      </div>
    </>
  );
}
