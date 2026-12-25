import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ToolList } from "@/components/tool-list";
import { allTools, companies, experience, findCompany } from "@/content/experience";

type Props = { params: Promise<{ company: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => companies.map(({ id }) => ({ company: id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const company = findCompany((await params).company);
  return company ? { title: `${company.name}, ${company.role}`, description: company.about } : {};
}

export default async function CompanyPage({ params }: Props) {
  const company = findCompany((await params).company);
  if (!company) notFound();
  return (
    <>
      <h1 className="text-3xl font-medium tracking-tight xl:text-4xl">{company.name}</h1>
      <p className="mt-1 font-medium">
        {company.role}
        <br />
        {company.when}
      </p>
      <p className="mt-3 hidden text-[16px] text-pretty sm:block">{company.about}</p>
      <p className="mt-3 hidden text-[16px] motion-reduce:lg:block">{experience.hintCompany}</p>
      <details className="pointer-events-auto mt-3 hidden rounded-2xl bg-ground/80 lg:block">
        <summary className="w-fit cursor-pointer py-2 font-medium underline underline-offset-4 outline-offset-2 focus-visible:outline-3">
          {experience.allToolsTitle}
        </summary>
        <ToolList tools={allTools(company)} />
      </details>
    </>
  );
}
