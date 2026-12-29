import { useRouter } from "@tanstack/react-router";
import { useRef } from "react";
import { toast } from "sonner";

import { Problem } from "@/components/platform/Notice";
import { Panel } from "@/components/platform/PageShell";
import { useAction } from "@/components/platform/use-action";
import { Button } from "@/components/ui/button";
import { setBannerFn } from "@/lib/platform/platform.functions";

export function BannerPanel({ competitionId, bannerUrl }: { competitionId: string; bannerUrl: string | null }) {
  const router = useRouter();
  const picker = useRef<HTMLInputElement>(null);
  const { run, pending, problem } = useAction();

  const save = async (file: File | null) => {
    const form = new FormData();
    form.set("fields", JSON.stringify({ competitionId }));
    if (file) form.set("file", file);
    const result = await run(setBannerFn({ data: form }));
    if (picker.current) picker.current.value = "";
    if (!result.ok) return;
    toast.success(file ? "Banner saved." : "Banner removed.");
    await router.invalidate();
  };

  return (
    <Panel title="Banner">
      {bannerUrl ? <img src={bannerUrl} alt="Current banner" className="mb-4 aspect-[3/1] w-full rounded-xl object-cover" /> : null}
      <p className="mb-3 text-sm text-muted-foreground">
        A wide PNG or JPG, up to 3 MB. 1500 by 750 pixels works well. Lists crop it to 2:1 and the page to 3:1. It saves right away.
      </p>
      <input
        ref={picker}
        type="file"
        accept=".png,.jpg,.jpeg"
        className="sr-only"
        tabIndex={-1}
        aria-label="Banner image"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void save(file);
        }}
      />
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" disabled={pending} onClick={() => picker.current?.click()}>
          {pending ? "Saving…" : bannerUrl ? "Replace" : "Choose an image"}
        </Button>
        {bannerUrl ? (
          <Button type="button" variant="ghost" disabled={pending} onClick={() => void save(null)}>
            Remove
          </Button>
        ) : null}
      </div>
      <Problem message={problem} className="mt-3" />
    </Panel>
  );
}
