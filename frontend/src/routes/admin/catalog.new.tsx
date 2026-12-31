import { createFileRoute } from "@tanstack/react-router";
import { requireAdminRoute } from "@/lib/admin-guard";
import { toast } from "sonner";

import { AdminShell } from "@/components/admin/AdminShell";
import { ListingForm } from "@/components/admin/ListingForm";
import { useCatalog } from "@/lib/catalog-context";
import { buildCatalogItem, managedCatalog, saveListing, uniqueSlug } from "@/lib/catalog-store";
import { generatedCourseGuide } from "@/lib/course-guide";
import { lessonsFromModules } from "@/lib/course-lessons";
import { emptyEventGuide } from "@/lib/event-guide";
import { isEventKind } from "@/lib/event-kinds";
import { generatedLiveGuide } from "@/lib/live-session";
import { usePushPath } from "@/lib/nav";

export const Route = createFileRoute("/admin/catalog/new")({
  beforeLoad: () => requireAdminRoute("/admin/catalog/new"),
  head: () => ({ meta: [{ title: "Add listing | IQmath Technologies" }] }),
  component: AdminNewListing,
});

const blank = buildCatalogItem({
  id: "draft",
  title: "",
  slug: "",
  kind: "course",
  summary: "",
  category: "General",
  status: "open",
  priceInr: 0,
  featured: false,
});

function AdminNewListing() {
  const { overrides, saveOverrides, contentOverrides, saveContent } = useCatalog();
  const pushPath = usePushPath();

  return (
    <AdminShell title="Add listing">
      <ListingForm
        initial={blank}
        submitLabel="Publish listing"
        onSubmit={(item) => {
          const created = {
            ...item,
            id: crypto.randomUUID(),
            slug: uniqueSlug(item.slug || item.title, managedCatalog(overrides)),
          };
          saveOverrides(saveListing(overrides, created));
          if (created.kind === "course") {
            const guide = generatedCourseGuide(created, []);
            saveContent({
              ...contentOverrides,
              courses: {
                ...contentOverrides.courses,
                [created.slug]: lessonsFromModules(guide.modules),
              },
              courseGuides: {
                ...contentOverrides.courseGuides,
                [created.slug]: guide,
              },
            });
          }
          if (created.kind === "live-course") {
            saveContent({
              ...contentOverrides,
              liveGuides: {
                ...contentOverrides.liveGuides,
                [created.slug]: generatedLiveGuide(created),
              },
            });
          }
          if (isEventKind(created.kind)) {
            saveContent({
              ...contentOverrides,
              eventGuides: {
                ...contentOverrides.eventGuides,
                [created.slug]: emptyEventGuide(created),
              },
            });
          }
          toast.success("Listing published.");
          pushPath(`/admin/catalog/${created.id}`);
        }}
      />
    </AdminShell>
  );
}
