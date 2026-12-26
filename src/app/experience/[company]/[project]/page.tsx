import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActionLink } from "@/components/action";
import { ToolList } from "@/components/tool-list";
import { booking } from "@/content/contact";
import { companies, experience, findCompany, findProject } from "@/content/experience";

type Props = { params: Promise<{ company: string; project: string }> };

export const dynamicParams = false;
export const generateStaticParams = () =>
  companies.flatMap(({ id, projects }) => projects.map((project) => ({ company: id, project: project.id })));

async function find({ params }: Props) {
  const { company: companyId, project: projectId } = await params;
  const company = findCompany(companyId);
  return { company, project: findProject(company, projectId) };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { company, project } = await find(props);
  return company && project ? { title: `${project.title}, ${company.name}`, description: project.about } : {};
}

export default async function ProjectPage(props: Props) {
  const { company, project } = await find(props);
  if (!company || !project) notFound();
  const next = company.projects[(company.projects.indexOf(project) + 1) % company.projects.length];
  return (
    <article className="flex flex-col items-start gap-4 lg:min-h-full lg:justify-center">
      <p className="font-medium">
        {company.name}, {company.when}
      </p>
      <h1 className="text-3xl leading-tight font-medium tracking-tight text-balance xl:text-4xl">{project.title}</h1>
      <h2 className="mt-2 text-lg font-semibold">{experience.aboutTitle}</h2>
      <p>{project.about}</p>
      <h2 className="mt-2 text-lg font-semibold">{project.isTeamWork ? experience.didTitleTeam : experience.didTitle}</h2>
      <ul className="flex list-disc flex-col gap-2 pl-5">
        {project.did.map((text) => (
          <li key={text}>{text}</li>
        ))}
      </ul>
      <h2 className="mt-2 text-lg font-semibold">
        {company.id === "face2face" ? experience.toolsTitlePeople : project.isTeamWork ? experience.toolsTitleTeam : experience.toolsTitle}
      </h2>
      <ToolList tools={project.tools} />
      <p className="text-[15px]">
        {experience.showsTitle} {project.shows}
      </p>
      <div className="mt-2 flex flex-wrap gap-3">
        <ActionLink href={booking.href} look="strong">
          {booking.label}
        </ActionLink>
        <ActionLink href={`/experience/${company.id}/${next.id}`}>
          {experience.next}: {next.title}
        </ActionLink>
      </div>
    </article>
  );
}
