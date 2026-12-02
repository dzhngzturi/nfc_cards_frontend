import React, { useEffect, useState } from "react";
import { getPublicSections, type SiteSection } from "../api/siteContent";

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
  home_catalog: HomeCatalogSection,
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
        console.error("CMS loading error:", error);

        if (alive) {
          setState({ status: "error" });
        }
      });

    return () => {
      alive = false;
    };
  }, []);

  function renderSection(section: SiteSection) {
    const key = section.key;

    // Hero remains static and is rendered separately.
    if (key === "hero") return null;

    const Component = components[key];

    if (!Component && key !== "highlights") return null;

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
        ) : Component ? (
          <Component content={section.content || {}} />
        ) : null}
      </section>
    );
  }

  return (
    <div
      className="bg-white text-[#111] overflow-hidden"
      style={{
        fontFamily: '"Red Hat Text", sans-serif',
      }}
    >
      {/* Static Hero — unchanged */}
      <section data-cms-section="hero">
        <HeroSection />
      </section>

      {state.status === "loading" && (
        <div
          className="mx-auto max-w-7xl px-5 py-20"
          role="status"
          aria-live="polite"
        >
          <div className="animate-pulse space-y-6">
            <div className="h-8 w-72 max-w-full rounded bg-gray-100" />
            <div className="h-4 w-96 max-w-full rounded bg-gray-100" />
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div key={item} className="h-64 rounded-2xl bg-gray-100" />
              ))}
            </div>
          </div>
          <span className="sr-only">Зареждане на съдържанието</span>
        </div>
      )}

      {state.status === "error" && (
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
      )}

      {state.status === "success" && state.sections.map(renderSection)}
    </div>
  );
}
