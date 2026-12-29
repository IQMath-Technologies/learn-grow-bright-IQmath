import { useState, type ReactNode } from "react";

import { Field } from "@/components/platform/Field";
import { Problem } from "@/components/platform/Notice";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/components/platform/use-action";
import type { ActionResult } from "@/lib/platform/types";

/** Asks before doing something, and for a reason when others will read one. */
export function ConfirmButton({
  label,
  title,
  description,
  confirmLabel,
  reasonLabel,
  variant = "outline",
  size,
  destructive = true,
  disabled = false,
  action,
  onDone,
}: {
  label: ReactNode;
  title: string;
  description: string;
  confirmLabel: string;
  reasonLabel?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  destructive?: boolean;
  disabled?: boolean;
  action: (reason: string) => Promise<ActionResult<unknown>>;
  onDone: () => void | Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const { run, pending, problem, fields } = useAction();

  const confirm = async () => {
    const result = await run(action(reason));
    if (!result.ok) return;
    setOpen(false);
    setReason("");
    await onDone();
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button type="button" variant={variant} size={size} disabled={disabled}>
          {label}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {reasonLabel ? (
          <Field label={reasonLabel} error={fields["reason"]}>
            {(control) => <Textarea {...control} value={reason} maxLength={1000} onChange={(event) => setReason(event.target.value)} />}
          </Field>
        ) : null}
        <Problem message={problem} />
        <AlertDialogFooter>
          <AlertDialogCancel>Go back</AlertDialogCancel>
          <Button type="button" variant={destructive ? "destructive" : "default"} disabled={pending} onClick={() => void confirm()}>
            {pending ? "Working…" : confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
