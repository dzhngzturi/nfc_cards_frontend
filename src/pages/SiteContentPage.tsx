import ConfirmModal from "@/components/ui/ConfirmModal";
import { useConfirmation } from "@/hooks/useConfirmation";
import { useEffect, useRef, useState } from "react";
import { useSiteEditor } from "../hooks/useSiteEditor";
import { nextSectionPosition } from "../features/siteEditor/state";
import { SiteUploadContext } from "../features/siteEditor/uploadContext";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Monitor,
  Smartphone,
  Tablet,
  Layers3,
  PanelRightClose,
  PanelRightOpen,
  ExternalLink,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Home,
  Package,
  CreditCard,
  Star,
  MessageSquare,
  Users,
  Settings,
  ChevronDown,
  X,
} from "lucide-react";
import type {
  SectionInput,
  SectionType,
  SiteSection,
  SitePageKey,
} from "../api/siteContent";
import HowItWorksEditor from "../components/admin/HowItWorksEditor";
import FeaturedProductsEditor from "../components/admin/FeaturedProductsEditor";
import HomeCatalogEditor from "../components/admin/HomeCatalogEditor";
import BenefitsEditor from "../components/admin/BenefitsEditor";
import ContactEditor from "@/components/admin/ContactEditor";
import FaqEditor from "@/components/admin/FaqEditor";
import ClientsEditor from "@/components/admin/ClientsEditor";
import SolutionsEditor from "../components/admin/SolutionsEditor";
import NfcDemoEditor from "../components/admin/NfcDemoEditor";
import QrCardSectionEditor from "../components/admin/QrCardSectionEditor";
import QrMenuSectionEditor from "../components/admin/QrMenuSectionEditor";
import QrReviewSectionEditor from "../components/admin/QrReviewSectionEditor";

const TYPES: { value: SectionType; label: string }[] = [
  { value: "hero", label: "Начален банер (Hero)" },
  { value: "nfc_demo", label: "NFC демонстрация" },
  { value: "benefits", label: "Предимства" },
  { value: "solutions", label: "Решения" },
  { value: "products", label: "Продукти" },
  { value: "steps", label: "Как работи" },
  { value: "clients", label: "Клиенти" },
  { value: "faq", label: "Въпроси и отговори" },
  { value: "contact", label: "Контакти" },
  { value: "text_image", label: "Текст и снимка" },
  { value: "cards", label: "Карти" },
  { value: "gallery", label: "Галерия" },
  { value: "video", label: "Видео" },
  { value: "cta", label: "Призив към действие" },
];
const HERO_FIELDS = [
  {
    key: "eyebrow",
    label: "Малък надпис",
    hint: "Показва се над основното заглавие.",
  },
  {
    key: "heading",
    label: "Основно заглавие",
    hint: "Големият текст в началния банер.",
  },
  {
    key: "button_text",
    label: "Текст на бутона",
    hint: "Надписът на основния бутон.",
  },
  {
    key: "button_url",
    label: "Адрес на бутона",
    hint: "Вътрешен път, например /products/qr-digitalcard.",
  },
  {
    key: "video_url",
    label: "Фоново видео",
    hint: "Път до MP4 в public/videos или HTTPS адрес.",
  },
];
const DEFAULT_HERO = {
  eyebrow: "TURITECH NFC",
  heading: "Визитка от ново поколение.",
  button_text: "Разгледай визитката",
  button_url: "/products/qr-digitalcard",
  video_url: "/videos/turitech-banner.mp4",
};
const FIELD_SETS: Partial<
  Record<SectionType, { key: string; label: string; hint: string }[]>
> = {
  hero: HERO_FIELDS,
  text_image: [
    { key: "heading", label: "Заглавие", hint: "Заглавие на секцията." },
    { key: "description", label: "Описание", hint: "Основният текст." },
    {
      key: "image_url",
      label: "URL на снимка",
      hint: "Вътрешен път или HTTPS адрес.",
    },
  ],
  video: [
    { key: "heading", label: "Заглавие", hint: "Заглавие над видеото." },
    {
      key: "video_url",
      label: "URL на видео",
      hint: "Вътрешен път или HTTPS адрес.",
    },
  ],
  cta: [
    { key: "heading", label: "Заглавие", hint: "Призив към посетителя." },
    { key: "description", label: "Описание", hint: "Допълнителен текст." },
    { key: "button_text", label: "Бутон", hint: "Текст на бутона." },
    { key: "button_url", label: "Адрес", hint: "Път за бутона." },
  ],
  faq: [{ key: "heading", label: "Заглавие", hint: "Заглавие над въпросите." }],
};
function initial(type: SectionType): Record<string, unknown> {
  return type === "hero"
    ? { ...DEFAULT_HERO }
    : { heading: "", description: "" };
}
const PAGES: { key: SitePageKey; label: string; path: string }[] = [
  { key: "home", label: "Начална страница", path: "/" },
  {
    key: "qr-digitalcard",
    label: "Дигитална NFC визитка",
    path: "/products/qr-digitalcard",
  },
  { key: "qr-menu", label: "QR меню", path: "/products/qr-menu" },
  {
    key: "google-reviews",
    label: "Google Reviews",
    path: "/products/qr-review",
  },
];

