import { useState } from "react";
import { toast } from "sonner";

import { AppLink } from "@/components/common/AppLink";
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
      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="flex items-center gap-2 text-lg font-bold text-navy">
          <span className="h-5 w-1 rounded-full bg-primary" />
          Demo consultant
        </h2>
        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start">
          <img
            src={consultant.image || "/topics/rohan-mehta.jpg"}
            alt={consultant.name}
            className="size-20 shrink-0 rounded-2xl object-cover"
          />
          <div className="min-w-0">
            <p className="font-display text-xl font-bold text-navy">{consultant.name}</p>
            <p className="mt-1 text-sm font-medium text-primary">{consultant.title}</p>
            <p className="mt-2 text-sm text-muted-foreground">{consultant.bio}</p>
            <p className="mt-2 text-sm text-navy">{consultant.email}</p>
            <p className="text-sm text-navy">{consultant.phone}</p>
          </div>
        </div>
      </section>

      <form
        className="rounded-2xl border border-border bg-card p-4"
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
        <h2 className="text-lg font-bold text-navy">Send information</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Ask the consultant for timings, fees, author details or the session plan.
        </p>
        <label className="mt-4 block text-sm">
          Name
          <Input className="mt-1" value={infoName} onChange={(event) => setInfoName(event.target.value)} required />
        </label>
        <label className="mt-4 block text-sm">
          Email
          <Input
            className="mt-1"
            type="email"
            value={infoEmail}
            onChange={(event) => setInfoEmail(event.target.value)}
            required
          />
        </label>
        <label className="mt-4 block text-sm">
          Phone
          <Input className="mt-1" value={infoPhone} onChange={(event) => setInfoPhone(event.target.value)} />
        </label>
        <label className="mt-4 block text-sm">
          Question
          <Textarea className="mt-1" value={infoMessage} onChange={(event) => setInfoMessage(event.target.value)} required />
        </label>
        <Button type="submit" className="mt-4 rounded-full">
          Send to consultant
        </Button>
      </form>

      <form
        className="rounded-2xl border border-border bg-card p-4"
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
            note: note.trim() ? `Consultant: ${consultant.name}. ${note.trim()}` : `Consultant: ${consultant.name}`,
          });
          toast.success(`Registration sent to ${consultant.name}.`);
        }}
      >
        <h2 className="text-lg font-bold text-navy">Send registration</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Register for {item.title}. The consultant receives this registration and follows up.
        </p>
        {user ? (
          <>
            <label className="mt-4 block text-sm">
              Name
              <Input className="mt-1" value={user.name} readOnly />
            </label>
            <label className="mt-4 block text-sm">
              Email
              <Input className="mt-1" value={user.email} readOnly />
            </label>
            <label className="mt-4 block text-sm">
              College or company
              <Input className="mt-1" value={college} onChange={(event) => setCollege(event.target.value)} required />
            </label>
            <label className="mt-4 block text-sm">
              Year or role
              <Input className="mt-1" value={year} onChange={(event) => setYear(event.target.value)} />
            </label>
            <label className="mt-4 block text-sm">
              Phone
              <Input className="mt-1" value={phone} onChange={(event) => setPhone(event.target.value)} />
            </label>
            <label className="mt-4 block text-sm">
              Note for the consultant
              <Textarea className="mt-1" value={note} onChange={(event) => setNote(event.target.value)} />
            </label>
            <Button type="submit" className="mt-4 rounded-full">
              {registered ? "Registered" : "Send registration"}
            </Button>
          </>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">
            Sign in to send a registration.{" "}
            <AppLink href={signInHref} className="font-semibold text-primary">
              Login
            </AppLink>
          </p>
        )}
      </form>
    </>
  );
}
