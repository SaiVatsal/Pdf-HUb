import Link from "next/link";
import { notFound } from "next/navigation";
import { tools, findTool } from "@/lib/catalog";
import { Workspace } from "@/components/Workspace";
export function generateStaticParams() {
  return tools.map((t) => ({ slug: t.slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params,
    t = findTool(slug);
  return {
    title: t?.title,
    description: t?.description,
    openGraph: { title: t?.title, description: t?.description },
  };
}
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params,
    t = findTool(slug);
  if (!t) notFound();
  return (
    <div className="wrap">
      <div className="crumb">
        <Link href="/tools">All tools</Link> /{" "}
        <Link href={"/category/" + t.category.toLowerCase()}>{t.category}</Link>
      </div>
      <div className="sectionrow">
        <div className="pagehead">
          <h1>{t.title}</h1>
          <p>{t.description}</p>
        </div>
      </div>
      <Workspace key={slug} tool={t} />
    </div>
  );
}
