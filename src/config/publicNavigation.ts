export const publicNavigation = [
  { label: 'Начало', href: '/' },
  { label: 'Как работи', href: '/#how-it-works' },
  { label: 'Често задавани въпроси', href: '/#faq' },
  { label: 'Контакт', href: '/#contact' },
] as const;

export const publicProducts = [
  { label: 'Дигитално меню', description: 'QR меню за ресторанти', href: '/products/qr-menu' },
  { label: 'Дигитални ревюта', description: 'Повече клиентски отзиви', href: '/products/qr-review' },
  { label: 'Дигитална визитка', description: 'Контакти с QR и NFC', href: '/products/qr-digitalcard' },
] as const;
