import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { cakes } from "@/lib/products";
import { CakeDetail } from "@/components/cake-detail";
import { CakeGallery } from "@/components/cake-gallery";
export function generateStaticParams() {
  return cakes.map((cake) => ({ slug: cake.id }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cake = cakes.find((item) => item.id === slug);
  return cake
    ? {
        title: cake.name,
        description: cake.description,
        openGraph: {
          title: `${cake.name} | The Cake Studio`,
          description: cake.description,
          images: [cake.image],
        },
      }
    : { title: "Cake not found" };
}
export default async function CakePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cake = cakes.find((item) => item.id === slug);
  if (!cake) notFound();
  return (
    <main className="detail-page">
      <div className="detail-breadcrumb">
        <Link href="/menu">
          <ArrowLeft size={15} /> Back to the menu
        </Link>
        <span>THE COLLECTION / {cake.name.toUpperCase()}</span>
      </div>
      <div className="detail-layout">
        <CakeGallery
          name={cake.name}
          images={cake.gallery?.length ? cake.gallery : [cake.image]}
        />
        <CakeDetail cake={cake} />
      </div>
      <section className="detail-bottom">
        <span>GOOD THINGS ARE MADE TO BE SHARED.</span>
        <Link href="/menu">
          Explore all flavours <ArrowUpRight size={16} />
        </Link>
      </section>
    </main>
  );
}
