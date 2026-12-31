import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/app/EmptyState";
import { LimitDialog } from "@/components/app/LimitDialog";
import { AppLink } from "@/components/common/AppLink";
import { ItemPlaceholder } from "@/components/common/Placeholders";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useActivity } from "@/lib/activity";
import { appCatalogPath } from "@/lib/app-path";
import { useCatalog } from "@/lib/catalog-context";

export function CodingSolver({ slug, title }: { slug: string; title: string }) {
  const { content, ready } = useCatalog();
  const problem = content.coding[slug];
  const { consume } = useActivity();
  const [code, setCode] = useState(problem?.starter ?? "");
  const [output, setOutput] = useState("");
  const [limitOpen, setLimitOpen] = useState(false);
  const [language, setLanguage] = useState("javascript");

  useEffect(() => {
    if (problem) setCode(problem.starter);
  }, [problem]);

  if (!ready) return <ItemPlaceholder />;
  if (!problem) {
    return (
      <div className="container-page py-8 lg:py-12">
        <EmptyState title="Problem not found" note="It may have been taken down, or the address has a typing mistake." />
      </div>
    );
  }

  const run = (submit: boolean) => {
    if (language !== "javascript") {
      toast.error("Connect Judge0 to run Python, Java or C++. JavaScript can run in this demo.");
      return;
    }
    if (submit && !consume("codingProblemsPerMonth", slug)) {
      setLimitOpen(true);
      return;
    }
    const sample = problem.samples[0];
    if (!sample) return;
    void runJavaScript(code, sample.input).then(
      (result) => {
        setOutput(result);
        if (submit) {
          toast.success(result === sample.output ? "Sample accepted" : "Sample did not match");
        }
      },
      (error: unknown) => {
        setOutput(error instanceof Error ? error.message : "Runtime error");
      },
    );
  };

  return (
    <div className="container-page pt-2 pb-12 lg:pt-4">
      <AppLink
        href={appCatalogPath(`/practice/coding/${slug}`)}
        className="-ml-1 inline-flex min-h-11 items-center gap-1.5 px-1 text-sm text-muted-foreground hover:text-navy"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        About this problem
      </AppLink>
      <div className="mt-2 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-12">
        <div>
          <h1 className="text-3xl font-semibold text-balance text-navy">{title}</h1>
          <p className="mt-3 text-pretty text-muted-foreground">{problem.prompt}</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => toast.message(problem.hint)}>
              Show hint
            </Button>
            <Button type="button" variant="outline" onClick={() => setCode(problem.solution)}>
              View solution
            </Button>
          </div>
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <label className="text-sm font-medium text-navy">
              Language
              <select
                className="mt-1.5 block h-11 rounded-md border border-input bg-card px-3 text-base font-normal lg:h-9 lg:text-sm"
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
              >
                <option value="javascript">JavaScript</option>
                <option value="python">Python</option>
                <option value="java">Java</option>
                <option value="cpp">C++</option>
              </select>
            </label>
            <Button type="button" variant="ghost" onClick={() => setCode(problem.starter)}>
              Reset code
            </Button>
          </div>
          <Textarea
            aria-label="Your code"
            spellCheck={false}
            className="mt-3 min-h-72 font-mono text-base lg:min-h-96 lg:text-sm"
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
          <div className="mt-4 flex flex-wrap gap-3">
            <Button type="button" size="xl" onClick={() => run(true)}>
              Submit
            </Button>
            <Button type="button" size="xl" variant="outline" onClick={() => run(false)}>
              Run code
            </Button>
          </div>
          {output ? (
            <section className="mt-6">
              <h2 className="text-sm font-medium text-navy">Result</h2>
              <pre className="mt-2 overflow-x-auto rounded-md bg-secondary p-4 text-sm whitespace-pre-wrap">{output}</pre>
            </section>
          ) : null}
        </div>
      </div>
      <LimitDialog open={limitOpen} onOpenChange={setLimitOpen} />
    </div>
  );
}

function runJavaScript(code: string, input: string) {
  return new Promise<string>((resolve, reject) => {
    const iframe = document.createElement("iframe");
    iframe.setAttribute("sandbox", "allow-scripts");
    iframe.style.display = "none";
    const timeout = window.setTimeout(() => {
      iframe.remove();
      reject(new Error("Timed out"));
    }, 1500);
    const onMessage = (event: MessageEvent<unknown>) => {
      if (event.source !== iframe.contentWindow) return;
      window.clearTimeout(timeout);
      window.removeEventListener("message", onMessage);
      iframe.remove();
      const data = event.data;
      if (typeof data === "object" && data !== null && "error" in data && typeof data.error === "string") {
        reject(new Error(data.error));
        return;
      }
      if (typeof data === "object" && data !== null && "result" in data) {
        resolve(String(data["result"]).trim());
        return;
      }
      reject(new Error("No result"));
    };
    window.addEventListener("message", onMessage);
    iframe.srcdoc = `<script>
      try {
        ${code}
        const result = solve(${JSON.stringify(input)});
        parent.postMessage({ result: String(result) }, "*");
      } catch (error) {
        parent.postMessage({ error: error instanceof Error ? error.message : "Runtime error" }, "*");
      }
    </script>`;
    document.body.appendChild(iframe);
  });
}
