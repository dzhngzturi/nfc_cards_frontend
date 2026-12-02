import menuImage from "../../../assets/digital-menu.webp";
import reviewImage from "../../../assets/digital-review.webp";
import cardImage from "../../../assets/digital-business-card.webp";

export type Solution = {
  title: string;
  eyebrow: string;
  description: string;
  image: string;
  href: string;
};

export const homeSolutions: Solution[] = [
  { title: "Дигитално меню", eyebrow: "За ресторанти и заведения", description: "Красиво меню с категории, снимки и цени — винаги актуално.", image: menuImage, href: "/products/qr-menu" },
  { title: "Дигитални ревюта", eyebrow: "За повече клиентски отзиви", description: "Улесни клиентите да достигнат до страницата ти за Google отзиви.", image: reviewImage, href: "/products/qr-review" },
  { title: "Дигитална визитка", eyebrow: "NFC и QR технология", description: "Представи контактите и бизнеса си с едно докосване или сканиране.", image: cardImage, href: "/products/qr-digitalcard" },
];
