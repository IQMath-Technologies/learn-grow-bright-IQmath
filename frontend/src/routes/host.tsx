import { createFileRoute } from "@tanstack/react-router";

import { AppLink } from "@/components/common/AppLink";
import { Button } from "@/components/ui/button";
import { artForHref } from "@/lib/item-images";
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
    <div className="container-page py-4 lg:py-6">
      <div className="grid items-center overflow-hidden rounded-3xl bg-finish-lilac px-6 pt-8 lg:grid-cols-[minmax(0,1fr)_26rem] lg:px-14 lg:py-10">
        <div>
          <h1 className="text-4xl font-semibold text-balance text-navy lg:text-6xl">Run your hackathon or competition here</h1>
          <p className="mt-4 max-w-xl text-lg text-pretty text-navy/80 lg:mt-6 lg:text-xl">
            For colleges, companies, clubs and communities. Hosting is free, and so is entering.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild size="xl">
              <AppLink href="/organise">Start a competition</AppLink>
            </Button>
            <Button asChild size="xl" variant="secondary">
              <AppLink href="/contact">Ask a question</AppLink>
            </Button>
          </div>
        </div>
        <img src={artForHref("/host")} alt="" width={600} height={600} className="mx-auto w-full max-w-72 object-contain lg:max-w-none" />
      </div>
      <dl className="mt-12 grid gap-x-12 gap-y-8 sm:grid-cols-2 lg:mt-18 lg:grid-cols-3 lg:gap-y-12">
        {features.map(([name, text]) => (
          <div key={name}>
            <dt className="text-xl font-semibold text-navy">{name}</dt>
            <dd className="mt-2 text-pretty text-muted-foreground">{text}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-12 mb-12 border-t border-border pt-6 text-muted-foreground lg:mt-18">
        <span className="block max-w-[36rem] text-pretty">
          Our team checks every organisation and listing before it goes public. Prizes are your responsibility: we don't collect or pay out
          money.
        </span>
      </p>
    </div>
  );
}
