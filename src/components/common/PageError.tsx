import { useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";

/** Shown in place of a page that failed. The menus around it stay, so there is always a way on. */
export function PageError({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  const offline = typeof navigator !== "undefined" && !navigator.onLine;

  return (
    <div role="alert" className="flex min-h-[70dvh] items-center justify-center px-5">
      <div className="max-w-md text-center">
        <h1 className="text-3xl font-semibold text-balance text-navy lg:text-4xl">{offline ? "You're offline" : "This page didn't load"}</h1>
        <p className="mt-3 text-pretty text-muted-foreground">
          {offline
            ? "Check your internet connection, then try again."
            : "Something went wrong on our side, or the connection dropped. Trying again often helps."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button
            type="button"
            size="xl"
            onClick={() => {
              void router.invalidate();
              reset();
            }}
          >
            Try again
          </Button>
          <Button asChild size="xl" variant="outline">
            <a href="/">Go home</a>
          </Button>
        </div>
      </div>
    </div>
  );
}
