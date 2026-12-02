import { useState } from "react";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import MediaUploader from "./MediaUploader";

type Content = Record<string, unknown>;
type Props = {
  sectionKey: string;
  content: Content;
  onChange: (next: Content) => void;
};
const labels: Record<string, string> = {
  eyebrow: "Малък надпис",
  heading: "Заглавие",
  heading_line1: "Заглавие – първа част",
  heading_line2: "Заглавие – оцветена част",
  description: "Описание",
  button_text: "Основен бутон – текст",
  button_url: "Основен бутон – адрес",
  secondary_button_text: "Втори бутон – текст",
  secondary_button_url: "Втори бутон – адрес",
  image: "Снимка",
  image_url: "Снимка",
  title: "Заглавие",
  text: "Описание",
  n: "Номер",
  t: "Заглавие",
  d: "Описание",
  panel_label: "Надпис в панела",
  restaurant_name: "Име на ресторанта",
  menu_title: "Заглавие на менюто",
  menu_subtitle: "Подзаглавие на менюто",
  demo_label: "Надпис над демонстрацията",
  hint: "Подсказка",
  footer_note: "Бележка под менюто",
  price: "Цена",
  name: "Име на ястието",
  category: "Категория",
  emoji: "Емоджи",
};
const itemFields: Record<string, string[]> = {
  qr_menu_benefits: ["title", "text"],
  qr_menu_steps: ["n", "t", "d"],
  qr_menu_cta: ["n", "title", "text"],
  qr_menu_demo: [],
};
const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10";
const isImage = (key: string) =>
  key === "image" || key === "image_url" || key.endsWith("_image_url");
const isLong = (key: string) => ["description", "text", "d"].includes(key);

