import { createFileRoute, useRouterState } from "@tanstack/react-router";

import { CatalogDetail } from "@/components/app/CatalogDetail";
import { EventNestedPage } from "@/components/events/EventNestedPage";
import { CourseDynamicPage } from "@/components/learn/CourseDynamicPage";
import { KindListing } from "@/components/app/KindListing";
import { isEventKind } from "@/lib/event-kinds";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { SectionHub } from "@/components/app/SectionHub";
import { EmptyState } from "@/components/app/EmptyState";
import { ResumeBuilder } from "@/components/resources/ResumeBuilder";
import type { AreaId } from "@/lib/catalog";
import { catalogPageByPath } from "@/lib/catalog-pages";
import { workspaceTitle } from "@/lib/site-data";

function isAreaId(value: string): value is AreaId {
  return value === "learn" || value === "practice" || value === "compete" || value === "resources";
}

export const Route = createFileRoute("/dashboard/catalog/$")({
  validateSearch: (search: Record<string, unknown>) => {
    const template = search["template"];
    const tab = search["tab"];
    return {
      ...(typeof template === "string" && template.length > 0 ? { template } : {}),
      ...(tab === "Modules" ? { tab: "Modules" as const } : {}),
    };
  },
  head: () => ({ meta: [{ title: "Student dashboard | IQmath Technologies" }] }),
  component: DashboardCatalogPage,
});

function DashboardCatalogPage() {
  const { _splat } = Route.useParams();
  const { template } = Route.useSearch();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const rawSplat = (_splat ?? pathname.replace(/^\/dashboard\/catalog\/?/, "")).replace(/\/$/, "");
  const splat = rawSplat.startsWith("resources/coding")
    ? rawSplat.replace("resources/coding", "practice/coding")
    : rawSplat;
  const parts = splat.split("/").filter(Boolean);

  return (
    <DashboardShell padded={false}>
      <CatalogBody parts={parts} template={template ?? ""} />
    </DashboardShell>
  );
}

function CatalogBody({ parts, template }: { parts: string[]; template: string }) {
  if (parts.length === 1 && parts[0] && isAreaId(parts[0])) {
    return <SectionHub areaId={parts[0]} />;
  }

  if (parts[0] === "resources" && parts[1] === "resume" && parts.length === 2) {
    return (
      <div className="container-page py-3 sm:py-4">
        <h1 className="text-3xl font-semibold text-balance text-navy lg:text-4xl">
          {workspaceTitle("resources/resume") ?? "Resume Builder"}
        </h1>
        <div className="mt-4">
          <ResumeBuilder initialTemplate={template} embedded />
        </div>
      </div>
    );
  }

  if (parts[0] === "practice" && parts[1] === "bank") {
    return (
      <div className="container-page py-8">
        <EmptyState title="Section not found" note="Choose a category from the menu." />
      </div>
    );
  }

  if (parts.length === 2) {
    const page = catalogPageByPath(`${parts[0]}/${parts[1]}`);
    if (!page) {
      return (
        <div className="container-page py-8">
          <EmptyState title="Section not found" note="Choose a category from the menu." />
        </div>
      );
    }
    const title = workspaceTitle(`${parts[0]}/${parts[1]}`) ?? page.title;
    return page.statuses ? (
      <KindListing
        kind={page.kind}
        title={title}
        description={page.description}
        statuses={page.statuses}
        surface="app"
      />
    ) : (
      <KindListing kind={page.kind} title={title} description={page.description} surface="app" />
    );
  }

  if (parts.length === 3) {
    const page = catalogPageByPath(`${parts[0]}/${parts[1]}`);
    const slug = parts[2];
    if (!page || !slug) {
      return (
        <div className="container-page py-8">
          <EmptyState title="Listing not found" note="Open a listing from the catalog." />
        </div>
      );
    }
    return <CatalogDetail kind={page.kind} slug={slug} surface="app" />;
  }

  if (parts.length === 4) {
    const page = catalogPageByPath(`${parts[0]}/${parts[1]}`);
    const slug = parts[2];
    const action = parts[3];
    if (page && slug && isEventKind(page.kind) && (action === "register" || action === "team" || action === "submit")) {
      return <EventNestedPage kind={page.kind} slug={slug} action={action} surface="app" />;
    }
  }

  if (parts[0] === "learn" && parts[1] === "courses" && parts[3] === "pages" && parts.length === 5) {
    const slug = parts[2];
    const pageSlug = parts[4];
    if (slug && pageSlug) return <CourseDynamicPage slug={slug} pageSlug={pageSlug} surface="app" />;
  }

  return (
    <div className="container-page py-8">
      <EmptyState title="Section not found" note="Choose a category from the menu." />
    </div>
  );
}
