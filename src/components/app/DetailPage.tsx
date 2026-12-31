import { useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/app/EmptyState";
import { OpportunityCard } from "@/components/app/OpportunityCard";
import { RegisterDialog } from "@/components/app/RegisterDialog";
import { CourseDetailsPanel } from "@/components/learn/CourseDetailsPanel";
import { CourseEnrollExtras } from "@/components/learn/CourseEnrollExtras";
import { CourseGuidePanel } from "@/components/learn/CourseGuidePanel";
import { CourseModulesStage } from "@/components/learn/CourseModulesStage";
import { LiveConsultantPanel } from "@/components/learn/LiveConsultantPanel";
import { LiveAuthorPanel, LiveSessionDetailsPanel, LiveStructurePanel } from "@/components/learn/LiveSessionPanels";
import { useCatalog } from "@/lib/catalog-context";
import { courseGuideFor } from "@/lib/course-guide";
import { lessonsForCourse } from "@/lib/course-lessons";
import { courseMeta } from "@/lib/lms-store";
import { liveConsultantFor, liveGuideFor } from "@/lib/live-session";
import { AppLink } from "@/components/common/AppLink";
import { BackLink } from "@/components/common/BackLink";
import { FactGrid, TagList } from "@/components/common/DetailParts";
import { ToggleChips } from "@/components/common/ToggleChips";
import { Field, selectClass } from "@/components/platform/Field";
import { ItemPage, ItemSection, type ItemFact } from "@/components/practice/ItemPage";
import { Button } from "@/components/ui/button";
import { useActivity } from "@/lib/activity";
import { loginPath, withSearch } from "@/lib/auth-path";
import { kindLabels, kindPaths, type CatalogItem, type ListingKind } from "@/lib/catalog";
import { listingDate, listingMeta, relatedItems } from "@/lib/catalog-index";
import { appItemHref, isPublicReadable, publicActionLabel, sectionHref, type Surface } from "@/lib/app-path";
import { usePushPath } from "@/lib/nav";
import { hasPlusPlan } from "@/lib/plans";
import { addRegistration } from "@/lib/inbox";
import { listingTitle } from "@/lib/listing-title";
import { useSession } from "@/lib/session";

const listNames: Partial<Record<ListingKind, string>> = {
  course: "Courses",
  "live-course": "Live sessions",
};

const listingTabs = ["Details", "Dates & Deadlines", "FAQs"] as const;
const courseTabs = ["Details", "Agenda", "Modules", "Reference notes"] as const;
const liveTabs = ["Details", "Author", "Structure", "Consultant"] as const;
type DetailTab = (typeof listingTabs)[number] | (typeof courseTabs)[number] | (typeof liveTabs)[number];

export function DetailPage({
  item,
  surface = "public",
}: {
  item: CatalogItem | undefined;
  surface?: Surface;
}) {
  const { user } = useSession();
  const activity = useActivity();
  const pushPath = usePushPath();
  const nextPath = useRouterState({
    select: (state) => withSearch(state.location.pathname, state.location.searchStr ?? ""),
  });
  const signInHref = loginPath(item ? appItemHref(item) : nextPath);
  const { features, content } = useCatalog();
  const [slot, setSlot] = useState("2027-01-15 18:00 IST");
  const searchTab = useRouterState({
    select: (state) => tabFromLocation(state.location.search, state.location.searchStr ?? ""),
  });
  const [tab, setTab] = useState<DetailTab>(searchTab ?? "Details");
  const [registerOpen, setRegisterOpen] = useState(false);

  useEffect(() => {
    if (item && user) activity.viewItem(item.id);
  }, [activity, item, user]);

  useEffect(() => {
    if (searchTab) setTab(searchTab);
  }, [searchTab]);

  if (!item) {
    return (
      <div className="container-page py-16">
        <EmptyState title="Listing not found" note="This sample item is not in the catalog." />
      </div>
    );
  }

  const enrolled = activity.state.enrolled.includes(item.id);
  const registered = activity.state.registrations.includes(item.id);
  const tabs = item.kind === "course" ? courseTabs : item.kind === "live-course" ? liveTabs : listingTabs;
  const courseGuide =
    item.kind === "course"
      ? courseGuideFor(item.slug, item, lessonsForCourse(item.slug, content.courses), content.courseGuides)
      : null;
  const liveGuide = item.kind === "live-course" ? liveGuideFor(item.slug, item, content.liveGuides) : null;
  const liveConsultant = liveConsultantFor(content.liveConsultant);
  const watchingModules = item.kind === "course" && tab === "Modules" && enrolled;

  const goLogin = () => {
    toast.error("Sign in to continue.");
    pushPath(signInHref);
  };

  const primary = () => {
    if (surface === "public") {
      if (item.kind === "article") {
        pushPath(`/resources/articles/${item.slug}/read`);
        return;
      }
      if (item.kind === "resume-template") {
        pushPath(`/resources/resume?template=${item.slug}`);
        return;
      }
      if (!user) {
        goLogin();
        return;
      }
      pushPath(appItemHref(item));
      return;
    }
    if (!user) {
      goLogin();
      return;
    }
    if (item.kind === "course" || item.kind === "live-course") {
      if (enrolled) {
        if (item.kind === "course") {
          if (courseMeta(item.id).courseType === "coding") {
            pushPath(`/learn/courses/${item.slug}/learn`);
            return;
          }
          setTab("Modules");
          return;
        }
        toast.success("You are already enrolled.");
        return;
      }
      if (item.priceInr > 0 && !hasPlusPlan(user.plan)) {
        activity.enroll(item.id, item.title);
        toast.success("Sample checkout complete. Razorpay keys are not connected yet.");
        if (item.kind === "course") setTab("Modules");
        return;
      }
      activity.enroll(item.id, item.title);
      toast.success("Enrolled.");
      if (item.kind === "course") setTab("Modules");
      return;
    }
    if (
      item.kind === "workshop" ||
      item.kind === "competition" ||
      item.kind === "hackathon" ||
      item.kind === "campus"
    ) {
      if (registered) {
        toast.success("Already registered.");
        return;
      }
      if (features.registrationForms) {
        setRegisterOpen(true);
        return;
      }
      activity.register(item.id, item.title);
      addRegistration({
        listingId: item.id,
        listingKind: item.kind,
        title: item.title,
        name: user.name,
        email: user.email,
        college: user.college,
      });
      toast.success("Registered.");
      return;
    }
    if (item.kind === "mentorship" || item.kind === "mock-interview") {
      activity.book(item.id, item.title, slot);
      toast.success("Booking confirmed in this demo.");
      return;
    }
    if (item.kind === "skill-topic" || item.kind === "mock-test" || item.kind === "coding" || item.kind === "hiring-track") {
      if (!enrolled) {
        activity.enroll(item.id, item.title);
        toast.success("Enrolled.");
      }
      if (item.kind === "skill-topic") {
        pushPath(`/practice/skills/${item.slug}/play`);
        return;
      }
      if (item.kind === "mock-test") {
        pushPath(`/dashboard/catalog/practice/tests/${item.slug}`);
        return;
      }
      if (item.kind === "coding") {
        pushPath(`/practice/coding/${item.slug}/solve`);
        return;
      }
      pushPath(`/dashboard/catalog/practice/hiring/${item.slug}`);
      return;
    }
    startGatedFlow();
  };

  const primaryLabel = () => {
    if (surface === "public") return publicActionLabel(item, Boolean(user));
    if (item.kind === "course") {
      if (!enrolled) return "Enroll";
      return courseMeta(item.id).courseType === "coding" ? "Open challenges" : "Open modules";
    }
    if (item.kind === "workshop") return registered ? "Registered" : "Register";
    if (item.kind === "competition" || item.kind === "hackathon" || item.kind === "campus") {
      return registered ? "Registered" : "Register";
    }
    if (item.kind === "mentorship") return "Book session";
    if (item.kind === "mock-interview") return "Book interview";
    if (item.kind === "live-course") return enrolled ? "Continue" : "Enroll";
    if (item.kind === "skill-topic") return enrolled ? "Start practice" : "Enroll";
    if (item.kind === "mock-test") return enrolled ? "Start test" : "Enroll";
    if (item.kind === "hiring-track") return enrolled ? "Start track" : "Enroll";
    if (item.kind === "coding") return enrolled ? "Solve problem" : "Enroll";
    if (item.kind === "article") return "Read article";
    return "Open";
  };

  const startGatedFlow = () => {
    if (item.kind === "hiring-track") {
      pushPath(`/dashboard/catalog/practice/hiring/${item.slug}`);
      return;
    }
    if (item.kind === "article") {
      pushPath(`/resources/articles/${item.slug}/read`);
    }
  };

  const title = listingTitle(item, Boolean(user));
  const back = { href: sectionHref(kindPaths[item.kind], surface), label: listNames[item.kind] ?? kindLabels[item.kind] };
  const tabChips = (
    <ToggleChips
      label={`About ${title}`}
      options={tabs.map((entry) => ({ value: entry, label: entry }))}
      value={tab}
      onChange={setTab}
    />
  );
  const registerDialog =
    surface === "app" && user ? (
      <RegisterDialog item={item} user={user} open={registerOpen} onOpenChange={setRegisterOpen} />
    ) : null;

  if (watchingModules && courseGuide) {
    return (
      <div className="container-page pt-2 pb-12 lg:pt-4">
        <BackLink {...back} />
        <h1 className="mt-2 text-3xl font-semibold text-balance text-navy lg:text-4xl">{title}</h1>
        <div className="mt-6">{tabChips}</div>
        <div className="mt-6 lg:mt-8">
          <CourseModulesStage item={item} guide={courseGuide} />
        </div>
        {registerDialog}
      </div>
    );
  }

  const related = relatedItems(item);
  const facts: ItemFact[] = [["Price", item.priceInr === 0 ? "Free" : `₹${item.priceInr}`]];
  if (item.teamSize) facts.push(["Team", item.teamSize]);
  else facts.push(["Duration", item.duration]);
  if (item.kind !== "course") facts.push(["Schedule", listingMeta(item)]);
  facts.push([
    "Mode",
    <span key="mode" className="capitalize">
      {item.mode}
    </span>,
  ]);
  facts.push([item.kind === "live-course" ? "Author" : item.kind === "course" ? "Mentor" : "By", item.organiser]);
  if (item.prize) facts.push(["Prize", item.prize]);

  return (
    <>
      <ItemPage
        item={item}
        title={title}
        back={back}
        facts={facts}
        action={
          <>
            {surface === "app" && (item.kind === "mentorship" || item.kind === "mock-interview") ? (
              <Field label="Time" className="mb-2">
                {(control) => (
                  <select {...control} className={selectClass} value={slot} onChange={(event) => setSlot(event.target.value)}>
                    <option>2027-01-15 18:00 IST</option>
                    <option>2027-01-16 11:00 IST</option>
                    <option>2027-01-17 16:30 IST</option>
                  </select>
                )}
              </Field>
            ) : null}
            <Button type="button" size="xl" onClick={primary}>
              {primaryLabel()}
            </Button>
            {item.kind === "live-course" ? (
              <Button type="button" size="xl" variant="outline" onClick={() => setTab("Consultant")}>
                Ask the consultant
              </Button>
            ) : null}
            {surface === "app" && user ? <CourseEnrollExtras item={item} /> : null}
          </>
        }
        note={
          !user && !isPublicReadable(item.kind) ? (
            <>
              You need an account to use this.{" "}
              <AppLink href={signInHref} className="font-medium text-navy underline underline-offset-4">
                Sign in
              </AppLink>
            </>
          ) : null
        }
      >
        {tabChips}

        {tab === "Details" && item.kind === "course" ? <CourseDetailsPanel item={item} /> : null}

        {tab === "Details" && item.kind === "live-course" ? <LiveSessionDetailsPanel item={item} /> : null}

        {tab === "Author" && item.kind === "live-course" ? <LiveAuthorPanel item={item} /> : null}

        {tab === "Structure" && liveGuide ? <LiveStructurePanel guide={liveGuide} /> : null}

        {tab === "Consultant" && item.kind === "live-course" ? (
          <LiveConsultantPanel item={item} consultant={liveConsultant} surface={surface} />
        ) : null}

        {tab === "Details" && item.kind !== "course" && item.kind !== "live-course" ? (
          <>
            <ItemSection title="What you get">
              <p>{item.description}</p>
              <ul className="mt-3 list-disc space-y-2 pl-5">
                {item.whatYouGet.map((entry) => (
                  <li key={entry}>{entry}</li>
                ))}
              </ul>
              <TagList tags={item.tags} />
            </ItemSection>
            <ItemSection title="Who it is for">
              <p>{item.eligibility}</p>
            </ItemSection>
          </>
        ) : null}

        {courseGuide && tab === "Modules" ? <CourseModulesStage item={item} guide={courseGuide} /> : null}

        {courseGuide && (tab === "Agenda" || tab === "Reference notes") ? (
          <CourseGuidePanel tab={tab} guide={courseGuide} />
        ) : null}

        {tab === "Dates & Deadlines" ? (
          <ItemSection title="Dates and deadlines">
            <FactGrid
              facts={[
                ["Starts", item.startsOn ? listingDate(item.startsOn) : "Open now"],
                ["Closes", item.endsOn ? listingDate(item.endsOn) : "No close date on this sample listing"],
                [
                  "Status",
                  <span key="status" className="capitalize">
                    {item.status}
                  </span>,
                ],
              ]}
            />
          </ItemSection>
        ) : null}

        {tab === "FAQs" ? (
          <ItemSection title="Common questions">
            <dl className="divide-y divide-border border-y border-border">
              {item.faqs.map((faq) => (
                <div key={faq.q} className="py-4">
                  <dt className="font-semibold text-navy">{faq.q}</dt>
                  <dd className="mt-1">{faq.a}</dd>
                </div>
              ))}
            </dl>
          </ItemSection>
        ) : null}

        {related.length > 0 ? (
          <section>
            <h2 className="text-2xl font-semibold text-navy">Related</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2 lg:gap-5">
              {related.map((other) => (
                <OpportunityCard key={other.id} item={other} surface={surface} />
              ))}
            </div>
          </section>
        ) : null}
      </ItemPage>
      {registerDialog}
    </>
  );
}

function tabFromLocation(search: unknown, searchStr: string): DetailTab | null {
  if (typeof search === "object" && search !== null && "tab" in search && search.tab === "Modules") {
    return "Modules";
  }
  if (searchStr.includes("tab=Modules")) return "Modules";
  return null;
}
