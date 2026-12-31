import { useState } from "react";
import { toast } from "sonner";

import { AppLink } from "@/components/common/AppLink";
import { PersonRow } from "@/components/common/DetailParts";
import { Field } from "@/components/platform/Field";
import { ItemSection } from "@/components/practice/ItemPage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useActivity } from "@/lib/activity";
import type { Surface } from "@/lib/app-path";
import { loginPath } from "@/lib/auth-path";
import type { CatalogItem } from "@/lib/catalog";
import { addInboxItem, addRegistration } from "@/lib/inbox";
import type { LiveConsultant } from "@/lib/live-session";
import { usePushPath } from "@/lib/nav";
import { useSession } from "@/lib/session";

export function LiveConsultantPanel({
  item,
  consultant,
  surface,
}: {
  item: CatalogItem;
  consultant: LiveConsultant;
  surface: Surface;
}) {
  const { user } = useSession();
  const activity = useActivity();
  const pushPath = usePushPath();
  const registered = activity.state.registrations.includes(item.id);
  const signInHref = loginPath(
    surface === "app" ? `/dashboard/catalog/learn/live/${item.slug}` : `/learn/live/${item.slug}`,
  );
  const [infoName, setInfoName] = useState(user?.name ?? "");
  const [infoEmail, setInfoEmail] = useState(user?.email ?? "");
  const [infoPhone, setInfoPhone] = useState("");
  const [infoMessage, setInfoMessage] = useState("");
  const [college, setCollege] = useState(user?.college ?? "");
  const [year, setYear] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");

  return (
    <>
      <ItemSection title="Demo consultant">
        <PersonRow
          image={consultant.image || "/topics/rohan-mehta.jpg"}
          name={consultant.name}
          role={consultant.title}
        >
          <p>{consultant.bio}</p>
          <p className="mt-2 text-navy">{consultant.email}</p>
          <p className="text-navy">{consultant.phone}</p>
        </PersonRow>
      </ItemSection>

      <form
        className="max-w-[34rem] space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          addInboxItem({
            kind: "consultant",
            name: infoName,
            email: infoEmail,
            title: `Live session information: ${item.title}`,
            body: infoMessage,
            listingId: item.id,
            listingKind: item.kind,
            ...(infoPhone.trim() ? { phone: infoPhone.trim() } : {}),
            note: infoMessage,
          });
          setInfoMessage("");
          toast.success(`Information request sent to ${consultant.name}.`);
        }}
      >
        <div>
          <h2 className="text-2xl font-semibold text-navy">Send information</h2>
          <p className="mt-1 text-pretty text-muted-foreground">
            Ask the consultant for timings, fees, author details or the session plan.
          </p>
        </div>
        <Field label="Name">
          {(control) => (
            <Input
              {...control}
              value={infoName}
              onChange={(event) => setInfoName(event.target.value)}
              required
            />
          )}
        </Field>
        <Field label="Email">
          {(control) => (
            <Input
              {...control}
              type="email"
              value={infoEmail}
              onChange={(event) => setInfoEmail(event.target.value)}
              required
            />
          )}
        </Field>
        <Field label="Phone" optional>
          {(control) => (
            <Input
              {...control}
              value={infoPhone}
              onChange={(event) => setInfoPhone(event.target.value)}
            />
          )}
        </Field>
        <Field label="Question">
          {(control) => (
            <Textarea
              {...control}
              value={infoMessage}
              onChange={(event) => setInfoMessage(event.target.value)}
              required
            />
          )}
        </Field>
        <Button type="submit" size="xl" className="w-full sm:w-auto">
          Send to consultant
        </Button>
      </form>

      <form
        className="max-w-[34rem] space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (!user) {
            toast.error("Sign in to send a registration.");
            pushPath(signInHref);
            return;
          }
          if (registered) {
            toast.success("You are already registered for this live session.");
            return;
          }
          activity.register(item.id, item.title);
          activity.enroll(item.id, item.title);
          addRegistration({
            listingId: item.id,
            listingKind: item.kind,
            title: item.title,
            name: user.name,
            email: user.email,
            college,
            year,
            phone,
            note: note.trim()
              ? `Consultant: ${consultant.name}. ${note.trim()}`
              : `Consultant: ${consultant.name}`,
          });
          toast.success(`Registration sent to ${consultant.name}.`);
        }}
      >
        <div>
          <h2 className="text-2xl font-semibold text-navy">Send registration</h2>
          <p className="mt-1 text-pretty text-muted-foreground">
            Register for {item.title}. The consultant receives this registration and follows up.
          </p>
        </div>
        {user ? (
          <>
            <Field label="Name">
              {(control) => <Input {...control} value={user.name} readOnly />}
            </Field>
            <Field label="Email">
              {(control) => <Input {...control} value={user.email} readOnly />}
            </Field>
            <Field label="College or company">
              {(control) => (
                <Input
                  {...control}
                  value={college}
                  onChange={(event) => setCollege(event.target.value)}
                  required
                />
              )}
            </Field>
            <Field label="Year or role" optional>
              {(control) => (
                <Input
                  {...control}
                  value={year}
                  onChange={(event) => setYear(event.target.value)}
                />
              )}
            </Field>
            <Field label="Phone" optional>
              {(control) => (
                <Input
                  {...control}
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                />
              )}
            </Field>
            <Field label="Note for the consultant" optional>
              {(control) => (
                <Textarea
                  {...control}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
              )}
            </Field>
            <Button type="submit" size="xl" className="w-full sm:w-auto">
              {registered ? "Registered" : "Send registration"}
            </Button>
          </>
        ) : (
          <p className="text-muted-foreground">
            You need an account to send a registration.{" "}
            <AppLink
              href={signInHref}
              className="font-medium text-navy underline underline-offset-4"
            >
              Sign in
            </AppLink>
          </p>
        )}
      </form>
    </>
  );
}
