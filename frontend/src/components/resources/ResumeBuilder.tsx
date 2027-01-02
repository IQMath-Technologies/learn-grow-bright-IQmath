import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { LimitDialog } from "@/components/app/LimitDialog";
import { ToggleChips } from "@/components/common/ToggleChips";
import { Field } from "@/components/platform/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useActivity, type ResumeDoc } from "@/lib/activity";
import { loginPath } from "@/lib/auth-path";
import { useCatalog } from "@/lib/catalog-context";
import { usePushPath } from "@/lib/nav";
import { hasPaidPlan } from "@/lib/plans";
import { useSession } from "@/lib/session";
import { handOver, takeOver } from "@/lib/use-kept-draft";
import { cn } from "@/lib/utils";

const resumeShape = z.object({
  id: z.string(),
  template: z.string(),
  name: z.string(),
  email: z.string(),
  phone: z.string(),
  education: z.string(),
  experience: z.string(),
  projects: z.string(),
  skills: z.string(),
});

const longFields = [
  ["education", "Education"],
  ["experience", "Experience"],
  ["projects", "Projects"],
  ["skills", "Skills"],
] as const;

const blank = (template: string): ResumeDoc => ({
  id: "resume-1",
  template,
  name: "",
  email: "",
  phone: "",
  education: "",
  experience: "",
  projects: "",
  skills: "",
});

export function ResumeBuilder({
  initialTemplate = "",
  embedded = false,
}: {
  initialTemplate?: string;
  embedded?: boolean;
}) {
  const { user } = useSession();
  const pushPath = usePushPath();
  const { state, ready, saveResume } = useActivity();
  const { items } = useCatalog();
  const templates = items.filter((item) => item.kind === "resume-template");
  const [doc, setDoc] = useState<ResumeDoc>(state.resumes[0] ?? blank(initialTemplate || "classic-student"));

  useEffect(() => {
    if (!initialTemplate) return;
    setDoc((current) => ({ ...current, template: initialTemplate }));
  }, [initialTemplate]);
  const savedBefore = state.resumes[0];
  useEffect(() => {
    if (!user || !ready) return;
    const typed = takeOver("resume", resumeShape);
    if (!typed) return;
    setDoc(typed);
    toast(
      "What you typed is still here. Save it to keep it.",
      savedBefore ? { action: { label: "Use my saved one", onClick: () => setDoc(savedBefore) } } : {},
    );
  }, [ready, savedBefore, user]);
  const [limitOpen, setLimitOpen] = useState(false);
  const selected = templates.find((item) => item.slug === doc.template);

  const set = (key: keyof ResumeDoc) => (event: { target: { value: string } }) => {
    const { value } = event.target;
    setDoc((current) => ({ ...current, [key]: value }));
  };

  return (
    <div className={embedded ? "pb-8" : "container-page py-8 lg:py-12"}>
      {embedded ? null : <h1 className="text-3xl font-semibold text-navy lg:text-4xl">Resume Builder</h1>}
      <p className={cn("max-w-[36rem] text-pretty text-muted-foreground", embedded ? "" : "mt-3 lg:text-lg")}>
        Fill in your details and watch the page take shape. The free plan includes 1 basic template and 1 resume. Premium templates need
        Pro.
      </p>
      <div className="mt-6 grid gap-8 lg:mt-8 lg:grid-cols-2 lg:gap-12">
        <div>
          <h2 className="text-sm font-medium text-navy">Template</h2>
          <div className="mt-2">
            <ToggleChips
              label="Template"
              options={templates.map((template) => ({ value: template.slug, label: template.title }))}
              value={doc.template}
              onChange={(slug) => {
                const template = templates.find((entry) => entry.slug === slug);
                if (template?.premium && !hasPaidPlan(user?.plan)) {
                  setLimitOpen(true);
                  return;
                }
                setDoc((current) => ({ ...current, template: slug }));
              }}
            />
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <Field label="Full name" className="sm:col-span-2">
              {(control) => <Input {...control} autoComplete="name" value={doc.name} onChange={set("name")} />}
            </Field>
            <Field label="Email">
              {(control) => <Input {...control} type="email" autoComplete="email" value={doc.email} onChange={set("email")} />}
            </Field>
            <Field label="Phone">
              {(control) => <Input {...control} type="tel" autoComplete="tel" value={doc.phone} onChange={set("phone")} />}
            </Field>
            {longFields.map(([key, label]) => (
              <Field key={key} label={label} className="sm:col-span-2">
                {(control) => <Textarea {...control} rows={3} value={doc[key]} onChange={set(key)} />}
              </Field>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button
              type="button"
              size="xl"
              onClick={() => {
                if (!user) {
                  handOver("resume", doc);
                  pushPath(loginPath("/dashboard/catalog/resources/resume"));
                  return;
                }
                if (state.resumes.length >= 1 && !hasPaidPlan(user.plan) && !state.resumes.some((entry) => entry.id === doc.id)) {
                  setLimitOpen(true);
                  return;
                }
                saveResume({
                  ...doc,
                  name: doc.name || user.name,
                  email: doc.email || user.email,
                });
                toast.success("Resume saved");
              }}
            >
              Save resume
            </Button>
            <Button type="button" size="xl" variant="outline" onClick={() => window.print()}>
              Download PDF
            </Button>
          </div>
        </div>
        <section aria-label="Preview" className="lg:sticky lg:top-20 lg:self-start">
          <p className="text-sm font-medium text-navy print:hidden">Preview{selected ? `: ${selected.title}` : ""}</p>
          <article className="mt-2 min-h-120 rounded-md border border-border bg-card p-6 lg:p-8 print:border-0">
            <p className="text-2xl font-semibold text-navy">{doc.name || "Your name"}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {[doc.email, doc.phone].filter(Boolean).join(", ") || "Email and phone"}
            </p>
            {longFields.map(([key, label]) => (
              <div key={key} className="mt-5 border-t border-border pt-3">
                <h3 className="font-semibold text-navy">{label}</h3>
                <p className={cn("mt-1 text-sm whitespace-pre-wrap", doc[key] ? "" : "text-muted-foreground")}>
                  {doc[key] || `Add ${label.toLowerCase()}`}
                </p>
              </div>
            ))}
          </article>
        </section>
      </div>
      <LimitDialog open={limitOpen} onOpenChange={setLimitOpen} />
    </div>
  );
}
