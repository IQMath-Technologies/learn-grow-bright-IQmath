import { EmptyState } from "@/components/app/EmptyState";
import { ItemDetails, ItemPage } from "@/components/practice/ItemPage";
import { PracticeProgress } from "@/components/practice/PracticeProgress";
import { Button } from "@/components/ui/button";
import { useActivity } from "@/lib/activity";
import { appCatalogPath, sectionHref, type Surface } from "@/lib/app-path";
import { loginPath } from "@/lib/auth-path";
import { getItem } from "@/lib/catalog-index";
import { useCatalog } from "@/lib/catalog-context";
import { usePushPath } from "@/lib/nav";
import { useSession } from "@/lib/session";
import { priceText } from "@/lib/plans";

export function MockTestDetailPage({
  slug,
  surface = "public",
}: {
  slug: string;
  surface?: Surface;
}) {
  const item = getItem("mock-test", slug);
  const { content } = useCatalog();
  const { user } = useSession();
  const { state } = useActivity();
  const pushPath = usePushPath();
  const test = content.tests[slug];

  if (!item || !test) {
    return (
      <div className="container-page py-8 lg:py-12">
        <EmptyState title="Mock test not found" note="It may have been taken down, or the address has a typing mistake." />
      </div>
    );
  }

  const start = () => {
    const path = `/practice/tests/${slug}/attempt`;
    if (!user) {
      pushPath(loginPath(path));
      return;
    }
    if (surface === "public") {
      pushPath(appCatalogPath(`/practice/tests/${slug}`));
      return;
    }
    pushPath(path);
  };

  return (
    <ItemPage
      item={item}
      title={item.title}
      back={{ href: sectionHref("/practice/tests", surface), label: "Mock Tests" }}
      facts={[
        ["Questions", test.questions.length],
        ["Time", `${test.minutes} minutes`],
        ["Topic", item.category],
        ["Level", item.level],
        ["Price", priceText(item.priceInr)],
      ]}
      action={
        <Button type="button" size="xl" onClick={start}>
          {!user ? "Log in to take the test" : surface === "public" ? "Open in workspace" : "Take the test"}
        </Button>
      }
      note={user ? null : "Your results and progress appear here after you log in."}
    >
      <ItemDetails item={item} about={<p className="mb-3">Timed questions in the same format as your assessment.</p>} />
      {user ? (
        <PracticeProgress
          testResults={state.results.filter((result) => result.testId === item.id)}
          interviewResults={[]}
          skills={[]}
          learnHref={appCatalogPath}
          only="tests"
        />
      ) : null}
    </ItemPage>
  );
}
