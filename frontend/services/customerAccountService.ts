export interface CustomerAddress {
    MaDC: number;
    HoTenNguoiNhan: string;
    SoDienThoai: string;
    DiaChi: string;
    MacDinh: boolean;
}

export interface FavoriteProduct {
    MaSP: number;
    MaSKU: string;
    TenSP: string;
    GiaBan: number;
    SoLuongTon: number;
    AnhChinh: string | null;
}

interface ApiResponse<T> {
    success: boolean;
    message?: string;
    data?: T;
}

export class CustomerAccountApiError extends Error {
    constructor(message: string, public readonly status: number) {
        super(message);
        this.name = "CustomerAccountApiError";
    }
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

async function request<T>(
    path: string,
    options: RequestInit = {},
): Promise<ApiResponse<T>> {
    const response = await fetch(`${API_URL}/api/customer${path}`, {
        ...options,
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
            ...options.headers,
        },
    });
    const result = await response.json() as ApiResponse<T>;

    if (!response.ok) {
        throw new CustomerAccountApiError(
            result.message || "Yêu cầu không thành công.",
            response.status,
        );
    }

    return result;
}

export async function getCustomerAddresses(): Promise<CustomerAddress[]> {
    const result = await request<{ items: CustomerAddress[] }>("/addresses");
    if (!Array.isArray(result.data?.items)) {
        throw new Error("Dữ liệu sổ địa chỉ từ máy chủ không hợp lệ.");
    }
    return result.data.items;
}

export async function saveCustomerAddress(
    address: Omit<CustomerAddress, "MaDC" | "MacDinh"> & { MacDinh: boolean },
    addressId?: number,
): Promise<CustomerAddress[]> {
    const result = await request<{ items: CustomerAddress[] }>(
        addressId ? `/addresses/${addressId}` : "/addresses",
        {
            method: addressId ? "PATCH" : "POST",
            body: JSON.stringify({
                recipientName: address.HoTenNguoiNhan,
                phone: address.SoDienThoai,
                address: address.DiaChi,
                isDefault: address.MacDinh,
            }),
        },
    );
    if (!Array.isArray(result.data?.items)) {
        throw new Error("Dữ liệu sổ địa chỉ từ máy chủ không hợp lệ.");
    }
    return result.data.items;
}

export async function deleteCustomerAddress(addressId: number): Promise<CustomerAddress[]> {
    const result = await request<{ items: CustomerAddress[] }>(
        `/addresses/${addressId}`,
        { method: "DELETE" },
    );
    if (!Array.isArray(result.data?.items)) {
        throw new Error("Dữ liệu sổ địa chỉ từ máy chủ không hợp lệ.");
    }
    return result.data.items;
}

export async function getFavoriteProducts(): Promise<FavoriteProduct[]> {
    const result = await request<{ items: FavoriteProduct[] }>("/favorites");
    if (!Array.isArray(result.data?.items)) {
        throw new Error("Dữ liệu sản phẩm yêu thích từ máy chủ không hợp lệ.");
    }
    return result.data.items.map((product) => ({
        ...product,
        MaSP: Number(product.MaSP),
        GiaBan: Number(product.GiaBan),
        SoLuongTon: Number(product.SoLuongTon),
        AnhChinh: product.AnhChinh?.startsWith("/api/products/")
            ? `${API_URL.replace(/\/$/, "")}${product.AnhChinh}`
            : product.AnhChinh,
    }));
}

export async function isFavoriteProduct(productId: number): Promise<boolean> {
    const result = await request<{ favorite: boolean }>(`/favorites/${productId}`);
    if (typeof result.data?.favorite !== "boolean") {
        throw new Error("Trạng thái yêu thích từ máy chủ không hợp lệ.");
    }
    return result.data.favorite;
}

export async function addFavoriteProduct(productId: number): Promise<void> {
    await request("/favorites", {
        method: "POST",
        body: JSON.stringify({ MaSP: productId }),
    });
}

export async function removeFavoriteProduct(productId: number): Promise<void> {
    await request(`/favorites/${productId}`, { method: "DELETE" });
}

export async function changeCustomerPassword(data: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
}): Promise<string> {
    const result = await request("/password", {
        method: "POST",
        body: JSON.stringify(data),
    });
    return result.message || "Đã đổi mật khẩu thành công.";
}
