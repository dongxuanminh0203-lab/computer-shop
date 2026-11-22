export interface Brand {
    MaHang: number;
    TenHang: string;
    Logo: string | null;
}

export interface Product {
    MaSP: number;
    MaSKU: string;
    TenSP: string;
    GiaBan: number;
    GiaCu: number | null;
    SoLuongTon: number;
    BaoHanh: number | null;
    TrangThai: string;

    MaHang: number;
    TenHang: string;

    AnhChinh: string | null;
}

export interface HomeData {
    brands: Brand[];
    products: Product[];
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export const getHomeData = async (): Promise<HomeData> => {
    try {
        const response = await fetch("http://localhost:5000/api/home", {
            cache: "no-store",
        });

        if (!response.ok) {
            throw new Error("Không thể lấy dữ liệu trang chủ");
        }

        const result = await response.json();

        return {
            ...result.data,
            products: result.data.products.map((product: Product) => ({
                ...product,
                AnhChinh: product.AnhChinh?.startsWith("/api/products/")
                    ? `${API_URL.replace(/\/$/, "")}${product.AnhChinh}`
                    : product.AnhChinh,
            })),
        };
    } catch (error) {
        console.error("Lỗi gọi API trang chủ:", error);

        return {
            brands: [],
            products: [],
        };
    }
};