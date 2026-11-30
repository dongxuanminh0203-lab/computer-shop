export interface Brand {
    MaHang: number;
    TenHang: string;
    Logo: string | null;
}

export interface Category {
    MaDM: number;
    MaHang: number;
    TenDM: string;
    MoTa: string | null;
    TenHang: string;
}

export interface ProductColorOption {
    MaMau?: number;
    MaSP?: number;
    TenMau: string;
    GiaBan: number;
    Anh: string | null;
}

export interface Product {
    MaSP: number;
    MaSKU: string;
    MaHang: number;
    MaDM: number;

    TenSP: string;
    MoTa: string | null;

    GiaNhap: number;
    GiaBan: number;
    GiaCu: number | null;

    SoLuongTon: number;
    BaoHanh: number | null;

    TrangThai: string;
    NgayTao: string;

    TenHang: string;
    TenDM: string;

    AnhChinh: string | null;
    DanhSachAnh?: string[];
    MauSac?: ProductColorOption[];
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

function resolveImageUrl(image: string | null): string | null {
    if (!image || !image.startsWith("/api/products/")) {
        return image;
    }

    return `${API_URL.replace(/\/$/, "")}${image}`;
}

function resolveProductImages(product: Product): Product {
    return {
        ...product,
        AnhChinh: resolveImageUrl(product.AnhChinh),
        DanhSachAnh: product.DanhSachAnh?.map((image) =>
            resolveImageUrl(image) ?? image,
        ),
        MauSac: product.MauSac?.map((option) => ({
            ...option,
            MaMau: option.MaMau === undefined ? undefined : Number(option.MaMau),
            GiaBan: Number(option.GiaBan),
            Anh: resolveImageUrl(option.Anh),
        })),
    };
}

export interface ProductInput {
    MaSKU: string;
    MaHang: number;
    MaDM: number;
    TenSP: string;
    MoTa: string;
    GiaNhap?: number;
    GiaBan: number;
    GiaCu: number | null;
    BaoHanh: number;
    DuongDanAnh: string;
    DanhSachAnh: string[];
    MauSac: ProductColorOption[];
}

export async function getProducts(): Promise<Product[]> {
    const response = await fetch(`${API_URL}/api/products`, {
        cache: "no-store",
    });

    if (!response.ok) {
        throw new Error("Không thể lấy danh sách sản phẩm");
    }

    const result = await response.json();

    return result.data.map(resolveProductImages);
}

export async function getProductById(id: string): Promise<Product | null> {
    const productId = Number(id);
    if (!Number.isSafeInteger(productId) || productId < 1) {
        return null;
    }

    const response = await fetch(`${API_URL}/api/products/${productId}`, {
        cache: "no-store",
    });

    if (response.status === 404) {
        return null;
    }

    if (!response.ok) {
        throw new Error("Không thể lấy thông tin sản phẩm");
    }

    const result: { data: Product } = await response.json();
    return resolveProductImages(result.data);
}

export async function getBrands(): Promise<Brand[]> {
    const response = await fetch(`${API_URL}/api/home`, {
        cache: "no-store",
    });

    if (!response.ok) {
        throw new Error("Không thể lấy danh sách hãng");
    }

    const result = await response.json();

    return result.data.brands;
}

export async function createBrand(name: string): Promise<{
    brand: Brand;
    categories: Category[];
    message: string;
}> {
    const response = await fetch(`${API_URL}/api/home/brands`, {
        method: "POST",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ TenHang: name }),
    });
    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Không thể thêm hãng");
    }

    return {
        brand: result.data.brand,
        categories: result.data.categories,
        message: result.message,
    };
}

export async function updateBrand(
    id: number,
    name: string,
): Promise<{ data: Brand; message: string }> {
    const response = await fetch(`${API_URL}/api/home/brands/${id}`, {
        method: "PUT",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ TenHang: name }),
    });
    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Không thể cập nhật hãng");
    }

    return result;
}

export async function deleteBrand(id: number): Promise<string> {
    const response = await fetch(`${API_URL}/api/home/brands/${id}`, {
        method: "DELETE",
        credentials: "include",
    });
    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Không thể xóa hãng");
    }

    return result.message;
}

export async function getCategories(
    maHang?: number
): Promise<Category[]> {
    const url = maHang
        ? `${API_URL}/api/categories?MaHang=${maHang}`
        : `${API_URL}/api/categories`;

    const response = await fetch(url, {
        cache: "no-store",
    });

    if (!response.ok) {
        throw new Error("Không thể lấy danh mục");
    }

    const result = await response.json();

    return result.data;
}

export interface CategoryInput {
    MaHang: number;
    TenDM: string;
    MoTa: string;
}

export async function createCategory(
    data: CategoryInput,
): Promise<{ data: Category; message: string }> {
    const response = await fetch(`${API_URL}/api/categories`, {
        method: "POST",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
    });
    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Không thể thêm danh mục");
    }

    return result;
}

export async function updateCategory(
    id: number,
    data: CategoryInput,
): Promise<{ data: Category; message: string }> {
    const response = await fetch(`${API_URL}/api/categories/${id}`, {
        method: "PUT",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
    });
    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Không thể cập nhật danh mục");
    }

    return result;
}

export async function deleteCategory(id: number): Promise<string> {
    const response = await fetch(`${API_URL}/api/categories/${id}`, {
        method: "DELETE",
        credentials: "include",
    });
    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Không thể xóa danh mục");
    }

    return result.message;
}

function createProductFormData(
    data: ProductInput,
    files: File[],
): FormData {
    const formData = new FormData();
    const apiOrigin = API_URL.replace(/\/$/, "");
    const payload = {
        ...data,
        MauSac: data.MauSac.map((option) => ({
            ...option,
            Anh: option.Anh?.startsWith(`${apiOrigin}/api/products/`)
                ? option.Anh.slice(apiOrigin.length)
                : option.Anh,
        })),
    };
    formData.append("product", JSON.stringify(payload));
    files.forEach((file) => formData.append("images", file));
    return formData;
}

export async function createProduct(
    data: ProductInput,
    files: File[] = [],
) {
    const response = await fetch(`${API_URL}/api/products`, {
        method: "POST",
        credentials: "include",
        body: createProductFormData(data, files),
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(
            result.message || "Không thể thêm sản phẩm"
        );
    }

    return result;
}

export async function updateProduct(
    id: number,
    data: ProductInput,
    files: File[] = [],
) {
    const response = await fetch(`${API_URL}/api/products/${id}`, {
        method: "PUT",
        credentials: "include",
        body: createProductFormData(data, files),
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Không thể cập nhật sản phẩm");
    }

    return {
        ...result,
        data: resolveProductImages(result.data as Product),
    } as { message: string; data: Product };
}

export async function updateInventory(
    id: number,
    data: { SoLuongTon: number; TrangThai: "ConHang" | "SapHet" | "NgungBan" },
): Promise<string> {
    const response = await fetch(`${API_URL}/api/products/${id}/inventory`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
    });
    const result = await response.json();
    if (!response.ok) {
        throw new Error(result.message || "Không thể cập nhật kho hàng");
    }
    return result.message;
}

export async function deleteProduct(id: number): Promise<string> {
    const response = await fetch(`${API_URL}/api/products/${id}`, {
        method: "DELETE",
        credentials: "include",
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Không thể xóa sản phẩm");
    }

    return result.message;
}