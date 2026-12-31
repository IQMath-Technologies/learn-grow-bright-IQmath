import { useEffect, useState } from "react";

import { Field, selectClass } from "@/components/platform/Field";
import { Notice, Problem } from "@/components/platform/Notice";
import { useAction } from "@/components/platform/use-action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { sendContactMessageFn } from "@/lib/platform/platform.functions";
import { useSession } from "@/lib/session";

const REPORT = "Report a listing";
const topics = ["My account", "Entering a competition", "Hosting a competition", REPORT, "Something else"];

/** `reported` is the address part of the listing someone came here to report. */
export function ContactForm({ reported = null }: { reported?: string | null }) {
  const { user } = useSession();
  const { run, pending, problem, fields } = useAction();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState(reported ? REPORT : (topics[0] ?? ""));
  const [message, setMessage] = useState(reported ? `Listing: /competitions/${reported}\n\nWhat is wrong with it: ` : "");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setEmail(user.email);
  }, [user]);

  const send = async () => {
    const result = await run(sendContactMessageFn({ data: { name, email: email.trim(), topic, message } }));
    if (result.ok) setSent(true);
  };

  if (sent) return <Notice tone="good">Thank you. Your message reached our team, and we reply to {email.trim()}.</Notice>;

  return (
    <form
      noValidate
      className="space-y-5 rounded-2xl border border-border bg-card p-5 lg:p-6"
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      <Field label="Name" error={fields["name"]}>
        {(control) => <Input {...control} autoComplete="name" maxLength={191} value={name} onChange={(event) => setName(event.target.value)} />}
      </Field>
      <Field label="Email" hint="We reply here." error={fields["email"]}>
        {(control) => <Input {...control} type="email" autoComplete="email" maxLength={255} value={email} onChange={(event) => setEmail(event.target.value)} />}
      </Field>
      <Field label="About" error={fields["topic"]}>
        {(control) => (
          <select {...control} className={selectClass} value={topic} onChange={(event) => setTopic(event.target.value)}>
            {topics.map((entry) => (
              <option key={entry}>{entry}</option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Message" error={fields["message"]}>
        {(control) => <Textarea {...control} rows={6} maxLength={5000} value={message} onChange={(event) => setMessage(event.target.value)} />}
      </Field>
      <Problem message={problem} />
      <Button type="submit" size="xl" disabled={pending}>
        {pending ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}
