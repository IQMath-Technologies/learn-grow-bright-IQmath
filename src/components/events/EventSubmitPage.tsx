import { useEffect, useState } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/app/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { CatalogItem } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog-context";
import { eventGuideFor } from "@/lib/event-guide";
import {
  deadlinePassed,
  nowMs,
  registrationFor,
  saveRegistration,
  saveSubmission,
  submissionFor,
  teamForUser,
} from "@/lib/event-registration";
import { useSession } from "@/lib/session";
import { useEventClient } from "@/lib/use-event-client";

export function EventSubmitPage({ item }: { item: CatalogItem | undefined }) {
  const { user } = useSession();
  const { content } = useCatalog();
  const { ready, now, clockReady } = useEventClient();
  const [revision, setRevision] = useState(0);
  const team = ready && user && item ? teamForUser(item.id, user.email) : null;
  const existing = item && team && revision >= 0 ? submissionFor(item.id, team.id) : null;
  const [title, setTitle] = useState(existing?.title ?? "");
  const [problemId, setProblemId] = useState(existing?.problemId ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [approach, setApproach] = useState(existing?.approach ?? "");
  const [technologies, setTechnologies] = useState(existing?.technologies ?? "");
  const [github, setGithub] = useState(existing?.github ?? "");
  const [demo, setDemo] = useState(existing?.demo ?? "");
  const [presentation, setPresentation] = useState(existing?.presentation ?? "");
  const [video, setVideo] = useState(existing?.video ?? "");
  const [screenshots, setScreenshots] = useState(existing?.screenshots ?? "");

  useEffect(() => {
    if (!ready || !item || !user) return;
    const currentTeam = teamForUser(item.id, user.email);
    if (!currentTeam) return;
    const row = submissionFor(item.id, currentTeam.id);
    if (!row) return;
    setTitle(row.title);
    setProblemId(row.problemId);
    setDescription(row.description);
    setApproach(row.approach);
    setTechnologies(row.technologies);
    setGithub(row.github);
    setDemo(row.demo);
    setPresentation(row.presentation);
    setVideo(row.video);
    setScreenshots(row.screenshots);
  }, [item, ready, user]);

  if (!ready) {
    return <p className="container-page py-8 text-sm text-muted-foreground">Loading submission portal…</p>;
  }
  if (!item || item.kind !== "hackathon") {
    return (
      <div className="container-page py-16">
        <EmptyState title="Submission portal unavailable" note="Open a registered hackathon." />
      </div>
    );
  }
  if (!user) {
    return (
      <div className="container-page py-16">
        <EmptyState title="Sign in to submit" note="Submissions stay with your team." />
      </div>
    );
  }

  const registration = registrationFor(item.id, user.email);
  const guide = eventGuideFor(item.slug, item, content.eventGuides);
  const locked = clockReady && deadlinePassed(guide.submissionDeadline, now);
  const accepted = team?.members.filter((member) => member.status === "leader" || member.status === "accepted").length ?? 0;

  if (!registration || !team) {
    return (
      <div className="container-page py-16">
        <EmptyState title="Create a team first" note="The submission portal opens after team setup." />
      </div>
    );
  }

  const persist = (status: "draft" | "submitted") => {
    if (deadlinePassed(guide.submissionDeadline, nowMs())) {
      toast.error("The submission deadline has passed.");
      return;
    }
    if (status === "submitted" && accepted < guide.minTeam) {
      toast.error("The team is below the minimum size.");
      return;
    }
    if (status === "submitted" && (!title.trim() || !github.trim() || !problemId)) {
      toast.error("Add a project title, problem statement and GitHub URL before final submit.");
      return;
    }
    const current = submissionFor(item.id, team.id);
    saveSubmission({
      id: current?.id ?? crypto.randomUUID(),
      listingId: item.id,
      teamId: team.id,
      registrationId: registration.id,
      title,
      problemId,
      description,
      approach,
      technologies,
      github,
      demo,
      presentation,
      video,
      screenshots,
      status,
      updatedAt: new Date().toISOString(),
    });
    if (status === "submitted") saveRegistration({ ...registration, status: "Submitted" });
    setRevision((value) => value + 1);
    toast.success(status === "submitted" ? "Final submission saved." : "Draft saved.");
  };

  return (
    <div className="container-page max-w-2xl py-6">
      <h1 className="font-display text-2xl font-bold text-navy">Submission portal</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {item.title} · Team {team.name} · Deadline {guide.submissionDeadline}
        {locked ? " · Locked" : ""}
      </p>
      {existing?.status === "submitted" ? (
        <p className="mt-2 text-sm text-navy">Submission status: Submitted</p>
      ) : (
        <p className="mt-2 text-sm text-navy">Submission status: {existing ? "Draft" : "Submission Pending"}</p>
      )}
      <form
        className="mt-4 space-y-3 rounded-2xl border border-border bg-card p-4"
        onSubmit={(event) => {
          event.preventDefault();
          persist("submitted");
        }}
      >
        <label className="block text-sm">
          Project title
          <Input className="mt-1" value={title} onChange={(event) => setTitle(event.target.value)} disabled={locked} />
        </label>
        <label className="block text-sm">
          Problem statement
          <select
            className="mt-1 h-11 w-full rounded-md border border-input px-2"
            value={problemId}
            onChange={(event) => setProblemId(event.target.value)}
            disabled={locked}
          >
            <option value="">Select a problem</option>
            {guide.problems.map((problem) => (
              <option key={problem.id} value={problem.id}>
                {problem.title}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          Project description
          <Textarea className="mt-1" value={description} onChange={(event) => setDescription(event.target.value)} disabled={locked} />
        </label>
        <label className="block text-sm">
          Solution approach
          <Textarea className="mt-1" value={approach} onChange={(event) => setApproach(event.target.value)} disabled={locked} />
        </label>
        <label className="block text-sm">
          Technologies used
          <Input className="mt-1" value={technologies} onChange={(event) => setTechnologies(event.target.value)} disabled={locked} />
        </label>
        <label className="block text-sm">
          GitHub repository URL
          <Input className="mt-1" value={github} onChange={(event) => setGithub(event.target.value)} disabled={locked} />
        </label>
        <label className="block text-sm">
          Live demo URL
          <Input className="mt-1" value={demo} onChange={(event) => setDemo(event.target.value)} disabled={locked} />
        </label>
        <label className="block text-sm">
          Presentation URL
          <Input className="mt-1" value={presentation} onChange={(event) => setPresentation(event.target.value)} disabled={locked} />
        </label>
        <label className="block text-sm">
          Project video URL
          <Input className="mt-1" value={video} onChange={(event) => setVideo(event.target.value)} disabled={locked} />
        </label>
        <label className="block text-sm">
          Screenshot URLs
          <Textarea className="mt-1" value={screenshots} onChange={(event) => setScreenshots(event.target.value)} disabled={locked} />
        </label>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" className="rounded-full" disabled={locked} onClick={() => persist("draft")}>
            Save draft
          </Button>
          <Button type="submit" className="rounded-full" disabled={locked}>
            Submit final project
          </Button>
        </div>
      </form>
    </div>
  );
}
