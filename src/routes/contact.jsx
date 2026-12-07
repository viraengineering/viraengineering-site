import { useEffect, useRef, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Arrow, Button, Course, SectionBar, Stroke, TextLink, cx } from "@/components/site/ui";
import { contactPage } from "@/content/company";
import { company } from "@/content/site";
import { pageHead } from "@/lib/seo";

const copy = contactPage.form;

export const Route = createFileRoute("/contact")({
  head: () => pageHead({ title: contactPage.title, description: contactPage.description, path: "/contact" }),
  // No closing banner on this page.
  staticData: { cover: "paper" },
  component: ContactPage,
});

const ERROR = "#B3261E";
const FIELD =
  "mt-2 block w-full border border-navy/40 bg-white px-4 text-body text-navy transition-colors duration-fast ease-entrance placeholder:text-meta hover:border-navy focus:border-navy focus-visible:outline-offset-0 aria-[invalid=true]:border-[#B3261E]";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(record) {
  const errors = {};
  if (!record.name) errors.name = copy.errors.name;
  if (!record.email) errors.email = copy.errors.email;
  else if (!EMAIL.test(record.email)) errors.email = copy.errors.emailFormat;
  if (!record.message) errors.message = copy.errors.message;
  return errors;
}

function Field({ id, label, optional = false, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="text-body-s font-medium text-navy">
        {label}
        {optional && <span className="font-normal text-meta"> (optional)</span>}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-2 text-body-s" style={{ color: ERROR }}>
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * The demo request. The button opens the visitor's email program with the request written out,
 * addressed to Vira: the website itself sends and stores nothing.
 */
function ContactForm() {
  const [status, setStatus] = useState("idle");
  const [errors, setErrors] = useState({});
  const form = useRef(null);
  const done = useRef(null);

  useEffect(() => {
    if (status === "sent") done.current?.focus();
  }, [status]);

  const onSubmit = (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key, max) =>
      String(data.get(key) || "")
        .trim()
        .slice(0, max);
    const product = text("product", 40);
    const record = {
      name: text("name", 120),
      organisation: text("organisation", 160),
      email: text("email", 160),
      message: text("message", 4000),
      // Only a product from the list is stored; an empty choice is left out.
      ...(copy.products.includes(product) ? { product } : null),
    };
    const found = validate(record);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      form.current?.elements.namedItem(first)?.focus();
      return;
    }
    const lines = [
      record.message,
      "",
      record.name,
      record.organisation,
      record.email,
      record.product && `${copy.fields.product}: ${record.product}`,
    ].filter((line) => line !== undefined && line !== false && line !== null);
    const subject = record.product ? `${copy.subject}: ${record.product}` : copy.subject;
    window.location.href = `mailto:${company.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\r\n"))}`;
    setStatus("sent");
  };

  if (status === "sent") {
    return (
      <div ref={done} tabIndex={-1} role="status" className="enter border-t border-navy pt-8 outline-none lg:pt-10">
        <p className="flex items-center gap-2.5 text-body-s font-medium text-navy">
          <Stroke />
          {copy.done.label}
        </p>
        <h2 className="mt-5 font-display text-h3 font-light text-navy">{copy.done.title}</h2>
        <p className="mt-4 max-w-[30rem] text-body-l text-slate">{copy.done.body}</p>
        <TextLink to="/" className="mt-8">
          {copy.done.back}
        </TextLink>
      </div>
    );
  }

  const described = (id) => (errors[id] ? `${id}-error` : undefined);

  return (
    <form ref={form} onSubmit={onSubmit} noValidate aria-labelledby="form-title" className="border-t border-navy pt-8 lg:pt-10">
      <h2 id="form-title" className="font-display text-h4 font-light text-navy">
        {copy.title}
      </h2>
      <div className="mt-8 grid gap-x-5 gap-y-6 sm:grid-cols-2">
        <Field id="name" label={copy.fields.name} error={errors.name}>
          <input id="name" name="name" autoComplete="name" required aria-invalid={Boolean(errors.name)} aria-describedby={described("name")} className={cx(FIELD, "h-[3.25rem]")} />
        </Field>
        <Field id="organisation" label={copy.fields.organisation} optional>
          <input id="organisation" name="organisation" autoComplete="organization" className={cx(FIELD, "h-[3.25rem]")} />
        </Field>
        <Field id="email" label={copy.fields.email} error={errors.email}>
          <input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            aria-invalid={Boolean(errors.email)}
            aria-describedby={described("email")}
            className={cx(FIELD, "h-[3.25rem]")}
          />
        </Field>
        <Field id="product" label={copy.fields.product} optional>
          <div className="relative">
            <select id="product" name="product" defaultValue="" className={cx(FIELD, "h-[3.25rem] appearance-none rounded-none pr-11")}>
              <option value="">{copy.productPrompt}</option>
              {copy.products.map((product) => (
                <option key={product} value={product}>
                  {product}
                </option>
              ))}
            </select>
            <Arrow dir="down" className="pointer-events-none absolute right-4 top-1/2 -mt-2 text-navy/70" />
          </div>
        </Field>
        <div className="sm:col-span-2">
          <Field id="message" label={copy.fields.message} error={errors.message}>
            <textarea id="message" name="message" rows={6} required aria-invalid={Boolean(errors.message)} aria-describedby={described("message")} className={cx(FIELD, "resize-y py-3.5")} />
          </Field>
        </div>
      </div>

      {/* Same two columns as the fields, so the note starts where the second column does. */}
      <div className="mt-8 grid items-center gap-x-5 gap-y-5 sm:grid-cols-2">
        <Button type="submit" className="min-w-[13rem] justify-self-start">
          {copy.send}
        </Button>
        <p className="max-w-[19rem] text-body-s text-meta">
          {copy.privacy}{" "}
          <Link to="/privacy" className="font-medium text-navy underline decoration-navy/30 underline-offset-[0.2em] transition-colors duration-normal ease-entrance hover:decoration-navy">
            {copy.privacyLink}
          </Link>
        </p>
      </div>
    </form>
  );
}

