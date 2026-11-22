const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export interface ProductReview {
    MaDG: number;
    SoSao: number;
    NoiDung: string | null;
    NgayTao: string;
    NgayCapNhat: string;
    TenKhachHang?: string;
}

export interface ProductReviewSummary {
    SoLuong: number;
    DiemTrungBinh: number;
    NamSao: number;
    BonSao: number;
    BaSao: number;
    HaiSao: number;
    MotSao: number;
}

interface ApiResponse<T> {
    success: boolean;
    message?: string;
    data: T;
}

async function request<T>(
    path: string,
    options: RequestInit = {},
): Promise<ApiResponse<T>> {
    const response = await fetch(`${API_URL}/api/products${path}`, {
        ...options,
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
            ...options.headers,
        },
    });
    const result = await response.json() as ApiResponse<T>;

    if (!response.ok) {
        throw new Error(result.message || "Không thể tải đánh giá.");
    }

    return result;
}

export async function getProductReviews(productId: number) {
    const result = await request<{
        summary: ProductReviewSummary;
        reviews: ProductReview[];
    }>(`/${productId}/reviews`, { method: "GET" });
    return result.data;
}

export async function getMyProductReview(productId: number) {
    const result = await request<ProductReview | null>(
        `/${productId}/reviews/mine`,
        { method: "GET" },
    );
    return result.data;
}

export async function saveProductReview(
    productId: number,
    data: { SoSao: number; NoiDung: string },
) {
    const result = await request<ProductReview>(
        `/${productId}/reviews`,
        {
            method: "POST",
            body: JSON.stringify(data),
        },
    );
    return result;
}
