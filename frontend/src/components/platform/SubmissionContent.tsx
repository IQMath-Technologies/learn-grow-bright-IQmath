import { Moment } from "@/components/platform/Moment";
import { PlainText } from "@/components/platform/PlainText";
import type { SubmissionView } from "@/lib/platform/types";

function fileSize(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function SubmissionContent({ submission }: { submission: SubmissionView }) {
  return (
    <div className="space-y-3 text-sm">
      <p className="text-muted-foreground">
        Received <Moment at={submission.receivedAt} />, sent by {submission.submittedBy}
        {submission.version > 1 ? ` (version ${submission.version})` : ""}
      </p>
      {submission.body ? <PlainText text={submission.body} /> : null}
      {submission.links.length > 0 ? (
        <ul className="space-y-1">
          {submission.links.map((link) => (
            <li key={link}>
              <a href={link} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-navy underline underline-offset-4">
                {link}
              </a>
            </li>
          ))}
        </ul>
      ) : null}
      {submission.file ? (
        <a href={submission.file.url} className="inline-flex min-h-11 items-center break-all text-navy underline underline-offset-4">
          {submission.file.name} ({fileSize(submission.file.sizeBytes)})
        </a>
      ) : null}
    </div>
  );
}