function ContactPage() {
  return (
    <section data-tone="paper" data-header-theme="light" className="bg-white pb-[var(--section-y)] pt-[calc(var(--header-h)+2.5rem)] text-navy lg:pt-[calc(var(--header-h)+4rem)]">
      <div className="wrap">
        <SectionBar label={contactPage.label} immediate />
        {/* Source order is introduction, form, the direct address: on phones the form comes before the small print. */}
        <div className="grid-12 mt-10 gap-y-12 lg:mt-14 lg:grid-rows-[auto_1fr] lg:gap-y-0">
          <div className="col-span-12 lg:col-span-5">
            <Course as="h1" immediate lines={contactPage.lines} delay={200} className="font-display text-display font-light" />
            <p className="enter mt-6 max-w-[30rem] text-body-l text-slate" style={{ "--enter-delay": "650ms" }}>
              {contactPage.lede}
            </p>
          </div>

          <div className="enter col-span-12 lg:col-span-6 lg:col-start-7 lg:row-span-2 lg:row-start-1" style={{ "--enter-delay": "500ms" }}>
            <ContactForm />
          </div>

          <div className="enter col-span-12 lg:col-span-5 lg:col-start-1 lg:row-start-2 lg:pt-16" style={{ "--enter-delay": "800ms" }}>
            <h2 className="text-body-s font-medium text-navy">{contactPage.direct.title}</h2>
            <p className="mt-4 max-w-[30rem] text-body text-slate">
              {contactPage.direct.body}{" "}
              <a href={`mailto:${company.email}`} className="font-medium text-navy underline decoration-navy/30 underline-offset-[0.2em] transition-colors duration-normal ease-entrance hover:decoration-navy">
                {company.email}
              </a>
              .
            </p>

          </div>
        </div>
      </div>
    </section>
  );
}
