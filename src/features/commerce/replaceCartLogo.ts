import { getCart, updateCartCustomization } from "./cart";
import { uploadTemporaryLogo } from "./uploadTemporaryLogo";

export async function replaceCartLogo(
    id: string,
    file: File,
): Promise<void> {
    const logo = await uploadTemporaryLogo(file);

    const current = getCart().find(
        (item) => item.cart_item_id === id,
    );

    if (!current) return;

    const c = current.customization;

    if (c.type === "nfc_card") {
        updateCartCustomization(id, {
            type: "nfc_card",
            data: {
                ...c.data,
                back_logo_url: logo.url,
                back_logo_path: logo.path,
                back_logo_upload_token: logo.upload_token,
                back_logo_expires_at: logo.expires_at,
            },
        });
    } else if (c.type === "review") {
        updateCartCustomization(id, {
            type: "review",
            data: {
                ...c.data,
                logo_url: logo.url,
                logo_path: logo.path,
                logo_upload_token: logo.upload_token,
                logo_expires_at: logo.expires_at,
            },
        });
    }
}