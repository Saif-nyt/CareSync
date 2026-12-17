"use client";

import { Send } from "lucide-react";
import { useState } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { ApiError } from "@/lib/api";
import { submitContact } from "@/lib/endpoints";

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
 * Submits to `POST /api/contact`, which stores a real support ticket and
 * returns its reference.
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
    try {
      const ticket = await submitContact({
        name: values.name.trim(),
        email: values.email.trim(),
        subject: values.subject.trim(),
        message: values.message.trim(),
      });

      setValues(initialState);
      toast({
        tone: "success",
        title: "Message sent",
        description: `Support ticket ${ticket.ticket} was created. We reply within one working day.`,
      });
    } catch (error) {
      toast({
        tone: "error",
        title: "Could not send your message",
        description:
          error instanceof ApiError
            ? error.message
            : "The CareSync API could not be reached. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <Field label="Full name" htmlFor="contact-name" required error={errors.name}>
        <Input
          id="contact-name"
          name="name"
          autoComplete="name"
          value={values.name}
          onChange={(event) => update("name", event.target.value)}
          aria-invalid={Boolean(errors.name)}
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
          placeholder="you@example.com"
        />
      </Field>

      <Field label="Subject" htmlFor="contact-subject" required error={errors.subject}>
        <Input
          id="contact-subject"
          name="subject"
          value={values.subject}
          onChange={(event) => update("subject", event.target.value)}
          aria-invalid={Boolean(errors.subject)}
          placeholder="Booking question, verification, account access…"
        />
      </Field>

      <Field
        label="Message"
        htmlFor="contact-message"
        required
        error={errors.message}
        hint="At least 20 characters."
      >
        <Textarea
          id="contact-message"
          name="message"
          value={values.message}
          onChange={(event) => update("message", event.target.value)}
          aria-invalid={Boolean(errors.message)}
          placeholder="Tell us what you need help with."
        />
      </Field>

      <Button type="submit" size="lg" disabled={isSubmitting} className="w-full sm:w-auto">
        {isSubmitting ? (
          <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
        ) : (
          <Send className="size-4" aria-hidden="true" />
        )}
        {isSubmitting ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}
