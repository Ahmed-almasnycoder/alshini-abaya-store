import { ContactCta } from "@/components/home/contact-cta";
import { Departments } from "@/components/home/departments";
import { Faq } from "@/components/home/faq";
import { FeaturedProducts } from "@/components/home/featured-products";
import { NewArrivals } from "@/components/home/new-arrivals";

export default function HomePage() {
  return (
    <>
      <Departments />
      <NewArrivals />
      <FeaturedProducts />
      <Faq />
      <ContactCta />
    </>
  );
}
