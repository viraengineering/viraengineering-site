import { createFileRoute } from "@tanstack/react-router";
import { ProjectCards } from "@/components/site/projects";
import { SheetHero } from "@/components/site/SheetHero";
import { Section } from "@/components/site/ui";
import { projectsPage } from "@/content/company";
import { pageHead } from "@/lib/seo";

// The projects page: the projects as cards.
export const Route = createFileRoute("/projects")({
  head: () => pageHead({ title: projectsPage.title, description: projectsPage.description, path: "/projects" }),
  staticData: { closing: projectsPage.closing, cover: "paper" },
  component: ProjectsPage,
});

function ProjectsPage() {
  return (
    <>
      <SheetHero label={projectsPage.label} lines={projectsPage.lines} lede={projectsPage.lede} />
      <Section aria-label={projectsPage.title} className="!pt-0">
        <ProjectCards />
      </Section>
    </>
  );
}
