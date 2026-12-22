// src/pages/ProductCustomizePage.tsx
import React from "react";
import { useImagePreview } from "@/hooks/useImagePreview";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Upload, Rotate3D, QrCode, Radio } from "lucide-react";
import { fetchProducts, type Product, type Variant } from "@/api/products";
import { getOrderDraftForProduct } from "@/features/commerce/orderDraft";
import { Button } from "@/components/ui/button";
import { addToCart } from "@/features/commerce/cart";
import toast from "react-hot-toast";
import { uploadTemporaryLogo } from "@/features/commerce/uploadTemporaryLogo";
import type { UploadedLogo } from "@/features/commerce/temporaryUploads";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import PageLoader from "@/components/PageLoader";
import { Slider } from "@/components/ui/slider";
import { resolveAssetUrl } from "@/utils/assetUrl";
import {
  IMAGE_OPTIMIZATION_CONFIG,
  validateImageFile,
} from "@/utils/imageOptimization";

// -----------------------------
// Draft that we pass to Checkout
// -----------------------------
export type PersonalizationDraft = {
  full_name: string;
  company: string;
  font_size_name: number;
  font_size_company: number;
  // only "white" or "black"
  font_color: "white" | "black";
  // ONLY back logo is uploadable (optional)
  logoBackFile: File | null;
};

function createEmptyDraft(): PersonalizationDraft {
  return {
    full_name: "",
    company: "",
    font_size_name: 22,
    font_size_company: 16,
    font_color: "white",
    logoBackFile: null,
  };
}

const maxLogoSizeMB =
  IMAGE_OPTIMIZATION_CONFIG.maxOriginalBytes / (1024 * 1024);
const logoAccept = IMAGE_OPTIMIZATION_CONFIG.allowedMimeTypes.join(",");

function validateLogoSelection(file: File): boolean {
  try {
    validateImageFile(file);
    return true;
  } catch (error) {
    toast.error(
      error instanceof Error ? error.message : "Невалидно изображение.",
    );
    return false;
  }
}

