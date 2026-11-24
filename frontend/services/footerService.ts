export interface FooterLink {
    TieuDe: string;
    DuongDan: string;
}

export interface FooterSettings {
    TenCuaHang: string;
    MoTa: string;
    Email: string;
    DienThoai: string;
    DiaChi: string;
    BanQuyen: string;
    LienKet: FooterLink[];
}

export const defaultFooterSettings: FooterSettings = {
    TenCuaHang: "ComputerShop",
    MoTa: "Website bán máy tính, laptop và phụ kiện công nghệ.",
    Email: "support@computershop.vn",
    DienThoai: "0123 456 789",
    DiaChi: "Việt Nam",
    BanQuyen: "© 2026 ComputerShop. All rights reserved.",
    LienKet: [
        { TieuDe: "Trang chủ", DuongDan: "/" },
        { TieuDe: "Sản phẩm", DuongDan: "/products" },
        { TieuDe: "Giỏ hàng", DuongDan: "/cart" },
        { TieuDe: "Đăng nhập", DuongDan: "/login" },
    ],
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

async function request<T>(options: RequestInit = {}): Promise<T> {
    const response = await fetch(`${API_URL}/api/footer`, {
        ...options,
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
            ...options.headers,
        },
    });
    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Không thể cập nhật nội dung cuối trang.");
    }

    return result.data as T;
}

export function getFooterSettings(): Promise<FooterSettings> {
    return request<FooterSettings>({ cache: "no-store" });
}

export function saveFooterSettings(settings: FooterSettings): Promise<FooterSettings> {
    return request<FooterSettings>({
        method: "PUT",
        body: JSON.stringify(settings),
    });
}
