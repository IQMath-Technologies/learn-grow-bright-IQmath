import { Skeleton } from "@/components/ui/skeleton";

const four = ["a", "b", "c", "d"];

/** Grey shapes where a section's title and cards will be. */
export function ListPlaceholder() {
  return (
    <div role="status" aria-label="Loading" className="container-page pt-4 pb-12 lg:pt-6">
      <Skeleton className="h-36 rounded-3xl lg:h-52" />
      <Skeleton className="mt-6 h-11 max-w-md rounded-full lg:mt-8" />
      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:gap-5">
        {four.map((key) => (
          <Skeleton key={key} className="h-48 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

/** Grey shapes where one item's title, text and side card will be. */
export function ItemPlaceholder() {
  return (
    <div role="status" aria-label="Loading" className="container-page grid gap-8 py-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-12 lg:py-8">
      <div>
        <Skeleton className="h-10 w-2/3 rounded-lg" />
        <Skeleton className="mt-4 h-5 max-w-lg" />
        <Skeleton className="mt-2 h-5 max-w-sm" />
        <Skeleton className="mt-10 h-40 rounded-2xl" />
      </div>
      <Skeleton className="h-80 rounded-2xl" />
    </div>
  );
}

/** Grey shapes where a page of text will be. */
export function TextPlaceholder() {
  return (
    <div role="status" aria-label="Loading" className="container-page py-8 lg:py-12">
      <Skeleton className="h-10 max-w-sm rounded-lg" />
      {four.map((key) => (
        <Skeleton key={key} className="mt-8 h-20 max-w-3xl" />
      ))}
    </div>
  );
}

/** Grey lines where a short part of a page will be. */
export function LinesPlaceholder() {
  return (
    <div role="status" aria-label="Loading" className="space-y-3">
      <Skeleton className="h-5 max-w-sm" />
      <Skeleton className="h-5 max-w-lg" />
      <Skeleton className="h-5 max-w-md" />
    </div>
  );
}
