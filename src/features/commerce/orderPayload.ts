import type { CreateOrderPayload } from "@/api/orders";
import type { CartItem } from "./cart";

function orderCustomization(item: CartItem): string | null {
  const c = item.customization;

  if (c.type === "none") return null;

  if (c.type === "review") {
    return JSON.stringify({
      business_name: c.data.business_name,
      destination_url: c.data.destination_url,
      ...(c.data.logo_url
        ? { logo_url: c.data.logo_url }
        : {}),
      ...(c.data.logo_path
        ? { logo_path: c.data.logo_path }
        : {}),
      ...(c.data.logo_upload_token
        ? { logo_upload_token: c.data.logo_upload_token }
        : {}),
    });
  }

  return JSON.stringify({
    personName: c.data.full_name,
    companyName: c.data.company,
    fontSizeName: c.data.font_size_name,
    fontSizeCompany: c.data.font_size_company,
    fontColor: c.data.font_color,
    ...(c.data.back_logo_url
      ? { backLogoUrl: c.data.back_logo_url }
      : {}),
    ...(c.data.back_logo_path
      ? { backLogoPath: c.data.back_logo_path }
      : {}),
    ...(c.data.back_logo_upload_token
      ? { backLogoUploadToken: c.data.back_logo_upload_token }
      : {}),
  });
}

export function toOrderItemsPayload(
  items: CartItem[],
): CreateOrderPayload["items"] {
  return items.map((item) => ({
    product_id: item.product_id,
    ...(item.product_variant_id !== null
      ? { product_variant_id: item.product_variant_id }
      : {}),
    quantity: item.quantity,
    customization: orderCustomization(item),
  }));
}