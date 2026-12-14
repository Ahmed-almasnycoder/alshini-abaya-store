import { BrandStory } from "@/components/home/brand-story";
import { Departments } from "@/components/home/departments";
import { Faq } from "@/components/home/faq";
import { FeaturedProducts } from "@/components/home/featured-products";
import { Hero } from "@/components/home/hero";
import { NewArrivals } from "@/components/home/new-arrivals";
import { NewsletterCta } from "@/components/home/newsletter-cta";
import { PromoDuo } from "@/components/home/promo-duo";
import { Testimonials } from "@/components/home/testimonials";
import { TrustStrip } from "@/components/home/trust-strip";

export default function HomePage() {
  return (
    <>
      <Hero />
      <TrustStrip />
      <Departments />
      <FeaturedProducts />
      <PromoDuo />
      <NewArrivals />
      <BrandStory />
      <Testimonials />
      <Faq />
      <NewsletterCta />
    </>
  );
}
