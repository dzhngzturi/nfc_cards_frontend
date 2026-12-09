import React from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
  QrCode,
  Smartphone,
} from "lucide-react";
import ReviewProductPersonalization from "./ReviewProductPersonalization";

type ReviewProduct = {
  slug: string;
  name: string;
  category: string;
  image: string;
  description: string;
  destination: string;
  points: string[];
};
const products: ReviewProduct[] = [
  {
    slug: "google-tripadvisor",
    name: "Google & TripAdvisor",
    category: "Клиентски отзиви",
    image: "/reviews/reviews-google-tripadvisor.webp",
    description:
      "Елегантна акрилна QR стойка, която улеснява клиентите да намерят страницата за отзиви на твоя бизнес.",
    destination: "Линк към Google / TripAdvisor",
    points: [
      "Подходяща за рецепция, каса и маса",
      "Персонализиране за твоя бизнес",
      "Достъп чрез QR код",
    ],
  },
  {
    slug: "instagram",
    name: "Instagram",
    category: "Социални мрежи",
    image: "/reviews/reviews-instagram.webp",
    description:
      "Покажи Instagram профила си там, където клиентите вече са — в твоя обект.",
    destination: "Линк към Instagram профил",
    points: [
      "Лесен достъп до профила",
      "Подходяща за салони, заведения и магазини",
      "Достъп чрез QR код",
    ],
  },
  {
    slug: "facebook",
    name: "Facebook",
    category: "Социални мрежи",
    image: "/reviews/reviews-facebook.webp",
    description:
      "Насочи посетителите към Facebook страницата си с удобно сканиране на QR кода.",
    destination: "Линк към Facebook страница",
    points: [
      "Лесен достъп до страницата",
      "Поставяне на видно място",
      "Достъп чрез QR код",
    ],
  },
];
const ReviewProductDetailsPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  return <ReviewProductDetails key={slug} slug={slug} />;
};

function ReviewProductDetails({ slug }: { slug?: string }) {
  const item = products.find((p) => p.slug === slug);
  const [zoom, setZoom] = React.useState(false);
  if (!item)
    return (
      <main className="mx-auto max-w-5xl px-5 py-24">
        <h1 className="text-3xl font-black">Продуктът не е намерен</h1>
        <Link className="mt-6 inline-block underline" to="/products/qr-review">
          Назад към продуктите
        </Link>
      </main>
    );
  const index = products.indexOf(item);
  const related = products.filter((p) => p.slug !== item.slug);
  return (
    <main
      className="min-h-screen bg-[#f8faf6] text-[#171c16]"
      style={{ fontFamily: '"Red Hat Text",sans-serif' }}
    >
      <div className="mx-auto max-w-[1250px] px-5 pb-20 pt-10 sm:px-8 lg:pt-16">
        <Link
          to="/products/qr-review#review-showcase"
          className="inline-flex items-center gap-2 text-sm font-bold text-[#4d6950] hover:text-black"
        >
          <ArrowLeft size={17} /> Назад към продуктите
        </Link>
        <div className="mt-8 grid items-start gap-10 lg:grid-cols-[1.08fr_.92fr] lg:gap-16">
          <div className="lg:sticky lg:top-24">
            <button
              type="button"
              onClick={() => setZoom(true)}
              className="group relative block w-full overflow-hidden rounded-[30px] border border-[#e4e9e0] bg-[#ededeb] shadow-[0_22px_65px_rgba(0,0,0,.07)]"
            >
              <img
                src={item.image}
                alt={`Акрилна стойка ${item.name}`}
                className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-[1.035]"
              />
              <span className="absolute bottom-5 right-5 flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold shadow">
                <Maximize2 size={15} /> Увеличи
              </span>
            </button>
            <p className="mt-3 text-xs text-neutral-500">
              Примерна продуктова визуализация. QR кодът върху снимката не е
              предназначен за сканиране.
            </p>
          </div>
          <div>
            <span className="inline-flex rounded-full bg-[#e4f3df] px-4 py-2 text-xs font-extrabold uppercase tracking-widest text-[#3c7742]">
              {item.category}
            </span>
            <h1 className="mt-5 text-[clamp(2.3rem,4.5vw,4.5rem)] font-black leading-[1.06] tracking-[-.055em]">
              {item.name}
            </h1>
            <p className="mt-6 text-base leading-8 text-[#586159]">
              {item.description}
            </p>
            <div className="mt-7 border-y border-[#e0e6dc] py-5">
              <span className="text-xs font-bold uppercase tracking-widest text-[#718071]">
                Цена
              </span>
              <p className="mt-2 text-xl font-black">Очаквайте скоро</p>
              <p className="mt-1 text-xs text-neutral-500">
                Цената ще бъде добавена при свързване с каталога.
              </p>
            </div>
            <div className="mt-7 space-y-3">
              {item.points.map((p) => (
                <div
                  key={p}
                  className="flex items-start gap-3 text-sm font-semibold"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#d8f1d2]">
                    <Check size={14} />
                  </span>
                  {p}
                </div>
              ))}
            </div>
            <ReviewProductPersonalization
              platform={
                item.slug as "google-tripadvisor" | "instagram" | "facebook"
              }
              productName={item.name}
              productImage={item.image}
            />
            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="flex items-center gap-3 rounded-2xl bg-white p-4 text-sm font-bold">
                <QrCode className="text-[#57975b]" /> QR достъп
              </div>
              <div className="flex items-center gap-3 rounded-2xl bg-white p-4 text-sm font-bold">
                <Smartphone className="text-[#57975b]" /> Без приложение
              </div>
            </div>
          </div>
        </div>
        <section className="mt-24">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-black uppercase tracking-widest text-[#57975b]">
                Още решения
              </p>
              <h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
                Разгледай и останалите
              </h2>
            </div>
            <div className="hidden items-center gap-3 sm:flex">
              <Link
                aria-label="Предишен продукт"
                className="rounded-full border p-3"
                to={`/products/qr-review/${products[(index + 2) % 3].slug}`}
              >
                <ChevronLeft />
              </Link>
              <Link
                aria-label="Следващ продукт"
                className="rounded-full border p-3"
                to={`/products/qr-review/${products[(index + 1) % 3].slug}`}
              >
                <ChevronRight />
              </Link>
            </div>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {related.map((p) => (
              <Link
                key={p.slug}
                to={`/products/qr-review/${p.slug}`}
                className="group overflow-hidden rounded-[24px] border bg-white"
              >
                <img
                  src={p.image}
                  alt={p.name}
                  loading="lazy"
                  className="aspect-[16/9] w-full object-cover transition group-hover:scale-[1.025]"
                />
                <div className="flex items-center justify-between p-6">
                  <span className="text-xl font-black">{p.name}</span>
                  <ArrowRight size={19} />
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
      {zoom && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Увеличена продуктова снимка"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-5"
          onClick={() => setZoom(false)}
        >
          <button
            type="button"
            aria-label="Затвори"
            className="absolute right-5 top-5 rounded-full bg-white p-3"
            onClick={() => setZoom(false)}
          >
            <X />
          </button>
          <img
            onClick={(e) => e.stopPropagation()}
            src={item.image}
            alt={item.name}
            className="max-h-[85vh] max-w-full rounded-xl object-contain"
          />
        </div>
      )}
    </main>
  );
}
export default ReviewProductDetailsPage;
