import { useRouter } from "@tanstack/react-router";
import { Button, Course, SectionBar, TextLink } from "@/components/site/ui";

export function DefaultCatchBoundary({ error }) {
  const router = useRouter();
  return (
    <section data-tone="paper" data-header-theme="light" className="bg-white pb-[var(--section-y)] pt-[calc(var(--header-h)+2.5rem)] text-navy lg:pt-[calc(var(--header-h)+4rem)]">
      <div className="wrap">
        <SectionBar label="Something went wrong" immediate />
        <Course as="h1" immediate delay={200} className="mt-10 font-display text-h1 font-light lg:mt-14">
          This page did not load.
        </Course>
        <p className="enter mt-6 max-w-[34rem] text-body-l text-slate" style={{ "--enter-delay": "650ms" }}>
          Try again. If it keeps happening, go back to the home page and let us know.
        </p>
        {import.meta.env.DEV && error?.message && <pre className="mt-6 max-w-full overflow-x-auto border border-navy/12 p-4 text-body-s text-slate">{error.message}</pre>}
        <div className="enter mt-9 flex flex-wrap items-center gap-x-7 gap-y-3" style={{ "--enter-delay": "800ms" }}>
          <Button onClick={() => router.invalidate()} arrow={false}>
            Try again
          </Button>
          <TextLink to="/">Back to the home page</TextLink>
        </div>
      </div>
    </section>
  );
}
