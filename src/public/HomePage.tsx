import React, { useEffect, useState } from "react";
import { getPublicSections, type SiteSection } from "../api/siteContent";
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
  content?: SiteSection["content"];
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

type LoadState =
  | { status: "loading" }
  | { status: "success"; sections: SiteSection[] }
  | { status: "error" };

export default function HomePage() {
  const [state, setState] = useState<LoadState>({
    status: "loading",
  });

  const {
    products,
    loading: productsLoading,
    error: productsError,
  } = useProducts();

  useEffect(() => {
    let alive = true;

    getPublicSections()
      .then((data) => {
        if (!alive) return;

        if (!Array.isArray(data)) {
          setState({ status: "error" });
          return;
        }

        setState({
          status: "success",
          sections: [...data].sort((a, b) => a.position - b.position),
        });
      })
      .catch((error) => {
        if (!alive) return;

        console.error("CMS loading error:", error);
        setState({ status: "error" });
      });

    return () => {
      alive = false;
    };
  }, []);

  function renderSection(section: SiteSection) {
    const key = section.key;

    if (key === "hero") return null;

    const Component = components[key];

    if (!Component && key !== "highlights" && key !== "home_catalog") {
      return null;
    }

    return (
      <section
        key={`${key}-${section.id}`}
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

        <div className="mx-auto max-w-7xl px-5 py-16 text-center">
          <h2 className="text-xl font-bold">
            Съдържанието временно не е достъпно
          </h2>

          <p className="mt-3 text-sm text-gray-500">
            Моля, опитай отново след малко.
          </p>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded-full bg-black px-6 py-3 text-sm font-semibold text-white"
          >
            Опитай отново
          </button>
        </div>
      </div>
    );
  }

  if (
    state.status === "loading" ||
    (state.sections.some((section) => section.key === "home_catalog") &&
      productsLoading)
  )
    return <PageLoader />;

  const heroSection = state.sections.find((section) => section.key === "hero");

  return (
    <div
      className="bg-white text-[#111] overflow-hidden"
      style={{
        fontFamily: '"Red Hat Text", sans-serif',
      }}
    >
      <section data-cms-section="hero">
        <HeroSection content={heroSection?.content ?? {}} />
      </section>

      {state.sections.map(renderSection)}
    </div>
  );
}
