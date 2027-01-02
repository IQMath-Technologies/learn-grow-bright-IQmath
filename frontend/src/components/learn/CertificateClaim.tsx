import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/platform/Field";
import { nextCertificateId, readExtras, writeExtras } from "@/lib/lms-extras";
import { courseMeta } from "@/lib/lms-store";
import { useSession } from "@/lib/session";

export function CertificateClaim({
  courseId,
  title,
  eligible,
}: {
  courseId: string;
  title: string;
  eligible: boolean;
}) {
  const { user } = useSession();
  const [fileName, setFileName] = useState("");
  const [link, setLink] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [certId, setCertId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    const extras = readExtras();
    setSubmitted(extras.assessments.some((entry) => entry.userId === user.id && entry.courseId === courseId));
    setCertId(extras.certificates.find((entry) => entry.userId === user.id && entry.courseId === courseId)?.certId ?? null);
  }, [courseId, user]);

  if (!eligible) {
    return (
      <Button type="button" size="xl" variant="brand" disabled title="Complete the course first">
        Download certificate
      </Button>
    );
  }

  if (!user) return null;

  return (
    <div className="space-y-2">
      {!submitted ? (
        <form
          className="max-w-[34rem] space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!fileName.trim() && !link.trim()) {
              toast.error("Add an assessment file or project link.");
              return;
            }
            const extras = readExtras();
            writeExtras({
              ...extras,
              assessments: [
                {
                  id: crypto.randomUUID(),
                  userId: user.id,
                  courseId,
                  fileName: fileName.trim(),
                  link: link.trim(),
                  at: new Date().toISOString(),
                },
                ...extras.assessments.filter((entry) => !(entry.userId === user.id && entry.courseId === courseId)),
              ],
            });
            setSubmitted(true);
            toast.success("Assessment submitted.");
          }}
        >
          <Field label="Assessment file">
            {(control) => (
              <Input {...control} type="file" onChange={(event) => setFileName(event.target.files?.[0]?.name ?? "")} />
            )}
          </Field>
          <Field label="Project link">
            {(control) => <Input {...control} value={link} onChange={(event) => setLink(event.target.value)} />}
          </Field>
          <Button type="submit" size="xl" variant="outline">
            Submit assessment
          </Button>
        </form>
      ) : (
        <Button
          type="button"
          size="xl"
          variant="brand"
          onClick={() => {
            const extras = readExtras();
            const existing = extras.certificates.find((entry) => entry.userId === user.id && entry.courseId === courseId);
            if (existing) {
              setCertId(existing.certId);
              toast.success(`Certificate ${existing.certId}`);
              return;
            }
            const meta = courseMeta(courseId);
            const issued = nextCertificateId(courseId, meta.certPrefix, meta.certCode);
            const latest = readExtras();
            writeExtras({
              ...latest,
              certificates: [
                {
                  id: crypto.randomUUID(),
                  userId: user.id,
                  courseId,
                  courseTitle: title,
                  certId: issued,
                  at: new Date().toISOString(),
                },
                ...latest.certificates,
              ],
            });
            setCertId(issued);
            toast.success(`Certificate ${issued} issued.`);
          }}
        >
          {certId ? `Certificate ${certId}` : "Claim certificate"}
        </Button>
      )}
    </div>
  );
}
