import { notFound } from "next/navigation";
import { categories } from "@/lib/catalog";
import { Catalog } from "@/components/Catalog";
export function generateStaticParams() {
  return categories.map((c) => ({ slug: c.toLowerCase() }));
}
export default async function Category({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const c = categories.find((v) => v.toLowerCase() === slug);
  if (!c) notFound();
  return (
    <div className="wrap">
      <h1>{c} documents</h1>
      <Catalog initial={c} />
    </div>
  );
}
