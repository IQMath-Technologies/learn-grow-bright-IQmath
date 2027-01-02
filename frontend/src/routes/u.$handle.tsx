import { createFileRoute } from "@tanstack/react-router";

import { TextPlaceholder } from "@/components/common/Placeholders";
import { EmptyState } from "@/components/app/EmptyState";
import { PublicProfile } from "@/components/student/PublicProfile";
import { readStoredActivity } from "@/lib/activity";
import { useCatalog } from "@/lib/catalog-context";
import { demoLearners } from "@/lib/demo-learners";
import { useSession } from "@/lib/session";

export const Route = createFileRoute("/u/$handle")({
  head: () => ({ meta: [{ title: "Student profile | IQmath Technologies" }] }),
  component: PublicProfilePage,
});

function PublicProfilePage() {
  const { handle } = Route.useParams();
  const { ready, user } = useSession();
  const { features } = useCatalog();
  if (!ready) {
    return <TextPlaceholder />;
  }
  if (!features.publicProfiles) {
    return (
      <div className="container-page py-16">
        <EmptyState title="Public profiles are hidden" note="An admin turned this feature off." />
      </div>
    );
  }
  const profile = user?.handle === handle ? user : demoLearners.findPublicUser(handle);
  if (!profile) {
    return (
      <div className="container-page py-16">
        <EmptyState title="Profile not found" note="This learner has not published a public profile." />
      </div>
    );
  }

  return <PublicProfile profile={profile} activity={readStoredActivity(profile.id)} ownProfile={user?.id === profile.id} />;
}
