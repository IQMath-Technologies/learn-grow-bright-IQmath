import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";

import { LiveContentPage } from "@/components/common/LiveContentPage";
import { Button } from "@/components/ui/button";
import { loginPath } from "@/lib/auth-path";
import { useCatalog } from "@/lib/catalog-context";
import { addInboxItem } from "@/lib/inbox";
import { usePushPath } from "@/lib/nav";
import { useSession } from "@/lib/session";

export const Route = createFileRoute("/careers")({
  head: () => ({ meta: [{ title: "Careers | IQmath Technologies" }] }),
  component: CareersPage,
});

function CareersPage() {
  const { user } = useSession();
  const { content } = useCatalog();
  const pushPath = usePushPath();
  return (
    <div>
      <LiveContentPage id="careers" />
      <section className="container-page pb-12">
        <h2 className="text-2xl font-semibold text-navy lg:text-3xl">Roles on this demo</h2>
        <div className="mt-4 grid gap-4 lg:mt-6 lg:gap-5 sm:grid-cols-2">
          {content.careers.map((role) => (
            <article key={role.id} className="flex flex-col items-start rounded-2xl bg-primary-soft p-5 lg:p-6">
              <h3 className="text-lg font-semibold text-navy">{role.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {role.team}, {role.location}
              </p>
              <p className="mt-4 mb-6 max-w-[36rem] text-pretty text-navy">{role.summary}</p>
              <Button
                type="button"
                className="mt-auto"
                onClick={() => {
                  if (!user) {
                    pushPath(loginPath("/careers"));
                    return;
                  }
                  addInboxItem({
                    kind: "career",
                    name: user.name,
                    email: user.email,
                    title: role.title,
                    body: role.summary,
                  });
                  toast.success("Interest saved for admin review.");
                }}
              >
                Register interest
              </Button>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
