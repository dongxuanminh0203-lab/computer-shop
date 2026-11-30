export interface CartItem {
    MaSP: number;
    TenSP: string;
    GiaBan: number;
    AnhChinh: string | null;
    SoLuong: number;
    SoLuongTon: number;
    MaMau?: number | null;
    TenMau?: string | null;
}

export class CartApiError extends Error {
    constructor(
        message: string,
        public readonly status: number,
    ) {
        super(message);
        this.name = "CartApiError";
    }
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
export const CART_UPDATED_EVENT = "cptstore:cart-updated";

interface CartResponse {
    success: boolean;
    message?: string;
    data?: { items: CartItem[] };
}

function resolveImageUrl(image: string | null): string | null {
    if (!image || !image.startsWith("/api/products/")) {
        return image;
    }

    return `${API_URL.replace(/\/$/, "")}${image}`;
}

async function requestCart(
    path: string,
    options: RequestInit = {},
): Promise<CartItem[]> {
    const response = await fetch(`${API_URL}/api/cart${path}`, {
        ...options,
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
            ...options.headers,
        },
    });
    const result = await response.json() as CartResponse;

    if (!response.ok) {
        throw new CartApiError(
            result.message || "Không thể cập nhật giỏ hàng.",
            response.status,
        );
    }

    if (!Array.isArray(result.data?.items)) {
        throw new Error("Dữ liệu giỏ hàng từ máy chủ không hợp lệ.");
    }

    return result.data.items.map((item) => ({
        ...item,
        MaSP: Number(item.MaSP),
        GiaBan: Number(item.GiaBan),
        SoLuong: Number(item.SoLuong),
        SoLuongTon: Number(item.SoLuongTon),
        MaMau: item.MaMau == null ? null : Number(item.MaMau),
        AnhChinh: resolveImageUrl(item.AnhChinh),
    }));
}

export function getCart(): Promise<CartItem[]> {
    return requestCart("/");
}

async function updateCart(
    path: string,
    options: RequestInit,
): Promise<CartItem[]> {
    const items = await requestCart(path, options);
    notifyCartUpdated(items);
    return items;
}

export function addCartItem(
    MaSP: number,
    SoLuong: number,
    MaMau?: number,
): Promise<CartItem[]> {
    return updateCart("/items", {
        method: "POST",
        body: JSON.stringify({ MaSP, SoLuong, MaMau }),
    });
}

export function updateCartItem(
    productId: number,
    SoLuong: number,
): Promise<CartItem[]> {
    return updateCart(`/items/${productId}`, {
        method: "PATCH",
        body: JSON.stringify({ SoLuong }),
    });
}

export function removeCartItem(productId: number): Promise<CartItem[]> {
    return updateCart(`/items/${productId}`, { method: "DELETE" });
}

export function clearCart(): Promise<CartItem[]> {
    return updateCart("/", { method: "DELETE" });
}

export function notifyCartUpdated(items: CartItem[]): void {
    window.dispatchEvent(new CustomEvent<CartItem[]>(CART_UPDATED_EVENT, {
        detail: items,
    }));
}