export default function QrMenuSectionEditor({
  sectionKey,
  content,
  onChange,
}: Props) {
  const [expanded, setExpanded] = useState<number | null>(0);
  const update = (key: string, value: string) =>
    onChange({ ...content, [key]: value });
  const items: Record<string, unknown>[] = Array.isArray(content.items)
    ? content.items.filter(
        (v): v is Record<string, unknown> =>
          !!v && typeof v === "object" && !Array.isArray(v),
      )
    : [];
  const updateItems = (next: Record<string, unknown>[]) =>
    onChange({ ...content, items: next });
  const updateItem = (index: number, key: string, value: string) =>
    updateItems(
      items.map((item, i) => (i === index ? { ...item, [key]: value } : item)),
    );
  const field = (key: string, value: string, onValue: (v: string) => void) => {
    if (isImage(key))
      return (
        <MediaUploader
          label={labels[key] || key}
          value={value}
          onChange={onValue}
        />
      );
    return (
      <label className="block space-y-1.5">
        <span className="text-xs font-semibold text-slate-700">
          {labels[key] || key}
        </span>
        {isLong(key) ? (
          <textarea
            rows={3}
            className={inputClass}
            value={value}
            onChange={(e) => onValue(e.target.value)}
          />
        ) : (
          <input
            className={inputClass}
            value={value}
            onChange={(e) => onValue(e.target.value)}
          />
        )}
      </label>
    );
  };
  const keys = itemFields[sectionKey];
  const badges = Array.isArray(content.badges)
    ? content.badges.map(String)
    : null;
  const isStaticComponent = sectionKey === "qr_menu_contact";
  return (
    <div className="space-y-4">
      {isStaticComponent && (
        <p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900">
          Тази секция използва съществуващ публичен компонент. Неговото вътрешно
          съдържание все още не е свързано с CMS; настройките за видимост
          работят. Полетата по-долу се съхраняват, но няма да променят
          компонента, докато не го свържем.
        </p>
      )}
      {Object.entries(content)
        .filter(
          ([key, value]) =>
            key !== "items" &&
            key !== "badges" &&
            (typeof value === "string" || typeof value === "number"),
        )
        .map(([key, value]) => (
          <div key={key}>
            {field(key, String(value ?? ""), (v) => update(key, v))}
          </div>
        ))}
      {badges && (
        <div className="space-y-2 border-t pt-4">
          <h4 className="text-sm font-bold">Кратки предимства под банера</h4>
          {badges.map((badge, i) => (
            <div key={i} className="flex gap-2">
              <input
                className={inputClass}
                value={badge}
                onChange={(e) =>
                  onChange({
                    ...content,
                    badges: badges.map((v, j) =>
                      i === j ? e.target.value : v,
                    ),
                  })
                }
              />
              <button
                type="button"
                aria-label="Премахни"
                onClick={() =>
                  onChange({
                    ...content,
                    badges: badges.filter((_, j) => i !== j),
                  })
                }
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          <button
            type="button"
            className="flex items-center gap-2 text-xs font-bold text-emerald-700"
            onClick={() =>
              onChange({ ...content, badges: [...badges, "Нов акцент"] })
            }
          >
            <Plus size={15} /> Добави акцент
          </button>
        </div>
      )}
      {sectionKey === "qr_menu_admin" && (
        <div className="space-y-4 border-t pt-4">
          <h4 className="text-sm font-bold">
            Административен панел — текстове
          </h4>
          {(
            [
              ["eyebrow", "РЕАЛЕН АДМИНИСТРАТИВЕН ПАНЕЛ"],
              ["heading_line1", "Управлявай менюто"],
              ["heading_line2", "самостоятелно."],
              [
                "description",
                "Разгледай истински екрани от системата — от добавяне на ястия до управление на промоции.",
              ],
              ["panel_label", "QR Menu / Админ панел"],
            ] as const
          )
            .filter(([key]) => !(key in content))
            .map(([key, fallback]) => (
              <div key={key}>{field(key, fallback, (v) => update(key, v))}</div>
            ))}
          <h4 className="text-sm font-bold">Екрани и снимки</h4>
          {(() => {
            const fallback = [
              {
                id: "categories",
                title: "Категории",
                image: "/admin-screenshots/categories.webp",
                description:
                  "Добавяй категории, качвай снимки и подреждай менюто според нуждите на заведението.",
                points: [
                  "Създаване и редактиране",
                  "Снимки и активност",
                  "Подреждане на категориите",
                ],
              },
              {
                id: "add-dish",
                title: "Добавяне на ястие",
                image: "/admin-screenshots/add-dish.webp",
                description:
                  "Въвеждай нови ястия с цена, категория, снимка, порция и информация за алергени.",
                points: [
                  "Цена и категория",
                  "Снимка и описание",
                  "Алергени и варианти",
                ],
              },
              {
                id: "dishes",
                title: "Всички ястия",
                image: "/admin-screenshots/dishes.webp",
                description:
                  "Откривай и управлявай продуктите с търсене, филтри и бърз достъп до редактиране.",
                points: [
                  "Търсене и филтри",
                  "Цени и снимки",
                  "Редактиране и подреждане",
                ],
              },
              {
                id: "edit-dish",
                title: "Редактиране",
                image: "/admin-screenshots/edit-dish.webp",
                description:
                  "Променяй информацията за всяко ястие по всяко време, без да печаташ ново меню.",
                points: [
                  "Актуализиране на цени",
                  "Порции и варианти",
                  "Редакция на описание",
                ],
              },
              {
                id: "promo-banner",
                title: "Промо банер",
                image: "/admin-screenshots/promo-banner.webp",
                description:
                  "Представяй специални предложения с банер и избирай кога да се показва промоцията.",
                points: [
                  "Начална и крайна дата",
                  "Заглавие и изображение",
                  "Бутон към избрано ястие",
                ],
              },
            ];
            type AdminScreen = {
              id: string;
              title: string;
              image: string;
              description: string;
              points: string[];
            };
            const list: AdminScreen[] = Array.isArray(content.screens)
              ? content.screens.filter(
                  (x): x is AdminScreen =>
                    !!x && typeof x === "object" && !Array.isArray(x),
                )
              : fallback;
            const changeScreens = (next: AdminScreen[]) =>
              onChange({ ...content, screens: next });
            const changeScreen = (
              i: number,
              key: keyof AdminScreen,
              value: string | string[],
            ) =>
              changeScreens(
                list.map((screen, j) =>
                  j === i ? { ...screen, [key]: value } : screen,
                ),
              );
            return (
              <div className="space-y-3">
                {list.map((screen, i) => (
                  <div
                    key={i}
                    className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3"
                  >
                    <p className="text-xs font-bold">
                      {i + 1}. {screen.title}
                    </p>
                    {field("title", screen.title || "", (v) =>
                      changeScreen(i, "title", v),
                    )}
                    <MediaUploader
                      label="Снимка от административния панел"
                      value={screen.image || ""}
                      onChange={(v) => changeScreen(i, "image", v)}
                    />
                    {field("description", screen.description || "", (v) =>
                      changeScreen(i, "description", v),
                    )}
                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-slate-700">
                        Предимства (по едно на ред)
                      </span>
                      <textarea
                        rows={4}
                        className={inputClass}
                        value={(screen.points || []).join("\n")}
                        onChange={(e) =>
                          changeScreen(i, "points", e.target.value.split("\n"))
                        }
                      />
                    </label>
                    <div className="flex gap-3 text-xs">
                      <button
                        type="button"
                        disabled={i === 0}
                        onClick={() => {
                          const next = [...list];
                          [next[i - 1], next[i]] = [next[i], next[i - 1]];
                          changeScreens(next);
                        }}
                      >
                        Нагоре
                      </button>
                      <button
                        type="button"
                        disabled={i === list.length - 1}
                        onClick={() => {
                          const next = [...list];
                          [next[i + 1], next[i]] = [next[i], next[i + 1]];
                          changeScreens(next);
                        }}
                      >
                        Надолу
                      </button>
                      <button
                        type="button"
                        className="ml-auto text-red-600"
                        onClick={() =>
                          changeScreens(list.filter((_, j) => i !== j))
                        }
                      >
                        Премахни
                      </button>
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  className="flex items-center gap-2 text-xs font-bold text-emerald-700"
                  onClick={() =>
                    changeScreens([
                      ...list,
                      {
                        id: `screen-${Date.now()}`,
                        title: "Нов екран",
                        image: "",
                        description: "",
                        points: [],
                      },
                    ])
                  }
                >
                  <Plus size={15} /> Добави екран
                </button>
              </div>
            );
          })()}
        </div>
      )}
      {sectionKey === "qr_menu_demo" && (
        <div className="space-y-3 border-t pt-4">
          <h4 className="text-sm font-bold">Текстове на демонстрацията</h4>
          {(
            [
              ["eyebrow", "ИНТЕРАКТИВНА ДЕМОНСТРАЦИЯ"],
              ["heading_line1", "Виж как изглежда"],
              ["heading_line2", "менюто за гостите."],
              [
                "description",
                "Избери категория или потърси ястие в примерното меню. Това е демонстрационен интерфейс — реалното меню се настройва според твоя ресторант.",
              ],
              ["hint", "Пробвай категориите и търсенето вдясно"],
              ["demo_label", "ПРИМЕРНО QR МЕНЮ"],
              ["restaurant_name", "BISTRO VERDE"],
              ["menu_title", "Нашето меню"],
              ["menu_subtitle", "Свежи вкусове. Всеки ден."],
              ["footer_note", "Демонстрация с примерни продукти и цени"],
            ] as const
          )
            .filter(([key]) => !(key in content))
            .map(([key, fallback]) => (
              <div key={key}>
                {field(key, fallback, (value) => update(key, value))}
              </div>
            ))}
        </div>
      )}
      {sectionKey === "qr_menu_demo" &&
        (
          [
            {
              key: "features",
              title: "Информационни карти",
              fields: ["title", "text"],
              template: { title: "Нова карта", text: "Описание" },
            },
            {
              key: "dishes",
              title: "Примерни ястия",
              fields: [
                "name",
                "description",
                "price",
                "emoji",
                "category",
                "image",
              ],
              template: {
                name: "Ново ястие",
                description: "",
                price: "0,00 €",
                emoji: "🍽️",
                category: "Основни",
                image: "",
              },
            },
          ] as const
        ).map((group) => {
          const fallback =
            group.key === "features"
              ? [
                  {
                    title: "Едно сканиране",
                    text: "Гостите отварят менюто директно от QR кода на масата.",
                  },
                  {
                    title: "Бързо откриване",
                    text: "Категории и търсене улесняват избора на ястие.",
                  },
                  {
                    title: "Гъвкаво съдържание",
                    text: "Езици, снимки и цени се настройват от административния панел.",
                  },
                ]
              : [
                  {
                    name: "Бургер Класик",
                    description: "Телешко месо · чедър · домашен сос",
                    price: "12,90 €",
                    emoji: "🍔",
                    category: "Основни",
                    image: "",
                  },
                  {
                    name: "Паста Алфредо",
                    description: "Сметанов сос · пармезан",
                    price: "10,50 €",
                    emoji: "🍝",
                    category: "Основни",
                    image: "",
                  },
                  {
                    name: "Салата Капрезе",
                    description: "Моцарела · домати · босилек",
                    price: "8,90 €",
                    emoji: "🥗",
                    category: "Салати",
                    image: "",
                  },
                  {
                    name: "Шоколадов мус",
                    description: "Черен шоколад · свежи плодове",
                    price: "6,50 €",
                    emoji: "🍫",
                    category: "Десерти",
                    image: "",
                  },
                ];
          const list = Array.isArray(content[group.key])
            ? (content[group.key] as Record<string, unknown>[])
            : fallback;
          const changeList = (next: Record<string, unknown>[]) =>
            onChange({ ...content, [group.key]: next });
          return (
            <div key={group.key} className="space-y-3 border-t pt-4">
              <h4 className="text-sm font-bold">
                {group.title} ({list.length})
              </h4>
              {list.map((item, index) => (
                <div
                  key={index}
                  className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3"
                >
                  <p className="text-xs font-bold">
                    {String(
                      (item as Record<string, unknown>).title ||
                        (item as Record<string, unknown>).name ||
                        `Елемент ${index + 1}`,
                    )}
                  </p>
                  {group.fields.map((key) => (
                    <div key={key}>
                      {field(
                        key,
                        String((item as Record<string, unknown>)[key] ?? ""),
                        (value) =>
                          changeList(
                            list.map((entry, i) =>
                              i === index ? { ...entry, [key]: value } : entry,
                            ),
                          ),
                      )}
                    </div>
                  ))}
                  <div className="flex gap-3 text-xs">
                    <button
                      type="button"
                      disabled={index === 0}
                      className="disabled:opacity-30"
                      onClick={() => {
                        const next = [...list];
                        [next[index - 1], next[index]] = [
                          next[index],
                          next[index - 1],
                        ];
                        changeList(next);
                      }}
                    >
                      Нагоре
                    </button>
                    <button
                      type="button"
                      disabled={index === list.length - 1}
                      className="disabled:opacity-30"
                      onClick={() => {
                        const next = [...list];
                        [next[index + 1], next[index]] = [
                          next[index],
                          next[index + 1],
                        ];
                        changeList(next);
                      }}
                    >
                      Надолу
                    </button>
                    <button
                      type="button"
                      className="ml-auto text-red-600"
                      onClick={() =>
                        changeList(list.filter((_, i) => i !== index))
                      }
                    >
                      Премахни
                    </button>
                  </div>
                </div>
              ))}
              <button
                type="button"
                className="flex items-center gap-2 text-xs font-bold text-emerald-700"
                onClick={() => changeList([...list, { ...group.template }])}
              >
                <Plus size={15} /> Добави елемент
              </button>
            </div>
          );
        })}
      {keys && (
        <div className="space-y-3 border-t pt-4">
          <h4 className="text-sm font-bold">Елементи ({items.length})</h4>
          {items.map((item, index) => (
            <div
              key={index}
              className="rounded-xl border border-slate-200 bg-slate-50"
            >
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-3 text-left"
                onClick={() => setExpanded(expanded === index ? null : index)}
              >
                <span className="flex-1 truncate text-xs font-bold">
                  {String(item.title || item.t || `Елемент ${index + 1}`)}
                </span>
                {expanded === index ? (
                  <ChevronUp size={16} />
                ) : (
                  <ChevronDown size={16} />
                )}
              </button>
              {expanded === index && (
                <div className="space-y-3 border-t p-3">
                  {keys.map((key) => (
                    <div key={key}>
                      {field(key, String(item[key] ?? ""), (v) =>
                        updateItem(index, key, v),
                      )}
                    </div>
                  ))}
                  <div className="flex items-center gap-3 text-xs">
                    <button
                      type="button"
                      disabled={index === 0}
                      className="disabled:opacity-30"
                      onClick={() => {
                        const next = [...items];
                        [next[index - 1], next[index]] = [
                          next[index],
                          next[index - 1],
                        ];
                        updateItems(next);
                        setExpanded(index - 1);
                      }}
                    >
                      Нагоре
                    </button>
                    <button
                      type="button"
                      disabled={index === items.length - 1}
                      className="disabled:opacity-30"
                      onClick={() => {
                        const next = [...items];
                        [next[index + 1], next[index]] = [
                          next[index],
                          next[index + 1],
                        ];
                        updateItems(next);
                        setExpanded(index + 1);
                      }}
                    >
                      Надолу
                    </button>
                    <button
                      type="button"
                      className="ml-auto flex items-center gap-1 text-red-600"
                      onClick={() => {
                        updateItems(items.filter((_, i) => i !== index));
                        setExpanded(null);
                      }}
                    >
                      <Trash2 size={14} /> Премахни
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
          <button
            type="button"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-emerald-400 p-3 text-xs font-bold"
            onClick={() => {
              updateItems([
                ...items,
                Object.fromEntries(
                  keys.map((key) => [
                    key,
                    key === "n"
                      ? String(items.length + 1).padStart(2, "0")
                      : "",
                  ]),
                ),
              ]);
              setExpanded(items.length);
            }}
          >
            <Plus size={16} /> Добави елемент
          </button>
        </div>
      )}
      <p className="text-xs text-slate-500">
        Промените се публикуват след „Запази секцията“.
      </p>
    </div>
  );
}
