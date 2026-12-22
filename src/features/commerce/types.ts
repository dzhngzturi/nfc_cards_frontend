export type PersonalizationType =
    | "none"
    | "nfc_card"
    | "review";

export type NfcCardCustomization = {
    full_name: string;
    company: string;
    font_size_name: number;
    font_size_company: number;
    font_color: "white" | "black";
    back_logo_url?: string;
    back_logo_path?: string;
    back_logo_upload_token?: string;
    back_logo_expires_at?: string;
};

export type ReviewCustomization = {
    business_name: string;
    destination_url: string;
    logo_url?: string;
    logo_path?: string;
    logo_upload_token?: string;
    logo_expires_at?: string;
};

export type ProductCustomization =
    | {
        type: "none";
        data: null;
    }
    | {
        type: "nfc_card";
        data: NfcCardCustomization;
    }
    | {
        type: "review";
        data: ReviewCustomization;
    };

export type OrderDraft = {
    product_id: number;
    product_slug: string;
    product_variant_id: number | null;
    quantity: number;
    customization: ProductCustomization;
};