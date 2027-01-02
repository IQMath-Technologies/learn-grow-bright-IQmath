import { useState } from "react";
import { toast } from "sonner";

import { LinesPlaceholder } from "@/components/common/Placeholders";
import { AdminField } from "@/components/admin/AdminField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCatalog } from "@/lib/catalog-context";
import type { CatalogItem } from "@/lib/catalog";
import {
  liveConsultantFor,
  liveGuideFor,
  type LiveConsultant,
  type LiveSessionGuide,
} from "@/lib/live-session";

function newId(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`;
}

export function LiveSessionEditor({ item }: { item: CatalogItem }) {
  const { content, contentOverrides, ready, saveContent } = useCatalog();
  const [guide, setGuide] = useState<LiveSessionGuide | null>(null);
  const [consultant, setConsultant] = useState<LiveConsultant | null>(null);

  if (!ready) {
    return <LinesPlaceholder />;
  }

  const currentGuide = guide ?? liveGuideFor(item.slug, item, content.liveGuides);
  const currentConsultant = consultant ?? liveConsultantFor(content.liveConsultant);

  const updateGuide = (next: (value: LiveSessionGuide) => LiveSessionGuide) => {
    setGuide((prev) => next(prev ?? currentGuide));
  };

  const updateConsultant = (next: (value: LiveConsultant) => LiveConsultant) => {
    setConsultant((prev) => next(prev ?? currentConsultant));
  };

  const save = () => {
    saveContent({
      ...contentOverrides,
      liveGuides: { ...contentOverrides.liveGuides, [item.slug]: currentGuide },
      liveConsultant: currentConsultant,
    });
    setGuide(currentGuide);
    setConsultant(currentConsultant);
    toast.success("Live session structure and consultant saved.");
  };

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-card p-5 lg:p-6">
      <div>
        <h2 className="text-xl font-semibold text-navy">Live session structure</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Author name, image, duration and pricing come from the listing fields above. Save this section to update the
          agenda, structure, notes and demo consultant on the public page and learner workspace.
        </p>
      </div>

      <section className="space-y-3">
        <h3 className="text-lg font-semibold text-navy">Demo consultant</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <AdminField label="Consultant name">
            <Input
              value={currentConsultant.name}
              onChange={(event) => updateConsultant((value) => ({ ...value, name: event.target.value }))}
            />
          </AdminField>
          <AdminField label="Consultant title">
            <Input
              value={currentConsultant.title}
              onChange={(event) => updateConsultant((value) => ({ ...value, title: event.target.value }))}
            />
          </AdminField>
          <AdminField label="Consultant email">
            <Input
              value={currentConsultant.email}
              onChange={(event) => updateConsultant((value) => ({ ...value, email: event.target.value }))}
            />
          </AdminField>
          <AdminField label="Consultant phone">
            <Input
              value={currentConsultant.phone}
              onChange={(event) => updateConsultant((value) => ({ ...value, phone: event.target.value }))}
            />
          </AdminField>
        </div>
        <AdminField label="Consultant image URL">
          <Input
            value={currentConsultant.image}
            onChange={(event) => updateConsultant((value) => ({ ...value, image: event.target.value }))}
          />
        </AdminField>
        <AdminField label="Consultant details">
          <Textarea
            value={currentConsultant.bio}
            onChange={(event) => updateConsultant((value) => ({ ...value, bio: event.target.value }))}
          />
        </AdminField>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-semibold text-navy">Agenda</h3>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              updateGuide((value) => ({
                ...value,
                agenda: [...value.agenda, { id: newId("agenda"), title: "", when: "", detail: "" }],
              }))
            }
          >
            Add agenda item
          </Button>
        </div>
        {currentGuide.agenda.map((entry, index) => (
          <div key={entry.id} className="space-y-2 rounded-xl border border-border p-4">
            <AdminField label="Agenda title">
              <Input
                value={entry.title}
                onChange={(event) =>
                  updateGuide((value) => ({
                    ...value,
                    agenda: value.agenda.map((row, rowIndex) =>
                      rowIndex === index ? { ...row, title: event.target.value } : row,
                    ),
                  }))
                }
              />
            </AdminField>
            <AdminField label="When">
              <Input
                value={entry.when}
                onChange={(event) =>
                  updateGuide((value) => ({
                    ...value,
                    agenda: value.agenda.map((row, rowIndex) =>
                      rowIndex === index ? { ...row, when: event.target.value } : row,
                    ),
                  }))
                }
              />
            </AdminField>
            <AdminField label="Agenda details">
              <Textarea
                value={entry.detail}
                onChange={(event) =>
                  updateGuide((value) => ({
                    ...value,
                    agenda: value.agenda.map((row, rowIndex) =>
                      rowIndex === index ? { ...row, detail: event.target.value } : row,
                    ),
                  }))
                }
              />
            </AdminField>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                updateGuide((value) => ({
                  ...value,
                  agenda: value.agenda.filter((_, rowIndex) => rowIndex !== index),
                }))
              }
            >
              Remove agenda item
            </Button>
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-semibold text-navy">Structure</h3>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              updateGuide((value) => ({
                ...value,
                modules: [
                  ...value.modules,
                  { id: newId("module"), title: "", summary: "", topics: [{ id: newId("topic"), title: "", detail: "" }] },
                ],
              }))
            }
          >
            Add module
          </Button>
        </div>
        {currentGuide.modules.map((module, moduleIndex) => (
          <div key={module.id} className="space-y-2 rounded-xl border border-border p-4">
            <AdminField label="Module title">
              <Input
                value={module.title}
                onChange={(event) =>
                  updateGuide((value) => ({
                    ...value,
                    modules: value.modules.map((row, rowIndex) =>
                      rowIndex === moduleIndex ? { ...row, title: event.target.value } : row,
                    ),
                  }))
                }
              />
            </AdminField>
            <AdminField label="Module summary">
              <Textarea
                value={module.summary}
                onChange={(event) =>
                  updateGuide((value) => ({
                    ...value,
                    modules: value.modules.map((row, rowIndex) =>
                      rowIndex === moduleIndex ? { ...row, summary: event.target.value } : row,
                    ),
                  }))
                }
              />
            </AdminField>
            {module.topics.map((topic, topicIndex) => (
              <div key={topic.id} className="space-y-2 rounded-lg border border-border p-4">
                <AdminField label="Topic title">
                  <Input
                    value={topic.title}
                    onChange={(event) =>
                      updateGuide((value) => ({
                        ...value,
                        modules: value.modules.map((row, rowIndex) =>
                          rowIndex === moduleIndex
                            ? {
                                ...row,
                                topics: row.topics.map((entry, entryIndex) =>
                                  entryIndex === topicIndex ? { ...entry, title: event.target.value } : entry,
                                ),
                              }
                            : row,
                        ),
                      }))
                    }
                  />
                </AdminField>
                <AdminField label="Topic details">
                  <Textarea
                    value={topic.detail}
                    onChange={(event) =>
                      updateGuide((value) => ({
                        ...value,
                        modules: value.modules.map((row, rowIndex) =>
                          rowIndex === moduleIndex
                            ? {
                                ...row,
                                topics: row.topics.map((entry, entryIndex) =>
                                  entryIndex === topicIndex ? { ...entry, detail: event.target.value } : entry,
                                ),
                              }
                            : row,
                        ),
                      }))
                    }
                  />
                </AdminField>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    updateGuide((value) => ({
                      ...value,
                      modules: value.modules.map((row, rowIndex) =>
                        rowIndex === moduleIndex
                          ? { ...row, topics: row.topics.filter((_, entryIndex) => entryIndex !== topicIndex) }
                          : row,
                      ),
                    }))
                  }
                >
                  Remove topic
                </Button>
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  updateGuide((value) => ({
                    ...value,
                    modules: value.modules.map((row, rowIndex) =>
                      rowIndex === moduleIndex
                        ? { ...row, topics: [...row.topics, { id: newId("topic"), title: "", detail: "" }] }
                        : row,
                    ),
                  }))
                }
              >
                Add topic
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  updateGuide((value) => ({
                    ...value,
                    modules: value.modules.filter((_, rowIndex) => rowIndex !== moduleIndex),
                  }))
                }
              >
                Remove module
              </Button>
            </div>
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-semibold text-navy">Reference notes</h3>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              updateGuide((value) => ({
                ...value,
                notes: [...value.notes, { id: newId("note"), title: "", body: "", link: "" }],
              }))
            }
          >
            Add note
          </Button>
        </div>
        {currentGuide.notes.map((note, index) => (
          <div key={note.id} className="space-y-2 rounded-xl border border-border p-4">
            <AdminField label="Note title">
              <Input
                value={note.title}
                onChange={(event) =>
                  updateGuide((value) => ({
                    ...value,
                    notes: value.notes.map((row, rowIndex) =>
                      rowIndex === index ? { ...row, title: event.target.value } : row,
                    ),
                  }))
                }
              />
            </AdminField>
            <AdminField label="Note body">
              <Textarea
                value={note.body}
                onChange={(event) =>
                  updateGuide((value) => ({
                    ...value,
                    notes: value.notes.map((row, rowIndex) =>
                      rowIndex === index ? { ...row, body: event.target.value } : row,
                    ),
                  }))
                }
              />
            </AdminField>
            <AdminField label="Note link">
              <Input
                value={note.link}
                onChange={(event) =>
                  updateGuide((value) => ({
                    ...value,
                    notes: value.notes.map((row, rowIndex) =>
                      rowIndex === index ? { ...row, link: event.target.value } : row,
                    ),
                  }))
                }
              />
            </AdminField>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                updateGuide((value) => ({
                  ...value,
                  notes: value.notes.filter((_, rowIndex) => rowIndex !== index),
                }))
              }
            >
              Remove note
            </Button>
          </div>
        ))}
      </section>

      <Button type="button" className="rounded-full" onClick={save}>
        Save live session structure
      </Button>
    </div>
  );
}
