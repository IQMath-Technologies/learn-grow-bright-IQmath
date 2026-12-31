import { ContentPage } from "@/components/common/ContentPage";
import { TextPlaceholder } from "@/components/common/Placeholders";
import { useCatalog } from "@/lib/catalog-context";
import type { PageId } from "@/lib/content-store";

export function LiveContentPage({ id }: { id: PageId }) {
  const { content, ready } = useCatalog();
  if (!ready) {
    return <TextPlaceholder />;
  }
  return <ContentPage page={content.pages[id]} />;
}
