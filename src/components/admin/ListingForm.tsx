import { useState } from "react";

import { AdminField } from "@/components/admin/AdminField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { kindLabels, type CatalogItem, type Faq, type ListingKind, type ListingStatus } from "@/lib/catalog";
import { isAccess, isListingKind, isMode, isStatus, kindAreas, listingKinds } from "@/lib/catalog-store";
import { isEventKind } from "@/lib/event-kinds";
import { accessLabels, type Access } from "@/lib/site-data";

const selectClass = "h-11 w-full rounded-xl border border-input px-2 text-base lg:h-9 lg:text-sm";

function lines(value: string) {
  return value
    .split("\n")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function faqsFromText(value: string): Faq[] {
  return lines(value).flatMap((entry) => {
    const [q, ...rest] = entry.split("|");
    const question = q?.trim() ?? "";
    const answer = rest.join("|").trim();
    return question && answer ? [{ q: question, a: answer }] : [];
  });
}

export function ListingForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial: CatalogItem;
  submitLabel: string;
  onSubmit: (item: CatalogItem) => void;
}) {
  const [title, setTitle] = useState(initial.title);
  const [slug, setSlug] = useState(initial.slug);
  const [kind, setKind] = useState<ListingKind>(initial.kind);
  const [organiser, setOrganiser] = useState(initial.organiser);
  const [summary, setSummary] = useState(initial.summary);
  const [description, setDescription] = useState(initial.description);
  const [access, setAccess] = useState<Access>(initial.access);
  const [price, setPrice] = useState(String(initial.priceInr));
  const [category, setCategory] = useState(initial.category);
  const [level, setLevel] = useState(initial.level);
  const [language, setLanguage] = useState(initial.language);
  const [duration, setDuration] = useState(initial.duration);
  const [rating, setRating] = useState(String(initial.rating));
  const [mode, setMode] = useState<CatalogItem["mode"]>(initial.mode);
  const [status, setStatus] = useState<ListingStatus>(initial.status);
  const [tags, setTags] = useState(initial.tags.join(", "));
  const [featured, setFeatured] = useState(initial.featured);
  const [premium, setPremium] = useState(Boolean(initial.premium));
  const [whatYouGet, setWhatYouGet] = useState(initial.whatYouGet.join("\n"));
  const [eligibility, setEligibility] = useState(initial.eligibility);
  const [faqs, setFaqs] = useState(initial.faqs.map((faq) => `${faq.q} | ${faq.a}`).join("\n"));
  const [startsOn, setStartsOn] = useState(initial.startsOn ?? "");
  const [endsOn, setEndsOn] = useState(initial.endsOn ?? "");
  const [seatsLeft, setSeatsLeft] = useState(initial.seatsLeft === undefined ? "" : String(initial.seatsLeft));
  const [prize, setPrize] = useState(initial.prize ?? "");
  const [teamSize, setTeamSize] = useState(initial.teamSize ?? "");
  const [imageUrl, setImageUrl] = useState(initial.imageUrl ?? "");
  const [authorTitle, setAuthorTitle] = useState(initial.authorTitle ?? "");
  const [authorBio, setAuthorBio] = useState(initial.authorBio ?? "");
  const [authorImage, setAuthorImage] = useState(initial.authorImage ?? "");

  return (
    <form
      className="space-y-3 rounded-2xl border border-border bg-card p-5 lg:p-6"
      onSubmit={(event) => {
        event.preventDefault();
        const seats = Number(seatsLeft);
        onSubmit({
          id: initial.id,
          banner: initial.banner,
          title: title.trim(),
          slug: slug.trim(),
          kind,
          area: kindAreas[kind],
          organiser: organiser.trim(),
          summary: summary.trim(),
          description: description.trim() || summary.trim(),
          access,
          priceInr: Number(price) || 0,
          category: category.trim() || "General",
          level: level.trim() || "All levels",
          language: language.trim() || "English",
          duration: duration.trim() || "Self paced",
          rating: Number(rating) || 0,
          mode,
          status,
          tags: tags
            .split(",")
            .map((entry) => entry.trim())
            .filter(Boolean),
          featured,
          premium,
          whatYouGet: lines(whatYouGet),
          eligibility: eligibility.trim(),
          faqs: faqsFromText(faqs),
          ...(startsOn ? { startsOn } : {}),
          ...(endsOn ? { endsOn } : {}),
          ...(seatsLeft && Number.isFinite(seats) ? { seatsLeft: seats } : {}),
          ...(prize.trim() ? { prize: prize.trim() } : {}),
          ...(teamSize.trim() ? { teamSize: teamSize.trim() } : {}),
          ...(imageUrl.trim() ? { imageUrl: imageUrl.trim() } : {}),
          ...(authorTitle.trim() ? { authorTitle: authorTitle.trim() } : {}),
          ...(authorBio.trim() ? { authorBio: authorBio.trim() } : {}),
          ...(authorImage.trim() ? { authorImage: authorImage.trim() } : {}),
        });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <AdminField label={kind === "live-course" ? "Course name" : isEventKind(kind) ? "Event name" : "Title"}>
          <Input value={title} onChange={(event) => setTitle(event.target.value)} required />
        </AdminField>
        <AdminField label="Slug">
          <Input value={slug} onChange={(event) => setSlug(event.target.value)} />
        </AdminField>
        <AdminField label="Kind">
          <select
            className={selectClass}
            value={kind}
            onChange={(event) => {
              if (isListingKind(event.target.value)) setKind(event.target.value);
            }}
          >
            {listingKinds.map((entry) => (
              <option key={entry} value={entry}>
                {kindLabels[entry]}
              </option>
            ))}
          </select>
        </AdminField>
        <AdminField label={kind === "course" ? "Mentor" : kind === "live-course" ? "Author" : "Organiser"}>
          <Input value={organiser} onChange={(event) => setOrganiser(event.target.value)} />
        </AdminField>
        <AdminField label="Image URL" className="sm:col-span-2">
          <Input value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} placeholder="/topics/live-quant-clinic.jpg" />
        </AdminField>
        <AdminField label="Category">
          <Input value={category} onChange={(event) => setCategory(event.target.value)} />
        </AdminField>
        <AdminField label={kind === "live-course" ? "Pricing INR" : "Price INR"}>
          <Input value={price} onChange={(event) => setPrice(event.target.value)} />
        </AdminField>
        <AdminField label="Access">
          <select
            className={selectClass}
            value={access}
            onChange={(event) => {
              if (isAccess(event.target.value)) setAccess(event.target.value);
            }}
          >
            {Object.entries(accessLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </AdminField>
        <AdminField label="Status">
          <select
            className={selectClass}
            value={status}
            onChange={(event) => {
              if (isStatus(event.target.value)) setStatus(event.target.value);
            }}
          >
            <option value="open">open</option>
            <option value="upcoming">upcoming</option>
            <option value="live">live</option>
            <option value="ended">ended</option>
            <option value="recorded">recorded</option>
          </select>
        </AdminField>
        <AdminField label="Mode">
          <select
            className={selectClass}
            value={mode}
            onChange={(event) => {
              if (isMode(event.target.value)) setMode(event.target.value);
            }}
          >
            <option value="online">online</option>
            <option value="offline">offline</option>
            <option value="hybrid">hybrid</option>
          </select>
        </AdminField>
        <AdminField label="Level">
          <Input value={level} onChange={(event) => setLevel(event.target.value)} />
        </AdminField>
        <AdminField label="Language">
          <Input value={language} onChange={(event) => setLanguage(event.target.value)} />
        </AdminField>
        <AdminField label="Duration">
          <Input value={duration} onChange={(event) => setDuration(event.target.value)} />
        </AdminField>
        <AdminField label="Rating">
          <Input value={rating} onChange={(event) => setRating(event.target.value)} />
        </AdminField>
        <AdminField label={isEventKind(kind) ? "Event starts on" : "Starts on"}>
          <Input value={startsOn} onChange={(event) => setStartsOn(event.target.value)} />
        </AdminField>
        <AdminField label={isEventKind(kind) ? "Event ends on" : "Ends on"}>
          <Input value={endsOn} onChange={(event) => setEndsOn(event.target.value)} />
        </AdminField>
        <AdminField label={isEventKind(kind) ? "Seats available" : "Seats left"}>
          <Input value={seatsLeft} onChange={(event) => setSeatsLeft(event.target.value)} />
        </AdminField>
        <AdminField label="Prize">
          <Input value={prize} onChange={(event) => setPrize(event.target.value)} />
        </AdminField>
        <AdminField label="Team size">
          <Input value={teamSize} onChange={(event) => setTeamSize(event.target.value)} />
        </AdminField>
        <AdminField label={kind === "course" ? "Tech covered" : kind === "live-course" ? "Topics" : "Tags"} className="sm:col-span-2">
          <Input value={tags} onChange={(event) => setTags(event.target.value)} placeholder="Comma separated" />
        </AdminField>
      </div>
      {kind === "live-course" ? (
        <>
          <AdminField label="Author title">
            <Input value={authorTitle} onChange={(event) => setAuthorTitle(event.target.value)} />
          </AdminField>
          <AdminField label="Author image URL">
            <Input value={authorImage} onChange={(event) => setAuthorImage(event.target.value)} />
          </AdminField>
          <AdminField label="Author details">
            <Textarea value={authorBio} onChange={(event) => setAuthorBio(event.target.value)} />
          </AdminField>
        </>
      ) : null}
      <AdminField label="Summary">
        <Textarea value={summary} onChange={(event) => setSummary(event.target.value)} required />
      </AdminField>
      <AdminField
        label={
          kind === "course"
            ? "About the course"
            : kind === "live-course"
              ? "About the live session"
              : isEventKind(kind)
                ? "Event description"
                : "Description"
        }
      >
        <Textarea value={description} onChange={(event) => setDescription(event.target.value)} />
      </AdminField>
      <AdminField label="Eligibility">
        <Textarea value={eligibility} onChange={(event) => setEligibility(event.target.value)} />
      </AdminField>
      <AdminField label={kind === "course" ? "Course details" : kind === "live-course" ? "Session details" : "What you get"}>
        <Textarea value={whatYouGet} onChange={(event) => setWhatYouGet(event.target.value)} placeholder="One per line" />
      </AdminField>
      <AdminField label="FAQs">
        <Textarea
          value={faqs}
          onChange={(event) => setFaqs(event.target.value)}
          placeholder="One per line: question | answer"
        />
      </AdminField>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={featured} onChange={(event) => setFeatured(event.target.checked)} />
        Featured
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={premium} onChange={(event) => setPremium(event.target.checked)} />
        Premium
      </label>
      <Button type="submit" className="rounded-full">
        {submitLabel}
      </Button>
    </form>
  );
}
