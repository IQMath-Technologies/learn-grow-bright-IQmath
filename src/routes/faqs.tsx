import { createFileRoute } from "@tanstack/react-router";

import { AppLink } from "@/components/common/AppLink";
import { TextPageTitle } from "@/components/common/ContentPage";
import { pageTitle, siteConfig } from "@/lib/site-config";

export const Route = createFileRoute("/faqs")({
  head: () => ({ meta: [{ title: pageTitle("FAQs") }] }),
  component: FaqsPage,
});

const faqs = [
  ["Does it cost anything?", "No. Entering and hosting are both free."],
  ["Who can enter?", `Anyone aged ${siteConfig.minimumAge} or older who meets the competition's own rules. Those rules are on its page.`],
  ["How do I join a friend's team?", "Ask the team leader for the invitation link and open it. Don't register separately, because one person can only be in one entry per competition."],
  ["Can I change my team after registering?", "Yes, until registration closes. After that teams are locked, and only the organiser can take someone out."],
  ["I didn't get the confirmation email.", "Check your spam folder first. Then log in and use “Send the link again” on your dashboard."],
  ["Can I change what I submitted?", "Yes, as often as you like until the round closes. Only the last version counts."],
  ["What does the organiser see about me?", "Your name, email, college or employer, course and graduation year. You agree to this each time you register. They never see your date of birth."],
  ["How long does a listing review take?", "It depends on how quickly we can confirm your organisation. A website and a college or company email address help. You get an email when it is decided."],
  ["Who gives out the prizes?", "The organiser. We don't collect or pay out money. If a prize does not arrive, ask the organiser first, then tell us."],
];

function FaqsPage() {
  return (
    <div className="container-page py-8 lg:py-12">
      <TextPageTitle title="Frequently asked questions" />
      <dl className="mt-8 divide-y divide-border border-y border-border lg:mt-12">
        {faqs.map(([question, answer]) => (
          <div key={question} className="grid gap-2 py-6 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-8 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-12">
            <dt className="text-lg font-semibold text-balance text-navy">{question}</dt>
            <dd className="max-w-[36rem] text-pretty text-muted-foreground">{answer}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-8">
        Still stuck?{" "}
        <AppLink href="/contact" className="text-navy underline underline-offset-4">
          Write to us
        </AppLink>
        .
      </p>
    </div>
  );
}
