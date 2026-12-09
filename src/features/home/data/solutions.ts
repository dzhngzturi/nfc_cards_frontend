
export type Solution = {
  title: string;
  eyebrow: string;
  description: string;
  image: string;
  href: string;
};

const SOLUTIONS_ASSETS = "/assets/home/solutions";

export const homeSolutions: Solution[] = [
  {
    title: "Дигитално меню",
    eyebrow: "За ресторанти и заведения",
    description: "Красиво меню с категории, снимки и цени — винаги актуално.",
    image: `${SOLUTIONS_ASSETS}/qr-menu.webp`,
    href: "/products/qr-menu",
  },
  {
    title: "Дигитални ревюта",
    eyebrow: "За повече клиентски отзиви",
    description: "Улесни клиентите да достигнат до страницата ти за Google отзиви.",
    image: `${SOLUTIONS_ASSETS}/google-reviews.webp`,
    href: "/products/qr-review",
  },
  {
    title: "Дигитална визитка",
    eyebrow: "NFC и QR технология",
    description: "Представи контактите и бизнеса си с едно докосване или сканиране.",
    image: `${SOLUTIONS_ASSETS}/digital-card.webp`,
    href: "/products/qr-digitalcard",
  },
];
