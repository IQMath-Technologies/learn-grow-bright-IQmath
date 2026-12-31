import { createFileRoute } from "@tanstack/react-router";

import { EmptyState } from "@/components/app/EmptyState";
import { ArticleReader } from "@/components/resources/ArticleReader";
import { getItem } from "@/lib/catalog-index";

export const Route = createFileRoute("/resources/articles/$slug/read")({
  component: ReadArticle,
});

function ReadArticle() {
  const { slug } = Route.useParams();
  const item = getItem("article", slug);
  if (!item) {
    return (
      <div className="container-page py-8 lg:py-12">
        <EmptyState title="Article not found" note="It may have been taken down, or the address has a typing mistake." />
      </div>
    );
  }
  return <ArticleReader id={item.id} slug={item.slug} title={item.title} premium={Boolean(item.premium)} />;
}
