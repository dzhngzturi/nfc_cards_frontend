import type React from "react";
import { usePublicSiteSections } from "../hooks/usePublicSiteSections";
import {
  hasPublicSection,
  type PublicSiteSection,
} from "../features/publicSite/sections";
import PublicSiteStatus from "../components/PublicSiteStatus";
import { useProducts } from "../hooks/useProducts";

import PageLoader from "../components/PageLoader";

import HeroSection from "../features/home/components/HeroSection";
import NfcDemoSection from "../features/home/components/NfcDemoSection";
import HighlightsStrip from "../features/home/components/HighlightsStrip";
import ClientsSection from "../features/home/components/ClientsSection";
import SolutionsSection from "../features/home/components/SolutionsSection";
import FeaturedProductsSection from "../features/home/components/FeaturedProductsSection";
import HomeCatalogSection from "../features/home/components/HomeCatalogSection";
import HowItWorksSection from "../features/home/components/HowItWorksSection";
import BenefitsSection from "../features/home/components/BenefitsSection";
import ContactSection from "../features/home/components/ContactSection";
import FaqSection from "../components/FaqSection";
import FinalCtaSection from "../features/home/components/FinalCtaSection";

type SectionProps = {
  content?: PublicSiteSection["content"];
};

const components: Record<string, React.ComponentType<SectionProps>> = {
  nfc_demo: NfcDemoSection,
  clients: ClientsSection,
  solutions: SolutionsSection,
  featured_products: FeaturedProductsSection,
  steps: HowItWorksSection,
  benefits: BenefitsSection,
  contact: ContactSection,
  faq: FaqSection,
  final_cta: FinalCtaSection,
};

export default function HomePage() {
  const { state, retry } = usePublicSiteSections("home");

  const {
    products,
    loading: productsLoading,
    error: productsError,
  } = useProducts();

  function renderSection(section: PublicSiteSection) {
    const key = section.key;

    if (key === "hero") return null;

    const Component = Object.hasOwn(components, key)
      ? components[key]
      : undefined;

    if (!Component && key !== "highlights" && key !== "home_catalog") {
      return null;
    }

    return (
      <section
        key={key}
        data-cms-section={key}
        className={
          key === "faq" || key === "final_cta"
            ? "max-w-7xl mx-auto px-5 md:px-10"
            : undefined
        }
      >
        {key === "highlights" ? (
          <HighlightsStrip
            items={
              Array.isArray(section.content?.items)
                ? section.content.items.filter(
                    (item): item is string => typeof item === "string",
                  )
                : undefined
            }
          />
        ) : key === "home_catalog" ? (
          <HomeCatalogSection
            content={section.content || {}}
            products={products}
            error={productsError}
          />
        ) : Component ? (
          <Component content={section.content || {}} />
        ) : null}
      </section>
    );
  }

  if (state.status === "error") {
    return (
      <div className="bg-white text-[#111]">
        <section data-cms-section="hero">
          <HeroSection />
        </section>

        <PublicSiteStatus retry={retry} />
      </div>
    );
  }

  if (
    state.status === "loading" ||
    (hasPublicSection(state.sections, "home_catalog") && productsLoading)
  )
    return <PageLoader />;

  return (
    <div
      className="bg-white text-[#111] overflow-hidden"
      style={{
        fontFamily: '"Red Hat Text", sans-serif',
      }}
    >
      <section data-cms-section="hero">
        <HeroSection />
      </section>

      {state.sections.map(renderSection)}
    </div>
  );
}
