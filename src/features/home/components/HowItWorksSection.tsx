import HowItWorksVisual, { type VisualContent } from "./HowItWorksVisual";
import HowItWorksSteps, { type StepsContent } from "./HowItWorksSteps";

type HowItWorksContent = StepsContent & {
  eyebrow?: string;
  heading?: string;
  description?: string;
  visual?: VisualContent;
};

export default function HowItWorksSection({
  content,
}: {
  content?: HowItWorksContent;
}) {
  return (
    <section
      id="how-it-works"
      className="overflow-hidden bg-[#f6f6f5] py-12 md:py-28"
    >
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        <div className="mb-14 text-center md:mb-20">
          <p className="text-xs font-bold uppercase tracking-[.24em] text-[#00a653]">
            {content?.eyebrow}
          </p>
          <h2
            className="mt-4 text-4xl font-black tracking-tight text-[#151515] md:text-6xl"
            style={{ fontFamily: '"Red Hat Display",sans-serif' }}
          >
            {content?.heading}
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-neutral-500">
            {content?.description}
          </p>
        </div>
        <div className="grid items-center gap-14 lg:grid-cols-[1.08fr_.92fr] lg:gap-20">
          <HowItWorksVisual content={content?.visual} />
          <HowItWorksSteps content={content} />
        </div>
      </div>
    </section>
  );
}
