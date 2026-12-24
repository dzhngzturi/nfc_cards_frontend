import type { AdminProduct, AdminVariant, ProductCategoryOption, ProductInput, VariantInput } from "../../api/adminCatalog";
import { centsToPriceInput, decimalToCents } from "../../utils/money";
import {
  assertCatalogId, assertOrderedIds, buildVariantImages, CatalogValidationError,
  optionalCatalogSlug, requiredCatalogText,
} from "./validation";

export type ProductForm = {
  name: string; slug: string; description: string; price: string;
  type: string; category_id: string; is_active: boolean;
};
export type VariantForm = {
  name: string; slug: string; price: string; is_active: boolean;
  is_custom_design: boolean; front: string; back: string;
};

export const emptyProduct = (): ProductForm => ({
  name: "", slug: "", description: "", price: "", type: "single_card", category_id: "", is_active: true,
});
export const emptyVariant = (): VariantForm => ({
  name: "", slug: "", price: "", is_active: true, is_custom_design: false, front: "", back: "",
});

export function productFormFromServer(product: AdminProduct): ProductForm {
  return {
    name: product.name, slug: product.slug, description: product.description ?? "",
    price: centsToPriceInput(product.price_cents), type: product.type,
    category_id: product.category_id == null ? "" : String(product.category_id), is_active: product.is_active,
  };
}
export function variantFormFromServer(variant: AdminVariant): VariantForm {
  return {
    name: variant.name, slug: variant.slug, price: centsToPriceInput(variant.price_cents),
    is_active: variant.is_active, is_custom_design: variant.is_custom_design,
    front: variant.images?.front ?? "", back: variant.images?.back ?? "",
  };
}

export function buildProductInput(form: ProductForm, categories: readonly ProductCategoryOption[]): ProductInput {
  const category = form.category_id === "" ? null : Number(form.category_id);
  if (category !== null) {
    assertCatalogId(category);
    if (form.category_id !== String(category) || !categories.some(item => item.id === category)) {
      throw new CatalogValidationError("Избери съществуваща категория.");
    }
  }
  const slug = optionalCatalogSlug(form.slug);
  return {
    name: requiredCatalogText(form.name, "име на продукта", 255),
    ...(slug ? { slug } : {}),
    description: form.description.trim() || null, price_cents: decimalToCents(form.price),
    type: requiredCatalogText(form.type, "тип на продукта", 100), category_id: category, is_active: form.is_active,
  };
}

export function buildVariantInput(form: VariantForm, editingId: number | null): VariantInput {
  if (editingId !== null) assertCatalogId(editingId);
  const slug = optionalCatalogSlug(form.slug);
  // StoreProductVariantRequest requires slug; update can omit it.
  if (editingId === null && !slug) throw new CatalogValidationError("Въведи slug на новия вариант.");
  return {
    name: requiredCatalogText(form.name, "име на варианта", 255),
    ...(slug ? { slug } : {}),
    price_cents: decimalToCents(form.price), is_active: form.is_active, is_custom_design: form.is_custom_design,
    images: buildVariantImages(form.front, form.back),
  };
}

type EditorReaders = {
  categories: () => Promise<ProductCategoryOption[]>;
  product: (id: number) => Promise<AdminProduct>;
  variants: (id: number) => Promise<AdminVariant[]>;
};

export async function loadCatalogEditor(productId: number | null, readers: EditorReaders) {
  if (productId === null) return { form: emptyProduct(), categories: await readers.categories(), variants: [] as AdminVariant[] };
  assertCatalogId(productId);
  const [categories, product, variants] = await Promise.all([
    readers.categories(), readers.product(productId), readers.variants(productId),
  ]);
  if (product.id !== productId || variants.some(variant => variant.product_id !== productId)) {
    throw new CatalogValidationError("Получени са данни за друг продукт.");
  }
  if (variants.length) assertOrderedIds(variants.map(variant => variant.id));
  return { categories, form: productFormFromServer(product), variants };
}
