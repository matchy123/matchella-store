import HeroBanner from "@/components/home/HeroBanner";
import UspStrip from "@/components/home/UspStrip";
import ProductRow from "@/components/home/ProductRow";
import CategoryCards from "@/components/home/CategoryCards";
import Newsletter from "@/components/shared/Newsletter";

export default function Home() {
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

      <ProductRow eyebrow="Fresh cotton sets, just landed" title="New" accent="in." start={0} count={4} />

      <CategoryCards
        eyebrow="Find your fit"
        title="Shop by"
        accent="category."
        cards={[
          { label: "Long Sets", href: "/products/collections/women/pajama-sets", image: "/images/products/sage-cotton-button-up-set-1.svg" },
          { label: "Short Sets", href: "/products/collections/women/shorts-sets", image: "/images/products/gingham-shorts-set-1.svg" },
          { label: "Kids", href: "/products/collections/kids", image: "/images/products/kids-dino-print-set-1.svg" },
        ]}
      />

      <ProductRow eyebrow="The ones everyone sleeps in" title="Best" accent="sellers." start={4} count={4} />

      <UspStrip />

      <Newsletter />
    </>
  );
}