const ProductCustomizePage: React.FC = () => {
  const { variantId, slug } = useParams<{
    variantId?: string;
    slug?: string;
  }>();
  const navigate = useNavigate();
  const vid = variantId ? Number(variantId) : NaN;
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState(false);
  const [retryCount, setRetryCount] = React.useState(0);
  const routeKey = JSON.stringify([slug, variantId, retryCount]);
  const [loadedKey, setLoadedKey] = React.useState<string | null>(null);
  const [product, setProduct] = React.useState<Product | null>(null);
  const [variant, setVariant] = React.useState<Variant | null>(null);
  const [draft, setDraft] =
    React.useState<PersonalizationDraft>(createEmptyDraft());
  const [flipped, setFlipped] = React.useState(false);
  const [reviewBusiness, setReviewBusiness] = React.useState("");
  const [reviewUrl, setReviewUrl] = React.useState("");
  const [reviewLogoFile, setReviewLogoFile] = React.useState<File | null>(null);
  const [reviewLogo, setReviewLogo] = React.useState<UploadedLogo | null>(null);
  const [savedCardLogo, setSavedCardLogo] = React.useState<UploadedLogo | null>(
    null,
  );
  const [uploading, setUploading] = React.useState(false);
  const isReview = Boolean(product && !product.variants?.length);
  const backPreview =
    useImagePreview(draft.logoBackFile) ??
    (draft.logoBackFile ? null : resolveAssetUrl(savedCardLogo?.url) || null);
  React.useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        setLoadError(false);
        const list = await fetchProducts();
        if (!mounted) return;
        const p = slug
          ? (list.find((item) => item.slug === slug) ?? null)
          : (list.find((item) => item.variants?.some((v) => v.id === vid)) ??
            null);
        const saved = p ? getOrderDraftForProduct(p.slug) : null;
        const v =
          p?.variants?.find(
            (item) => item.id === (saved?.product_variant_id ?? vid),
          ) ??
          p?.variants?.[0] ??
          null;

        setProduct(p);
        setVariant(v);
        setSavedCardLogo(
          saved?.customization.type === "nfc_card" &&
            saved.customization.data.back_logo_url &&
            saved.customization.data.back_logo_path &&
            saved.customization.data.back_logo_upload_token &&
            saved.customization.data.back_logo_expires_at
            ? {
                url: saved.customization.data.back_logo_url,
                path: saved.customization.data.back_logo_path,
                upload_token: saved.customization.data.back_logo_upload_token,
                expires_at: saved.customization.data.back_logo_expires_at,
              }
            : null,
        );
        setReviewLogo(
          saved?.customization.type === "review" &&
            saved.customization.data.logo_url &&
            saved.customization.data.logo_path &&
            saved.customization.data.logo_upload_token &&
            saved.customization.data.logo_expires_at
            ? {
                url: saved.customization.data.logo_url,
                path: saved.customization.data.logo_path,
                upload_token: saved.customization.data.logo_upload_token,
                expires_at: saved.customization.data.logo_expires_at,
              }
            : null,
        );
        setReviewLogoFile(null);
        if (saved?.customization.type === "nfc_card") {
          setDraft({
            ...createEmptyDraft(),
            ...saved.customization.data,
            logoBackFile: null,
          });
        } else {
          setDraft(createEmptyDraft());
        }
        if (saved?.customization.type === "review") {
          setReviewBusiness(saved.customization.data.business_name);
          setReviewUrl(saved.customization.data.destination_url);
        } else {
          setReviewBusiness("");
          setReviewUrl("");
        }
        setFlipped(false);
      } catch (e) {
        console.error(e);
        if (!mounted) return;
        setLoadError(true);
        setProduct(null);
        setVariant(null);
      } finally {
        if (mounted) {
          setLoadedKey(routeKey);
          setLoading(false);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [vid, slug, routeKey]);
  async function addCustomizedCardToCart() {
    if (!product || !variant || uploading) return;
    setUploading(true);
    try {
      const logo = draft.logoBackFile
        ? await uploadTemporaryLogo(draft.logoBackFile)
        : savedCardLogo;
      addToCart({
        product_id: product.id,
        product_slug: product.slug,
        product_variant_id: variant.id,
        quantity: 1,
        customization: {
          type: "nfc_card",
          data: {
            full_name: draft.full_name,
            company: draft.company,
            font_size_name: draft.font_size_name,
            font_size_company: draft.font_size_company,
            font_color: draft.font_color,
            ...(logo
              ? {
                  back_logo_url: logo.url,
                  back_logo_path: logo.path,
                  back_logo_upload_token: logo.upload_token,
                  back_logo_expires_at: logo.expires_at,
                }
              : {}),
          },
        },
      });
      toast.success("Визитката е добавена в количката.");
      navigate("/cart");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Неуспешно качване или добавяне в количката.",
      );
    } finally {
      setUploading(false);
    }
  }

  async function saveReview() {
    if (!product || !isReview || !reviewBusiness.trim() || uploading) return;
    try {
      const url = new URL(reviewUrl.trim());
      if (url.protocol !== "https:" && url.protocol !== "http:") return;
      setUploading(true);
      const logo = reviewLogoFile
        ? await uploadTemporaryLogo(reviewLogoFile)
        : reviewLogo;
      addToCart({
        product_id: product.id,
        product_slug: product.slug,
        product_variant_id: null,
        quantity: 1,
        customization: {
          type: "review",
          data: {
            business_name: reviewBusiness.trim(),
            destination_url: url.toString(),
            ...(logo
              ? {
                  logo_url: logo.url,
                  logo_path: logo.path,
                  logo_upload_token: logo.upload_token,
                  logo_expires_at: logo.expires_at,
                }
              : {}),
          },
        },
      });
      toast.success("Стойката е добавена в количката.");
      navigate("/cart");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Неуспешно качване или невалиден линк.",
      );
    } finally {
      setUploading(false);
    }
  }
  const frontImg = resolveAssetUrl(variant?.images?.front ?? null);
  const backImg = resolveAssetUrl(variant?.images?.back ?? null);
  const nameText = draft.full_name.trim() || "Вашето име";
  const companyText = draft.company.trim() || "Фирма";
  const textColorClass =
    draft.font_color === "white" ? "text-white" : "text-black";
  const textShadowClass =
    draft.font_color === "white"
      ? "drop-shadow-[0_2px_6px_rgba(0,0,0,0.55)]"
      : "drop-shadow-[0_2px_6px_rgba(255,255,255,0.55)]";
  const variantName = (variant?.name || "").toLowerCase();
  const cardBackground = variantName.includes("white")
    ? "linear-gradient(145deg, #ffffff 0%, #f0f0ec 100%)"
    : variantName.includes("orange")
      ? "linear-gradient(125deg, #ffdc55, #ff914d)"
      : variantName.includes("sky") || variantName.includes("blue")
        ? "linear-gradient(120deg, #7440be, #377ec1 48%, #09d6ad)"
        : variantName.includes("green")
          ? "linear-gradient(120deg, #72d94d, #c8e66c)"
          : variantName.includes("metal")
            ? "linear-gradient(145deg, #d4d4d4, #777777 55%, #b9b9b9)"
            : variantName.includes("black")
              ? "linear-gradient(145deg, #202020, #050505)"
              : "linear-gradient(130deg, #151b1a, #354943)";
  // The fallback is a visual mockup, not a live/scannable customer QR code.
  const frontFace = (
    <div
      className="relative h-full w-full overflow-hidden"
      style={{ background: cardBackground }}
    >
      {frontImg && (
        <img
          src={frontImg}
          alt="Лице на визитката"
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      {!frontImg && (
        <div
          className="absolute left-[4%] top-[6%] rounded-md bg-white p-[1.5%] shadow-sm"
          title="Илюстративен QR символ"
        >
          <QrCode
            className="h-[clamp(42px,5vw,80px)] w-[clamp(42px,5vw,80px)] text-black"
            strokeWidth={2.5}
          />
        </div>
      )}
      {!frontImg && (
        <Radio
          className={`absolute bottom-[12%] right-[5%] h-8 w-8 rotate-90 ${variantName.includes("white") || variantName.includes("orange") || variantName.includes("green") || variantName.includes("metal") ? "text-black" : "text-white"}`}
        />
      )}
      <div className="absolute bottom-[11%] left-[5%] right-[22%] break-words">
        <div
          style={{ fontSize: `${draft.font_size_name}px` }}
          className={`font-extrabold leading-tight ${textColorClass} ${textShadowClass}`}
        >
          {nameText}
        </div>
        <div
          style={{ fontSize: `${draft.font_size_company}px` }}
          className={`mt-1 font-extrabold leading-tight ${textColorClass} ${textShadowClass}`}
        >
          {companyText}
        </div>
      </div>
    </div>
  );
  const backFace = (
    <div
      className="relative h-full w-full overflow-hidden"
      style={{ background: cardBackground }}
    >
      {backImg && (
        <img
          src={backImg}
          alt="Гръб на визитката"
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      <div className="absolute inset-0 flex items-center justify-center">
        {backPreview ? (
          <div className="flex h-[45%] w-[45%] items-center justify-center rounded-xl bg-white/90 p-3 shadow-lg">
            <img
              src={backPreview}
              alt="Качено лого"
              className="h-full w-full object-contain"
            />
          </div>
        ) : !backImg ? (
          <div className="rounded-xl border border-white/30 bg-white/80 px-5 py-3 text-center text-sm font-semibold text-slate-800 shadow-sm">
            Вашето лого
          </div>
        ) : null}
      </div>
    </div>
  );
  if (loading || loadedKey !== routeKey) {
    return <PageLoader />;
  }
  if (loadError) {
    return (
      <div role="alert" className="min-h-screen bg-[#f6fbff]">
        <div className="max-w-6xl mx-auto px-6 py-16">
          <h1 className="text-2xl font-bold text-slate-900">
            Продуктът временно не е достъпен.
          </h1>
          <p className="text-slate-600 mt-2">
            Не успяхме да заредим продукта. Опитай отново.
          </p>
          <Button
            className="mt-6 rounded-2xl"
            onClick={() => setRetryCount((count) => count + 1)}
          >
            Опитай отново
          </Button>
        </div>
      </div>
    );
  }
  if (!product || (!variant && !isReview)) {
    return (
      <div className="min-h-screen bg-[#f6fbff]">
        <div className="max-w-6xl mx-auto px-6 py-16">
          <Link
            to="/products"
            className="inline-flex items-center gap-2 text-sky-700 hover:underline"
          >
            <ArrowLeft size={18} /> Назад към продуктите
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 mt-6">
            Продуктът не е намерен.
          </h1>
          <p className="text-slate-600 mt-2">
            Провери дали адресът съдържа валиден продукт.
          </p>
        </div>
      </div>
    );
  }
  if (isReview && product) {
    return (
      <div className="min-h-screen bg-[#f6fbff] px-6 py-10">
        <div className="mx-auto max-w-3xl space-y-6">
          <Link
            to={`/product/${product.slug}`}
            className="inline-flex items-center gap-2 text-sky-700"
          >
            <ArrowLeft size={18} /> Назад към продукта
          </Link>
          <Card className="rounded-3xl border-slate-200 bg-white p-6 md:p-8">
            <h1 className="text-2xl font-extrabold text-slate-900">
              {product.name}
            </h1>
            <p className="mt-2 text-slate-600">Персонализация на NFC стойка</p>
            <div className="mt-6 space-y-4">
              <label className="block text-sm font-semibold">
                Име на бизнеса
                <Input
                  className="mt-2 h-12 rounded-2xl"
                  value={reviewBusiness}
                  onChange={(e) => setReviewBusiness(e.target.value)}
                  placeholder="Напр. TURITECH"
                />
              </label>
              <label className="block text-sm font-semibold">
                Линк към страницата за отзиви
                <Input
                  className="mt-2 h-12 rounded-2xl"
                  type="url"
                  value={reviewUrl}
                  onChange={(e) => setReviewUrl(e.target.value)}
                  placeholder="https://..."
                />
              </label>
              <label className="block text-sm font-semibold">
                Лого на бизнеса — по избор (до {maxLogoSizeMB} MB)
                <Input
                  className="mt-2"
                  type="file"
                  accept={logoAccept}
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    if (file && !validateLogoSelection(file)) {
                      e.target.value = "";
                      return;
                    }
                    setReviewLogoFile(file);
                  }}
                />
              </label>
              {(reviewLogoFile || reviewLogo) && (
                <div className="text-sm text-slate-600">
                  {reviewLogoFile
                    ? `Избрано лого: ${reviewLogoFile.name}`
                    : "Запазено лого"}
                  <button
                    type="button"
                    className="ml-3 underline"
                    onClick={() => {
                      setReviewLogoFile(null);
                      setReviewLogo(null);
                    }}
                  >
                    Премахни
                  </button>
                </div>
              )}
              <Button
                className="h-12 w-full rounded-2xl"
                onClick={saveReview}
                disabled={
                  uploading ||
                  !reviewBusiness.trim() ||
                  !/^https?:\/\//i.test(reviewUrl.trim())
                }
              >
                {uploading ? "Качване и добавяне…" : "Добави в количката"}
              </Button>
              <p className="text-sm text-slate-500">
                Персонализацията се запазва за този артикул в количката.
              </p>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#f6fbff]">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/2 h-[560px] w-[860px] -translate-x-1/2 rounded-full bg-sky-200/40 blur-3xl" />
        <div className="absolute top-24 right-[-140px] h-[420px] w-[420px] rounded-full bg-emerald-200/35 blur-3xl" />
        <div className="absolute bottom-[-200px] left-[-160px] h-[520px] w-[520px] rounded-full bg-sky-100/60 blur-3xl" />
      </div>
      <div className="relative max-w-6xl mx-auto px-6 py-10">
        <Link
          to={`/product/${product.slug}`}
          className="inline-flex items-center gap-2 text-sky-700 hover:underline"
        >
          <ArrowLeft size={18} /> Назад към продукта
        </Link>
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
          {/* LEFT: preview (flip) */}
          <Card className="rounded-3xl border-slate-200 overflow-hidden bg-white">
            <div className="p-6 md:p-8">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Badge className="rounded-full" variant="secondary">
                    Customize
                  </Badge>
                  <Badge className="rounded-full" variant="outline">
                    {product.name}
                    {variant ? ` — ${variant!.name}` : ""}
                  </Badge>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-2xl"
                  onClick={() => setFlipped((v) => !v)}
                  title="Flip"
                >
                  <Rotate3D size={16} className="mr-2" />
                  Flip
                </Button>
              </div>
              <Separator className="my-6" />
              <div
                className="rounded-3xl border border-slate-200 bg-white p-3 shadow-sm"
                onClick={() => setFlipped((v) => !v)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") setFlipped((v) => !v);
                }}
              >
                <div className="w-full aspect-[85.6/54] rounded-2xl overflow-hidden bg-slate-50">
                  <div className="relative h-full w-full [perspective:1200px]">
                    <div
                      className={[
                        "absolute inset-0 h-full w-full transition-transform duration-500 [transform-style:preserve-3d]",
                        flipped
                          ? "[transform:rotateY(180deg)]"
                          : "[transform:rotateY(0deg)]",
                      ].join(" ")}
                    >
                      <div className="absolute inset-0 h-full w-full [backface-visibility:hidden]">
                        {frontFace}
                      </div>
                      <div className="absolute inset-0 h-full w-full [backface-visibility:hidden] [transform:rotateY(180deg)]">
                        {backFace}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mt-3 text-xs text-slate-500">
                  * Кликни върху картата или “Flip”, за да видиш другата страна.
                </div>
              </div>
            </div>
          </Card>
          {/* RIGHT: controls */}
          <div className="space-y-6">
            <Card className="rounded-3xl border-slate-200 p-6 md:p-8 bg-white">
              <h2 className="text-xl font-extrabold text-slate-900">
                Персонализация
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Име/фирма, цвят и размер. Логото (задна) е по избор.
              </p>
              <Separator className="my-6" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="text-sm font-semibold mb-2">Име</div>
                  <Input
                    className="rounded-2xl h-12"
                    value={draft.full_name}
                    onChange={(e) =>
                      setDraft((s) => ({ ...s, full_name: e.target.value }))
                    }
                    placeholder="Напр. Ivan Ivanov"
                  />
                </div>
                <div>
                  <div className="text-sm font-semibold mb-2">Фирма</div>
                  <Input
                    className="rounded-2xl h-12"
                    value={draft.company}
                    onChange={(e) =>
                      setDraft((s) => ({ ...s, company: e.target.value }))
                    }
                    placeholder="Напр. TuriTech"
                  />
                </div>
              </div>
              <div className="mt-5 rounded-2xl border border-slate-200 p-4">
                <div className="text-sm font-semibold text-slate-900">
                  Цвят на текста
                </div>
                <div className="mt-3 flex flex-wrap gap-4">
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="radio"
                      name="font_color"
                      checked={draft.font_color === "white"}
                      onChange={() =>
                        setDraft((s) => ({ ...s, font_color: "white" }))
                      }
                    />
                    Бял
                  </label>
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="radio"
                      name="font_color"
                      checked={draft.font_color === "black"}
                      onChange={() =>
                        setDraft((s) => ({ ...s, font_color: "black" }))
                      }
                    />
                    Черен
                  </label>
                </div>
              </div>
              <div className="mt-5 rounded-2xl border border-slate-200 p-4">
                <div className="text-sm font-semibold text-slate-900">
                  Размер на шрифта
                </div>
                <div className="mt-3 text-sm text-slate-600">
                  Име: {draft.font_size_name}px
                </div>
                <div className="mt-3">
                  <Slider
                    value={[draft.font_size_name]}
                    min={10}
                    max={38}
                    step={1}
                    onValueChange={(v) =>
                      setDraft((s) => ({ ...s, font_size_name: v[0] }))
                    }
                  />
                </div>
                <div className="mt-5 text-sm text-slate-600">
                  Фирма: {draft.font_size_company}px
                </div>
                <div className="mt-3">
                  <Slider
                    value={[draft.font_size_company]}
                    min={10}
                    max={34}
                    step={1}
                    onValueChange={(v) =>
                      setDraft((s) => ({ ...s, font_size_company: v[0] }))
                    }
                  />
                </div>
              </div>
              <div className="mt-5 rounded-2xl border border-slate-200 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      Лого (задна) — по избор
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      PNG с прозрачен фон е най-добре. (до {maxLogoSizeMB} MB)
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                    <Upload size={16} />
                    <span className="underline">Качи</span>
                    <input
                      type="file"
                      className="hidden"
                      accept={logoAccept}
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;
                        if (!file) {
                          setDraft((s) => ({ ...s, logoBackFile: null }));
                          return;
                        }
                        if (!validateLogoSelection(file)) {
                          e.target.value = "";
                          return;
                        }
                        setSavedCardLogo(null);
                        setDraft((s) => ({ ...s, logoBackFile: file }));
                      }}
                    />
                  </label>
                </div>
                <div className="mt-4 rounded-2xl overflow-hidden border border-slate-200 bg-slate-50">
                  <div className="aspect-[85.6/54] w-full flex items-center justify-center">
                    {backPreview ? (
                      <img
                        src={backPreview}
                        alt="logo-back"
                        className="h-full w-full object-contain p-6"
                      />
                    ) : (
                      <div className="text-sm text-slate-500">
                        Няма качено лого
                      </div>
                    )}
                  </div>
                </div>
                {draft.logoBackFile && (
                  <div className="mt-2 text-xs text-slate-500">
                    Файл:{" "}
                    <span className="font-medium text-slate-700">
                      {draft.logoBackFile.name}
                    </span>{" "}
                    <button
                      type="button"
                      className="ml-2 underline"
                      onClick={() => {
                        setDraft((s) => ({ ...s, logoBackFile: null }));
                        setSavedCardLogo(null);
                      }}
                    >
                      Премахни
                    </button>
                  </div>
                )}
              </div>
              <Separator className="my-6" />
              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  className="rounded-2xl h-12 text-base w-full"
                  onClick={addCustomizedCardToCart}
                  disabled={uploading}
                >
                  {uploading ? "Качване и добавяне…" : "Добави в количката"}
                </Button>
                <Button
                  variant="outline"
                  className="rounded-2xl h-12 text-base w-full"
                  onClick={() => navigate(`/product/${product.slug}`)}
                >
                  Назад
                </Button>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};
export default ProductCustomizePage;
