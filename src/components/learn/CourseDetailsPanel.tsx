import { FactGrid, TagList } from "@/components/common/DetailParts";
import { ItemSection } from "@/components/practice/ItemPage";
import type { CatalogItem } from "@/lib/catalog";

export function CourseDetailsPanel({ item }: { item: CatalogItem }) {
  return (
    <>
      <ItemSection title="About the course">
        <p>{item.description}</p>
        {item.whatYouGet.length > 0 ? (
          <ul className="mt-3 list-disc space-y-2 pl-5">
            {item.whatYouGet.map((entry) => (
              <li key={entry}>{entry}</li>
            ))}
          </ul>
        ) : null}
        <TagList tags={item.tags} />
      </ItemSection>
      <ItemSection title="Course details">
        <FactGrid
          facts={[
            ["Mentor", item.organiser],
            ["Duration", item.duration],
            ["Level", item.level],
            ["Language", item.language],
            ["Category", item.category],
            ["Eligibility", item.eligibility],
          ]}
        />
      </ItemSection>
    </>
  );
}