function blank(
  type: SectionType,
  position: number,
  pageKey: SitePageKey,
): SectionInput {
  return {
    page_key: pageKey,
    key: `section_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    title: TYPES.find((t) => t.value === type)?.label || "Нова секция",
    type,
    position,
    is_active: false,
    content: initial(type),
    settings: {},
  };
}
type Device = "desktop" | "tablet" | "mobile";

export default function SiteContentPage() {
  const [pageKey, setPageKey] = useState<SitePageKey>("home");
  const [device, setDevice] = useState<Device>("desktop");
  const [editorOpen, setEditorOpen] = useState(true);
  return (
    <SiteContentWorkspace
      key={pageKey}
      pageKey={pageKey}
      onPageChange={setPageKey}
      device={device}
      setDevice={setDevice}
      editorOpen={editorOpen}
      setEditorOpen={setEditorOpen}
    />
  );
}

function SiteContentWorkspace({
  pageKey,
  onPageChange,
  device,
  setDevice,
  editorOpen,
  setEditorOpen,
}: {
  pageKey: SitePageKey;
  onPageChange: (page: SitePageKey) => void;
  device: Device;
  setDevice: (device: Device) => void;
  editorOpen: boolean;
  setEditorOpen: (next: boolean | ((current: boolean) => boolean)) => void;
}) {
  const previewRef = useRef<HTMLIFrameElement>(null);
  const confirmation = useConfirmation();
  const currentPage = PAGES.find((p) => p.key === pageKey) ?? PAGES[0];
  const [inspectorTab, setInspectorTab] = useState<
    "content" | "settings" | "visibility"
  >("content");
  const [previewNotice, setPreviewNotice] = useState("");
  const [type, setType] = useState<SectionType>("text_image");
  const editor = useSiteEditor(pageKey);
  const {
    items,
    selected,
    draft,
    loading,
    loadError,
    busy,
    creating,
    dirty,
    trash,
    previewVersion,
    setDraft,
    save,
    move,
    toggle,
    showTrash,
    closeTrash,
    reloadPreview,
  } = editor;
  const blocked = busy || !editor.available;

  function discardBefore(run: () => void | Promise<void>) {
    if (editor.isBlocked()) return;
    if (dirty) {
      confirmation.request(
        "Има незапазени промени. Да продължим без да ги записваме?",
        run,
        true,
        { title: "Незапазени промени", confirmText: "Продължи без запис" },
      );
      return;
    }
    void run();
  }
  function changePage(next: SitePageKey) {
    if (next !== pageKey) discardBefore(() => onPageChange(next));
  }
  // React renders inside the iframe after its load event. Retry briefly so
  // selecting a section also works on the first preview load and after save.
  const focusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
    },
    [],
  );

  function focusPreview(sectionKey: string, attempt = 0) {
    if (focusTimerRef.current) {
      clearTimeout(focusTimerRef.current);
      focusTimerRef.current = null;
    }
    if (
      pageKey !== "home" &&
      pageKey !== "qr-digitalcard" &&
      pageKey !== "qr-menu" &&
      pageKey !== "google-reviews"
    ) {
      setPreviewNotice(
        "Прегледът показва публикуваната продуктова страница. Фокусът ще бъде включен след свързването ѝ с CMS.",
      );
      return;
    }
    const frame = previewRef.current;
    if (!frame) return;
    try {
      const doc = frame.contentDocument;
      if (!doc) return;
      const sections = Array.from(
        doc.querySelectorAll<HTMLElement>("[data-cms-section]"),
      );
      const element = sections.find(
        (node) => node.dataset.cmsSection === sectionKey,
      );
      if (!element && attempt < 12) {
        focusTimerRef.current = setTimeout(
          () => focusPreview(sectionKey, attempt + 1),
          180,
        );
        return;
      }
      sections.forEach((node) => {
        node.style.outline = "";
        node.style.outlineOffset = "";
      });
      if (!element) {
        setPreviewNotice(
          "Секцията не се вижда в прегледа (скрита е или няма публичен компонент).",
        );
        return;
      }
      element.scrollIntoView({ behavior: "smooth", block: "start" });
      element.style.outline = "3px solid #00b85c";
      element.style.outlineOffset = "-3px";
      setPreviewNotice(
        "Избраната секция е маркирана. Прегледът показва запазената версия.",
      );
    } catch {
      setPreviewNotice(
        "Прегледът трябва да е от същия домейн за автоматично фокусиране.",
      );
    }
  }
  function select(s: SiteSection) {
    if (blocked || editor.isBlocked()) return;
    const run = () => {
      editor.select(s);
      setInspectorTab("content");
      focusPreview(s.key);
    };
    if (selected === s.id) run();
    else discardBefore(run);
  }
  function create() {
    if (blocked) return;
    discardBefore(() => {
      editor.create(blank(type, nextSectionPosition(items), pageKey));
      if (focusTimerRef.current) {
        clearTimeout(focusTimerRef.current);
        focusTimerRef.current = null;
      }
      setInspectorTab("settings");
      setPreviewNotice("");
    });
  }
  function remove(s: SiteSection) {
    if (blocked || editor.isBlocked()) return;
    confirmation.request(
      `Да преместим „${s.title}“ в кошчето?${dirty && selected === s.id ? " Незапазените промени ще бъдат изгубени." : ""}`,
      () => editor.remove(s),
      true,
    );
  }
  function duplicate(s: SiteSection) {
    if (!blocked) discardBefore(() => editor.duplicate(s));
  }
  function restore(s: SiteSection) {
    if (!blocked) discardBefore(() => editor.restore(s));
  }

  const isQrCardSection =
    pageKey === "qr-digitalcard" && !!draft?.key.startsWith("qr_card_");
  const isQrMenuSection =
    pageKey === "qr-menu" && !!draft?.key.startsWith("qr_menu_");
  const isQrReviewSection =
    pageKey === "google-reviews" && !!draft?.key.startsWith("review_");
  const fields = draft
    ? isQrCardSection || isQrMenuSection || isQrReviewSection
      ? []
      : [
            "clients",
            "nfc_demo",
            "solutions",
            "highlights",
            "featured_products",
            "home_catalog",
            "steps",
            "benefits",
            "contact",
            "faq",
          ].includes(draft.key)
        ? []
        : FIELD_SETS[draft.type] || [
            {
              key: "heading",
              label: "Заглавие",
              hint: "Основно заглавие на секцията.",
            },
            {
              key: "description",
              label: "Описание",
              hint: "Текст под заглавието.",
            },
          ]
    : [];

  const fieldClass =
    "w-full rounded-xl border border-[#dce2e8] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#00b85c] focus:ring-2 focus:ring-[#00b85c]/10";
  const buttonClass =
    "rounded-lg border border-[#e2e7e8] bg-white px-3 py-2 text-xs font-medium hover:bg-[#eefbf3] disabled:opacity-30";
  return (
    <SiteUploadContext.Provider value={editor}>
      <div className="flex h-dvh min-h-[600px] flex-col overflow-hidden bg-[#f4f6f8] text-[#17202b]">
        <ConfirmModal {...confirmation.modalProps} />
        <header className="z-20 flex h-[68px] shrink-0 items-center justify-between gap-4 border-b border-white/10 bg-[#111a25] px-5 text-white shadow-lg">
          <div className="flex min-w-0 items-center gap-4">
            <Layers3 size={30} className="text-[#00d477]" />
            <div className="min-w-[180px]">
              <h1 className="text-lg font-extrabold tracking-tight">
                TURITECH <span className="text-[#00d477]">Studio</span>
              </h1>
              <p className="text-[11px] text-slate-400">
                Управление на уебсайта
              </p>
            </div>
            <label className="relative flex items-center">
              <span className="sr-only">Избери страница</span>
              <select
                value={pageKey}
                disabled={busy}
                onChange={(event) =>
                  changePage(event.target.value as SitePageKey)
                }
                className="max-w-[130px] sm:max-w-[245px] appearance-none rounded-lg border border-white/15 bg-[#26313c] py-2 pl-4 pr-9 text-sm font-semibold text-white outline-none focus:border-[#00d477]"
              >
                {PAGES.map((page) => (
                  <option key={page.key} value={page.key}>
                    {page.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={15}
                className="pointer-events-none absolute right-3"
              />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-white/10 p-1">
            {(
              [
                { key: "desktop", label: "Десктоп", Icon: Monitor },
                { key: "tablet", label: "Таблет", Icon: Tablet },
                { key: "mobile", label: "Мобилен", Icon: Smartphone },
              ] as const
            ).map(({ key, label, Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setDevice(key)}
                aria-pressed={device === key}
                title={label}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition ${device === key ? "bg-[#00a653]/20 text-[#38e592] shadow-sm" : "text-slate-300 hover:text-white"}`}
              >
                <Icon size={15} />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <a
              href={currentPage.path}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20"
            >
              <ExternalLink size={14} />{" "}
              <span className="hidden sm:inline">Отвори сайта</span>
            </a>
            <button
              type="button"
              disabled={busy}
              onClick={() => setEditorOpen((value) => !value)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20"
              title={editorOpen ? "Скрий редактора" : "Покажи редактора"}
            >
              {editorOpen ? (
                <PanelRightClose size={15} />
              ) : (
                <PanelRightOpen size={15} />
              )}
            </button>
            <button
              disabled={blocked || !draft || !!trash || !draft.title.trim()}
              onClick={save}
              className="inline-flex items-center gap-2 rounded-lg bg-[#00bf63] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#009c51] disabled:opacity-40"
            >
              <Save size={15} />
              {busy ? "Запазване..." : "Запази промените"}
            </button>
          </div>
        </header>
        <div className="flex min-h-0 flex-1 overflow-hidden">
          <nav className="hidden w-[92px] shrink-0 flex-col justify-between bg-[#121e2a] py-5 text-slate-300 lg:flex">
            <div className="space-y-2 px-2">
              {[
                { label: "Табло", Icon: Home, href: "/dashboard" },
                {
                  label: "Сайт",
                  Icon: Monitor,
                  href: "/dashboard/admin/site-content",
                  active: true,
                },
                {
                  label: "Продукти",
                  Icon: Package,
                  href: "/dashboard/admin/cards",
                },
                { label: "Карти", Icon: CreditCard, href: "/dashboard/cards" },
                { label: "Ревюта", Icon: Star, href: "/products/qr-review" },
                {
                  label: "Запитвания",
                  Icon: MessageSquare,
                  href: "/dashboard/admin/inquiries",
                },
                {
                  label: "Потребители",
                  Icon: Users,
                  href: "/dashboard/admin/users",
                },
                {
                  label: "Настройки",
                  Icon: Settings,
                  href: "/dashboard/profile",
                },
              ].map(({ label, Icon, href, active }) => (
                <a
                  key={label}
                  href={href}
                  title={label}
                  className={`flex flex-col items-center gap-1.5 rounded-xl px-1 py-3 text-[11px] transition ${active ? "border-l-[3px] border-[#00d477] bg-[#173f36] font-bold text-white" : "hover:bg-white/10 hover:text-white"}`}
                >
                  <Icon size={21} strokeWidth={1.8} />
                  {label}
                </a>
              ))}
            </div>
            <div className="text-center text-[10px] text-slate-500">v1.0.0</div>
          </nav>
          <div
            className={`grid min-h-0 min-w-0 flex-1 grid-cols-1 ${editorOpen ? "lg:grid-cols-[285px_minmax(0,1fr)_365px] 2xl:grid-cols-[320px_minmax(0,1fr)_400px]" : "lg:grid-cols-[320px_minmax(0,1fr)]"}`}
          >
            <aside className="hidden min-h-0 flex-col overflow-y-auto border-r border-[#e1e6eb] bg-[#fcfdfd] p-4 lg:flex">
              <div className="mb-3 flex items-center justify-between gap-2 px-1">
                <h2 className="text-sm font-extrabold text-[#17202b]">
                  Секции ({items.length})
                </h2>
                <button
                  onClick={showTrash}
                  disabled={blocked}
                  className="text-[11px] font-semibold text-[#849087] hover:text-[#00a653]"
                >
                  Кошче
                </button>
              </div>
              <label className="mb-4 block lg:hidden">
                <span className="mb-1 block text-xs font-semibold">
                  Страница
                </span>
                <select
                  value={pageKey}
                  disabled={busy}
                  onChange={(e) => changePage(e.target.value as SitePageKey)}
                  className={fieldClass}
                >
                  {PAGES.map((page) => (
                    <option key={page.key} value={page.key}>
                      {page.label}
                    </option>
                  ))}
                </select>
              </label>
              <p
                className="mb-3 truncate text-xs text-slate-500"
                title={currentPage.label}
              >
                {currentPage.label}
              </p>
              {loading ? (
                <p className="text-xs text-[#777]">Зареждане...</p>
              ) : loadError ? (
                <div
                  role="alert"
                  className="mb-3 rounded-lg bg-red-50 p-3 text-xs text-red-700"
                >
                  <p>{loadError}</p>
                  <button
                    disabled={busy}
                    onClick={editor.retry}
                    className="mt-2 font-semibold underline"
                  >
                    Опитай отново
                  </button>
                </div>
              ) : items.length === 0 ? (
                <p className="mb-3 rounded-lg bg-[#f7f7f5] p-3 text-xs leading-relaxed text-[#666]">
                  Няма CMS секции за тази страница. Публичният дизайн не е
                  изтрит. Можеш да добавиш нова секция.
                </p>
              ) : null}
              <button
                type="button"
                onClick={create}
                disabled={blocked}
                className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#d6fbe4] px-3 py-3 text-xs font-bold text-[#103d28] hover:bg-[#c3f6d6]"
              >
                <Plus size={17} /> Добави секция
              </button>
              <div className="space-y-2">
                {items.map((s, i) => (
                  <div
                    key={s.id}
                    className={`group rounded-xl border bg-white shadow-[0_2px_7px_rgba(0,0,0,0.04)] transition ${selected === s.id && !trash ? "border-[#00bc64] bg-[#e8fbf0] ring-1 ring-[#00bc64]/30" : "border-[#e3e8eb] hover:border-[#9cdbb8]"}`}
                  >
                    <button
                      onClick={() => select(s)}
                      disabled={blocked}
                      className="flex w-full items-center gap-2 px-2 py-2.5 text-left"
                    >
                      <span className="text-[#aaa]">⠿</span>
                      <span className="min-w-0 flex-1 truncate text-xs font-medium">
                        {s.title}
                      </span>
                      {!s.is_active ? (
                        <EyeOff size={14} className="text-[#aaa]" />
                      ) : null}
                    </button>
                    {selected === s.id && !trash ? (
                      <div className="flex flex-wrap gap-1 border-t px-2 py-1.5">
                        <button
                          className={buttonClass}
                          title="Нагоре"
                          disabled={blocked || i === 0}
                          onClick={() => move(i, -1)}
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          className={buttonClass}
                          title="Надолу"
                          disabled={blocked || i === items.length - 1}
                          onClick={() => move(i, 1)}
                        >
                          <ArrowDown size={13} />
                        </button>
                        <button
                          className={buttonClass}
                          title="Покажи/скрий"
                          disabled={blocked}
                          onClick={() => toggle(s)}
                        >
                          {s.is_active ? (
                            <Eye size={13} />
                          ) : (
                            <EyeOff size={13} />
                          )}
                        </button>
                        <button
                          className={buttonClass}
                          title="Дублирай"
                          disabled={blocked}
                          onClick={() => duplicate(s)}
                        >
                          <Copy size={13} />
                        </button>
                        <button
                          className={buttonClass}
                          title="Изтрий"
                          disabled={blocked}
                          onClick={() => remove(s)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
              <button
                onClick={create}
                disabled={blocked}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[#aaa] px-3 py-3 text-xs font-semibold hover:bg-[#f7f7f5]"
              >
                <Plus size={15} /> Добави секция
              </button>
              <p className="mt-3 text-[11px] leading-relaxed text-[#888]">
                Използвай стрелките за подредба. Новите секции са скрити до
                публикуване.
              </p>
            </aside>
            <main className="flex min-h-0 min-w-0 flex-col overflow-hidden bg-[#e9edf3]">
              <div className="flex shrink-0 items-center justify-between border-b border-[#e3e8e4] bg-white px-4 py-2">
                <span className="text-xs font-semibold">
                  {currentPage.label} ·{" "}
                  {device === "desktop"
                    ? "Десктоп"
                    : device === "tablet"
                      ? "Таблет"
                      : "Мобилен"}
                </span>
                <span className="text-[10px] text-[#888]">
                  Публикувана версия
                </span>
              </div>
              <div className="flex min-h-0 flex-1 justify-center overflow-auto p-3 xl:p-5">
                <div
                  className="flex h-full min-h-[450px] min-w-0 flex-col overflow-hidden rounded-[22px] border-[8px] border-[#f8fafc] bg-white shadow-[0_16px_48px_rgba(18,35,52,0.14)]"
                  style={{
                    width:
                      device === "desktop"
                        ? "100%"
                        : device === "tablet"
                          ? 768
                          : 390,
                    flexShrink: 0,
                  }}
                >
                  <div className="flex h-11 shrink-0 items-center justify-between gap-2 bg-gradient-to-b from-[#e8edf5] to-[#f8fafc] px-3">
                    <div className="flex gap-1.5">
                      <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
                      <span className="h-3 w-3 rounded-full bg-[#ffbd2e]" />
                      <span className="h-3 w-3 rounded-full bg-[#28c840]" />
                    </div>
                    <div className="min-w-0 max-w-[65%] flex-1 truncate rounded-lg bg-white px-3 py-1.5 text-center text-[11px] text-slate-500 shadow-sm">
                      🔒 {window.location.host}
                      {currentPage.path}
                    </div>
                    <RotateCcw
                      size={14}
                      className="cursor-pointer text-slate-500"
                      onClick={reloadPreview}
                    />
                  </div>
                  <iframe
                    ref={previewRef}
                    key={`${pageKey}-${previewVersion}`}
                    onLoad={() => {
                      const current = items.find(
                        (item) => item.id === selected,
                      );
                      if (current) focusPreview(current.key);
                    }}
                    title="Преглед на TURITECH"
                    src={currentPage.path}
                    className="min-h-0 w-full flex-1 border-0 bg-white"
                  />
                </div>
              </div>
              <p className="shrink-0 border-t border-[#e3e8e4] bg-white px-4 py-2.5 text-[11px] text-[#888]">
                {previewNotice ||
                  "Прегледът показва публикуваната версия на избраната страница. Незаписаните промени не се показват."}
              </p>
            </main>
            {editorOpen && (
              <aside className="min-h-0 overflow-y-auto border-l border-[#e5e7e5] bg-[#fbfcfd] p-4">
                {trash ? (
                  <>
                    <div className="mb-3 flex items-center justify-between">
                      <h2 className="font-bold">Кошче</h2>
                      <button
                        onClick={closeTrash}
                        disabled={busy}
                        className="text-xs underline"
                      >
                        Назад
                      </button>
                    </div>
                    {trash.length === 0 ? (
                      <p className="text-xs text-[#777]">Кошчето е празно.</p>
                    ) : (
                      trash.map((s) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between gap-2 border-b py-3"
                        >
                          <span className="text-xs">{s.title}</span>
                          <button
                            disabled={blocked}
                            onClick={() => restore(s)}
                            className={buttonClass}
                            title="Възстанови"
                          >
                            <RotateCcw size={15} />
                          </button>
                        </div>
                      ))
                    )}
                  </>
                ) : draft ? (
                  <>
                    <div className="mb-3 flex items-start justify-between gap-2">
                      <div>
                        <h2 className="text-base font-extrabold">
                          {creating ? "Нова секция" : draft.title}
                        </h2>
                        <p className="mt-1 text-xs text-slate-500">
                          Редактирай съдържанието на секцията
                        </p>
                        {dirty && (
                          <p className="mt-1 text-xs font-medium text-amber-700">
                            Незапазени промени
                          </p>
                        )}
                      </div>
                      <button
                        title="Скрий редактора"
                        disabled={busy}
                        onClick={() => setEditorOpen(false)}
                      >
                        <X size={18} />
                      </button>
                    </div>
                    <div className="mb-4 grid grid-cols-3 gap-1 rounded-xl border border-[#e2e7eb] bg-white p-1">
                      {(
                        [
                          { id: "content", label: "Съдържание" },
                          { id: "settings", label: "Настройки" },
                          { id: "visibility", label: "Видимост" },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          disabled={busy}
                          onClick={() => setInspectorTab(tab.id)}
                          className={`rounded-lg px-1 py-2 text-xs font-semibold ${inspectorTab === tab.id ? "bg-[#e6f9ed] text-[#008e4b]" : "text-slate-500 hover:bg-slate-50"}`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                    <fieldset
                      key={draft.key}
                      disabled={blocked}
                      className="min-w-0 space-y-4 rounded-2xl border border-[#e4e9ed] bg-white p-4 shadow-sm"
                    >
                      {inspectorTab === "content" && (
                        <h3 className="text-sm font-extrabold">
                          Основен текст и съдържание
                        </h3>
                      )}
                      {inspectorTab === "settings" && (
                        <h3 className="text-sm font-extrabold">
                          Настройки на секцията
                        </h3>
                      )}
                      {inspectorTab === "visibility" && (
                        <h3 className="text-sm font-extrabold">
                          Видимост на секцията
                        </h3>
                      )}
                      {(inspectorTab === "content" ||
                        inspectorTab === "settings") && (
                        <label className="block">
                          <span className="mb-1 block text-xs font-semibold">
                            Име на секцията
                          </span>
                          <input
                            className={fieldClass}
                            value={draft.title}
                            onChange={(e) =>
                              setDraft({ ...draft, title: e.target.value })
                            }
                          />
                          <span className="mt-1 block text-[11px] text-[#888]">
                            Вижда се само в администрацията.
                          </span>
                        </label>
                      )}
                      {creating && inspectorTab === "settings" ? (
                        <label className="block">
                          <span className="mb-1 block text-xs font-semibold">
                            Шаблон
                          </span>
                          <select
                            className={fieldClass}
                            value={draft.type}
                            onChange={(e) => {
                              const t = e.target.value as SectionType;
                              setType(t);
                              setDraft({
                                ...draft,
                                type: t,
                                content: initial(t),
                              });
                            }}
                          >
                            {TYPES.map((t) => (
                              <option key={t.value} value={t.value}>
                                {t.label}
                              </option>
                            ))}
                          </select>
                          <span className="mt-1 block text-[11px] text-[#888]">
                            Избери какъв вид секция добавяш.
                          </span>
                        </label>
                      ) : null}
                      {inspectorTab === "content" && isQrMenuSection && (
                        <QrMenuSectionEditor
                          sectionKey={draft.key}
                          content={draft.content}
                          onChange={(content) =>
                            setDraft((current) =>
                              current ? { ...current, content } : current,
                            )
                          }
                        />
                      )}
                      {inspectorTab === "content" && isQrReviewSection && (
                        <QrReviewSectionEditor
                          sectionKey={draft.key}
                          content={draft.content}
                          onChange={(content) =>
                            setDraft((current) =>
                              current ? { ...current, content } : current,
                            )
                          }
                        />
                      )}
                      {inspectorTab === "content" && isQrCardSection && (
                        <QrCardSectionEditor
                          sectionKey={draft.key}
                          content={draft.content}
                          onChange={(content) =>
                            setDraft((current) =>
                              current ? { ...current, content } : current,
                            )
                          }
                        />
                      )}
                      {inspectorTab === "content" &&
                      draft.key === "highlights" &&
                      !creating ? (
                        <div className="space-y-3 rounded-lg border border-[#e5e5e2] p-3">
                          <p className="text-xs font-semibold">
                            Текстове в лентата с акценти
                          </p>
                          {(Array.isArray(draft.content.items)
                            ? draft.content.items
                            : [
                                "Без приложения",
                                "Лесно управление",
                                "QR & NFC технология",
                              ]
                          ).map((item, index, all) => (
                            <label key={index} className="block">
                              <span className="mb-1 block text-xs">
                                Акцент {index + 1}
                              </span>
                              <div className="flex gap-2">
                                <input
                                  className={fieldClass}
                                  value={String(item ?? "")}
                                  onChange={(e) => {
                                    const next = [...all];
                                    next[index] = e.target.value;
                                    setDraft({
                                      ...draft,
                                      content: {
                                        ...draft.content,
                                        items: next,
                                      },
                                    });
                                  }}
                                />
                                <button
                                  type="button"
                                  className={buttonClass}
                                  title="Премахни акцента"
                                  onClick={() =>
                                    setDraft({
                                      ...draft,
                                      content: {
                                        ...draft.content,
                                        items: all.filter(
                                          (_, i) => i !== index,
                                        ),
                                      },
                                    })
                                  }
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </label>
                          ))}
                          <button
                            type="button"
                            className={buttonClass}
                            onClick={() => {
                              const all = Array.isArray(draft.content.items)
                                ? draft.content.items
                                : [
                                    "Без приложения",
                                    "Лесно управление",
                                    "QR & NFC технология",
                                  ];
                              setDraft({
                                ...draft,
                                content: {
                                  ...draft.content,
                                  items: [...all, "Нов акцент"],
                                },
                              });
                            }}
                          >
                            + Добави акцент
                          </button>
                          <p className="text-[11px] text-[#888]">
                            След запазване прегледът се обновява от API.
                          </p>
                        </div>
                      ) : null}
                      {inspectorTab === "content" &&
                        draft.key === "nfc_demo" &&
                        !creating && (
                          <NfcDemoEditor
                            content={draft.content}
                            onChange={(content) =>
                              setDraft((current) =>
                                current ? { ...current, content } : current,
                              )
                            }
                          />
                        )}
                      {inspectorTab === "content" &&
                        draft.key === "clients" &&
                        !creating && (
                          <ClientsEditor
                            content={draft.content}
                            onChange={(content) =>
                              setDraft((current) =>
                                current ? { ...current, content } : current,
                              )
                            }
                          />
                        )}
                      {inspectorTab === "content" &&
                        draft.key === "solutions" &&
                        !creating && (
                          <SolutionsEditor
                            content={draft.content}
                            onChange={(content) =>
                              setDraft((current) =>
                                current ? { ...current, content } : current,
                              )
                            }
                          />
                        )}
                      {inspectorTab === "content" &&
                        draft.key === "featured_products" &&
                        !creating && (
                          <FeaturedProductsEditor
                            content={draft.content}
                            onChange={(content) =>
                              setDraft((current) =>
                                current ? { ...current, content } : current,
                              )
                            }
                          />
                        )}
                      {inspectorTab === "content" &&
                        draft.key === "home_catalog" &&
                        !creating && (
                          <HomeCatalogEditor
                            content={draft.content}
                            onChange={(content) =>
                              setDraft((current) =>
                                current ? { ...current, content } : current,
                              )
                            }
                          />
                        )}
                      {inspectorTab === "content" &&
                        draft.key === "steps" &&
                        !creating && (
                          <HowItWorksEditor
                            content={draft.content}
                            onChange={(content) =>
                              setDraft((current) =>
                                current ? { ...current, content } : current,
                              )
                            }
                          />
                        )}
                      {inspectorTab === "content" &&
                        draft.key === "benefits" &&
                        !creating && (
                          <BenefitsEditor
                            content={draft.content}
                            onChange={(content) =>
                              setDraft((current) =>
                                current ? { ...current, content } : current,
                              )
                            }
                          />
                        )}
                      {inspectorTab === "content" &&
                        draft.key === "contact" &&
                        !creating && (
                          <ContactEditor
                            content={draft.content}
                            onChange={(content) =>
                              setDraft((current) =>
                                current ? { ...current, content } : current,
                              )
                            }
                          />
                        )}
                      {inspectorTab === "content" &&
                        draft.key === "faq" &&
                        !creating && (
                          <FaqEditor
                            content={draft.content}
                            onChange={(content) =>
                              setDraft((current) =>
                                current ? { ...current, content } : current,
                              )
                            }
                          />
                        )}

                      {inspectorTab === "content" &&
                        fields.map((f) => (
                          <label key={f.key} className="block">
                            <span className="mb-1 block text-xs font-semibold">
                              {f.label}
                            </span>
                            <input
                              className={fieldClass}
                              value={String(draft.content[f.key] ?? "")}
                              onChange={(e) =>
                                setDraft({
                                  ...draft,
                                  content: {
                                    ...draft.content,
                                    [f.key]: e.target.value,
                                  },
                                })
                              }
                            />
                            <span className="mt-1 block text-[11px] leading-relaxed text-[#888]">
                              {f.hint}
                            </span>
                          </label>
                        ))}
                      {inspectorTab === "visibility" && (
                        <label className="flex items-center gap-2 border-t pt-4">
                          <input
                            type="checkbox"
                            checked={draft.is_active}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                is_active: e.target.checked,
                              })
                            }
                          />
                          <span className="text-xs font-semibold">
                            Показвай на сайта
                          </span>
                        </label>
                      )}
                      {inspectorTab === "visibility" && (
                        <p className="text-[11px] leading-relaxed text-[#888]">
                          Показването изисква публичният сайт да поддържа този
                          тип секция. Новите секции по подразбиране са скрити.
                        </p>
                      )}
                      <button
                        disabled={blocked || !draft.title.trim()}
                        onClick={save}
                        className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#111] px-3 py-3 text-xs font-semibold text-white disabled:opacity-40"
                      >
                        <Save size={15} />{" "}
                        {busy ? "Запазване..." : "Запази секцията"}
                      </button>
                    </fieldset>
                  </>
                ) : (
                  <div>
                    <h2 className="text-sm font-bold">Настройки</h2>
                    <p className="mt-3 text-xs leading-relaxed text-[#888]">
                      Избери секция от списъка вляво, за да редактираш
                      съдържанието ѝ.
                    </p>
                  </div>
                )}
              </aside>
            )}
          </div>
        </div>
      </div>
    </SiteUploadContext.Provider>
  );
}
