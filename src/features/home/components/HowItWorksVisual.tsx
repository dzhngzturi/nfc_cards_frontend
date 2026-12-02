import {
  ArrowRight,
  CreditCard,
  QrCode,
  Star,
  UtensilsCrossed,
} from "lucide-react";

export type VisualContent = {
  label?: string;
  heading?: string;
  subtitle?: string;
  menu_label?: string;
  review_label?: string;
  card_label?: string;
  card_title?: string;
  card_subtitle?: string;
};

export default function HowItWorksVisual({
  content,
}: {
  content?: VisualContent;
}) {
  const services = [
    { label: content?.menu_label ?? "", Icon: UtensilsCrossed },
    { label: content?.review_label ?? "", Icon: Star },
    { label: content?.card_label ?? "", Icon: CreditCard },
  ];
  return (
    <div className="relative mx-auto flex min-h-[430px] w-full max-w-[600px] items-center justify-center rounded-[30px] bg-[#e9e9e7] px-6 py-12 sm:min-h-[570px]">
      <div className="pointer-events-none absolute left-[10%] top-[12%] h-48 w-48 rounded-full bg-white/90 blur-3xl" />
      <div className="relative z-10 w-[205px] rounded-[34px] border-[7px] border-[#191a1d] bg-white shadow-[0_30px_55px_rgba(0,0,0,.28)] sm:w-[270px]">
        <div className="relative h-[405px] overflow-hidden rounded-[26px] bg-[#f9f9f9] sm:h-[505px]">
          <div className="absolute left-1/2 top-2 h-5 w-[75px] -translate-x-1/2 rounded-full bg-[#191a1d]" />
          <div className="bg-[#101214] px-5 pb-7 pt-12 text-white">
            <div className="text-[10px] font-bold uppercase tracking-[.2em] text-[#40d68a]">
              {content?.label}
            </div>
            <div className="mt-3 whitespace-pre-line text-xl font-black leading-tight sm:text-2xl">
              {content?.heading}
            </div>
            <div className="mt-3 text-[10px] text-white/65">
              {content?.subtitle}
            </div>
          </div>
          <div className="grid gap-3 px-4 py-5">
            {services
              .filter((service) => service.label)
              .map(({ label, Icon }) => (
                <div
                  key={label}
                  className="flex items-center gap-3 rounded-xl bg-white px-3 py-4 shadow-sm"
                >
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-[#e9f9ef] text-[#00a653]">
                    <Icon size={19} />
                  </div>
                  <span className="text-xs font-bold text-neutral-800">
                    {label}
                  </span>
                  <ArrowRight size={14} className="ml-auto text-neutral-400" />
                </div>
              ))}
          </div>
        </div>
      </div>
      <div className="absolute bottom-[13%] right-[1%] z-20 flex aspect-[1.58] w-[48%] max-w-[260px] rotate-[-12deg] flex-col justify-between rounded-2xl border border-white/15 bg-gradient-to-br from-[#33373b] via-[#141517] to-black p-5 text-white shadow-[0_25px_40px_rgba(0,0,0,.3)] sm:right-[4%]">
        <span className="text-sm font-black sm:text-lg">
          {content?.card_title}
        </span>
        <div className="flex items-end justify-between">
          <span className="text-[9px] uppercase tracking-widest text-white/60">
            {content?.card_subtitle}
          </span>
          <QrCode size={30} />
        </div>
      </div>
      <div className="absolute left-[5%] top-[24%] z-20 grid h-14 w-14 place-items-center rounded-2xl bg-[#00b85c] text-white shadow-lg sm:left-[8%] sm:h-20 sm:w-20">
        <QrCode size={35} />
      </div>
    </div>
  );
}
