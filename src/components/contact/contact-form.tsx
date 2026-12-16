"use client";

import { Send } from "lucide-react";
import { useState } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { contactDetails } from "@/data/site";

interface FormState {
  name: string;
  email: string;
  subject: string;
  message: string;
}

type FormErrors = Partial<Record<keyof FormState, string>>;

const initialState: FormState = { name: "", email: "", subject: "", message: "" };

function validate(values: FormState): FormErrors {
  const errors: FormErrors = {};

  if (values.name.trim().length < 2) errors.name = "Please enter your full name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email.trim())) {
    errors.email = "Please enter a valid email address, for example name@example.com.";
  }
  if (values.subject.trim().length < 3) errors.subject = "Please add a short subject.";
  if (values.message.trim().length < 20) {
    errors.message = "Please describe your question in at least 20 characters.";
  }

  return errors;
}

/**
 * Support contact form.
 *
 * Validation is real. Submission is deliberately honest: the support-ticket
 * module is not connected yet, so the form explains exactly what to do instead
 * of pretending a ticket was created.
 */
export function ContactForm() {
  const { toast } = useToast();
  const [values, setValues] = useState<FormState>(initialState);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  function update<K extends keyof FormState>(key: K, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => (current[key] ? { ...current, [key]: undefined } : current));
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors = validate(values);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      toast({
        tone: "warning",
        title: "Please check the highlighted fields",
        description: "Some details are missing or not in the expected format.",
      });
      return;
    }

    setIsSubmitting(true);
    await Promise.resolve();
    setIsSubmitting(false);

    toast({
      tone: "info",
      title: "Ticket submission is not connected yet",
      description: `The support inbox opens with the next release. For anything urgent, email ${contactDetails.supportEmail} or call ${contactDetails.appointmentHelpline}.`,
      duration: 9000,
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" htmlFor="contact-name" required error={errors.name}>
          <Input
            id="contact-name"
            name="name"
            autoComplete="name"
            value={values.name}
            onChange={(event) => update("name", event.target.value)}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "contact-name-error" : undefined}
            placeholder="e.g. Rehnuma Karim"
          />
        </Field>

        <Field label="Email" htmlFor="contact-email" required error={errors.email}>
          <Input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={(event) => update("email", event.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "contact-email-error" : undefined}
            placeholder="you@example.com"
          />
        </Field>
      </div>

      <Field label="Subject" htmlFor="contact-subject" required error={errors.subject}>
        <Input
          id="contact-subject"
          name="subject"
          value={values.subject}
          onChange={(event) => update("subject", event.target.value)}
          aria-invalid={Boolean(errors.subject)}
          aria-describedby={errors.subject ? "contact-subject-error" : undefined}
          placeholder="e.g. Question about a verification status"
        />
      </Field>

      <Field
        label="Message"
        htmlFor="contact-message"
        required
        error={errors.message}
        hint="Please do not include medical details or personal health information in this form."
      >
        <Textarea
          id="contact-message"
          name="message"
          rows={5}
          value={values.message}
          onChange={(event) => update("message", event.target.value)}
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? "contact-message-error" : "contact-message-hint"}
          placeholder="Tell us how we can help."
        />
      </Field>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-muted-foreground">
          We reply from {contactDetails.supportEmail} within one working day.
        </p>
        <Button type="submit" size="lg" disabled={isSubmitting}>
          <Send className="size-4" aria-hidden="true" />
          {isSubmitting ? "Sending…" : "Send message"}
        </Button>
      </div>
    </form>
  );
}
