import { createFileRoute } from "@tanstack/react-router";

import { AppLink } from "@/components/common/AppLink";
import { Button } from "@/components/ui/button";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/host")({
  head: () => ({
    meta: [
      { title: pageTitle("Host a competition") },
      { name: "description", content: "Run a hackathon or competition: registrations, teams, submissions and results in one place, free of charge." },
    ],
  }),
  component: HostPage,
});

const features = [
  ["A public page", "Dates, eligibility, rounds, prizes and rules, with a link that is ready to share."],
  ["Registrations that check themselves", "Age, eligibility, team size and deadlines are enforced for you, and nobody can enter twice."],
  ["Teams", "Leaders invite members with a link. You see which teams are complete."],
  ["Submissions", "Text, links and files, stamped with the time we received them. Late ones are refused."],
  ["Results", "Choose who goes through each round, then publish. Everyone gets an email and sees their own result."],
  ["Your data", "Download every registration as an Excel file at any time."],
];

function HostPage() {
  return (
    <div className="container-page py-8 lg:py-14">
      <h1 className="max-w-3xl text-3xl font-extrabold text-balance text-navy sm:text-5xl">Run your hackathon or competition here</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
        For colleges, companies, clubs and communities. Hosting is free, and so is entering.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button asChild size="xl">
          <AppLink href="/organise">Start a competition</AppLink>
        </Button>
        <Button asChild size="xl" variant="outline">
          <AppLink href="/contact">Ask a question</AppLink>
        </Button>
      </div>
      <dl className="mt-12 grid gap-x-10 gap-y-8 border-t border-border pt-10 sm:grid-cols-2 lg:grid-cols-3">
        {features.map(([name, text]) => (
          <div key={name}>
            <dt className="font-display text-lg font-bold text-navy">{name}</dt>
            <dd className="mt-1 text-muted-foreground">{text}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-12 max-w-2xl text-muted-foreground">
        Our team checks every organisation and listing before it goes public. Prizes are your responsibility: we don't collect or pay out money.
      </p>
    </div>
  );
}
