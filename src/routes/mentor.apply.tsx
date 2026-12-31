import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { FormPage } from "@/components/common/FormPage";
import { Field } from "@/components/platform/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { loginPath } from "@/lib/auth-path";
import { addInboxItem } from "@/lib/inbox";
import { usePushPath } from "@/lib/nav";
import { useSession } from "@/lib/session";
import { handOver, takeOver } from "@/lib/use-kept-draft";

const answersShape = z.object({ domain: z.string(), experience: z.string() });

export const Route = createFileRoute("/mentor/apply")({
  head: () => ({ meta: [{ title: "Become a mentor | IQmath Technologies" }] }),
  component: MentorApply,
});

function MentorApply() {
  const { user } = useSession();
  const pushPath = usePushPath();
  const [domain, setDomain] = useState("");
  const [experience, setExperience] = useState("");

  useEffect(() => {
    const typed = takeOver("mentor", answersShape);
    if (!typed) return;
    setDomain(typed.domain);
    setExperience(typed.experience);
  }, []);

  return (
    <FormPage
      title="Become a mentor"
      intro="Tell us your domain and the sessions you can run. Sign in to submit an application."
      aside={
        <>
          <h2 className="text-lg font-semibold text-navy">What happens next</h2>
          <p className="mt-1 text-pretty text-muted-foreground">
            Our team reviews every application, then publishes mentor profiles in Learn.
          </p>
        </>
      }
    >
      <form
        className="space-y-5 rounded-2xl border border-border bg-card p-5 lg:p-6"
        onSubmit={(event) => {
          event.preventDefault();
          if (!user) {
            handOver("mentor", { domain, experience });
            pushPath(loginPath("/mentor/apply"));
            return;
          }
          addInboxItem({
            kind: "mentor",
            name: user.name,
            email: user.email,
            title: domain,
            body: experience,
          });
          setDomain("");
          setExperience("");
          toast.success("Mentor application sent to the admin inbox.");
        }}
      >
        <Field label="Domain" hint="For example: aptitude, web development, product design.">
          {(control) => <Input {...control} value={domain} onChange={(event) => setDomain(event.target.value)} required />}
        </Field>
        <Field label="Experience and services" hint="What you have done, and what you can help students with.">
          {(control) => (
            <Textarea {...control} rows={6} value={experience} onChange={(event) => setExperience(event.target.value)} required />
          )}
        </Field>
        <Button type="submit" size="xl">
          {user ? "Submit application" : "Sign in to submit"}
        </Button>
      </form>
    </FormPage>
  );
}
