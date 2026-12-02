import HeroBanner from "@/components/home/HeroBanner";
import UspStrip from "@/components/home/UspStrip";
import ProductRow from "@/components/home/ProductRow";
import CategoryCards from "@/components/home/CategoryCards";
import Newsletter from "@/components/shared/Newsletter";
import { categoryPhotos, homeRows } from "@/server/catalog";

// rendered on each request so the build never needs the database (Vercel builds without one),
// and admin changes show straight away
export const dynamic = "force-dynamic";

export default async function Home() {
  const [photos, rows] = await Promise.all([categoryPhotos(), homeRows()]);
  return (
    <>
      <HeroBanner
        image="/images/site/hero.jpg"
        eyebrow="Premium cotton pajamas"
        title={"Matchella,"}
        accent="for the softest version of you."
        subtitle="Made from high-quality, breathable cotton that feels soft from the very first night and only gets better with every wash. Pajama sets for women and kids, now available across Kenya."
        cta={{ label: "Shop pajamas", href: "/products" }}
        secondaryCta={{ label: "Shop kids", href: "/products/collections/kids" }}
      />

      <ProductRow eyebrow="Fresh cotton sets, just landed" title="New" accent="in." products={rows.newIn} />

      <CategoryCards
        eyebrow="Find your fit"
        title="Shop by"
        accent="category."
        cards={[
          { label: "Women", href: "/products/collections/women", image: photos.women },
          { label: "Kids", href: "/products/collections/kids", image: photos.kids },
          { label: "Shop all", href: "/products", image: photos.all },
        ]}
      />

      <ProductRow eyebrow="The ones everyone sleeps in" title="Best" accent="sellers." products={rows.bestSellers} />

      <UspStrip />

      <Newsletter />
    </>
  );
}
