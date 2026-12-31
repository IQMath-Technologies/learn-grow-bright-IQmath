import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/app/EmptyState";
import { LimitDialog } from "@/components/app/LimitDialog";
import { AppLink } from "@/components/common/AppLink";
import { TextPlaceholder } from "@/components/common/Placeholders";
import { Field } from "@/components/platform/Field";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useActivity } from "@/lib/activity";
import { sectionHref } from "@/lib/app-path";
import { useCatalog } from "@/lib/catalog-context";
import { useSession } from "@/lib/session";

export function ArticleReader({
  id,
  slug,
  title,
  premium,
}: {
  id: string;
  slug: string;
  title: string;
  premium: boolean;
}) {
  const { content, ready } = useCatalog();
  const body = content.articles[slug];
  const { user } = useSession();
  const activity = useActivity();
  const [unlocked, setUnlocked] = useState(!premium);
  const [comment, setComment] = useState("");
  const [limitOpen, setLimitOpen] = useState(false);

  const comments = activity.state.comments[id] ?? [];

  if (!ready) return <TextPlaceholder />;
  if (!body) {
    return (
      <div className="container-page py-8 lg:py-12">
        <EmptyState title="Article not found" note="It may have been taken down, or the address has a typing mistake." />
      </div>
    );
  }

  return (
    <article className="container-page pt-2 pb-12 lg:pt-4">
      <AppLink
        href={sectionHref(`/resources/articles/${slug}`, user ? "app" : "public")}
        className="-ml-1 inline-flex min-h-11 items-center gap-1.5 px-1 text-sm text-muted-foreground hover:text-navy"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        About this article
      </AppLink>
      <h1 className="mt-2 max-w-[40rem] text-3xl font-semibold text-balance text-navy lg:text-4xl">{user ? "Article" : title}</h1>
      <p className="mt-6 max-w-[36rem] text-lg leading-relaxed text-pretty whitespace-pre-line text-navy">{unlocked ? body.full : body.free}</p>
      {!unlocked ? (
        <Button
          type="button"
          size="xl"
          className="mt-6"
          onClick={() => {
            if (!user) {
              toast.error("Sign in to unlock the full article.");
              return;
            }
            if (!activity.consume("premiumArticlesPerMonth", id)) {
              setLimitOpen(true);
              return;
            }
            setUnlocked(true);
          }}
        >
          Unlock full article
        </Button>
      ) : null}
      <div className="mt-8 flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            if (!user) {
              toast.error("Sign in to like.");
              return;
            }
            activity.likeArticle(id);
          }}
        >
          {activity.state.likedArticles.includes(id) ? "Liked" : "Like"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            void navigator.clipboard.writeText(window.location.href).then(() => toast.success("Link copied"));
          }}
        >
          Share
        </Button>
      </div>
      <section className="mt-8 max-w-[36rem] border-t border-border pt-8 lg:mt-12">
        <h2 className="text-2xl font-semibold text-navy">Comments</h2>
        {comments.length === 0 ? <p className="mt-2 text-muted-foreground">No comments yet. Yours can be the first.</p> : null}
        <ul className="mt-4 space-y-2">
          {comments.map((entry) => (
            <li key={entry} className="rounded-md bg-secondary px-4 py-3">
              {entry}
            </li>
          ))}
        </ul>
        <Field label="Your comment" className="mt-4">
          {(control) => <Textarea {...control} rows={4} value={comment} onChange={(event) => setComment(event.target.value)} />}
        </Field>
        <Button
          type="button"
          className="mt-3"
          onClick={() => {
            if (!user) {
              toast.error("Sign in to comment.");
              return;
            }
            if (!comment.trim()) return;
            activity.addComment(id, comment.trim());
            setComment("");
          }}
        >
          Post comment
        </Button>
      </section>
      <LimitDialog open={limitOpen} onOpenChange={setLimitOpen} />
    </article>
  );
}
