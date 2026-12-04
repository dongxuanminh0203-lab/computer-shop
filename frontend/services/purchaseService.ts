export interface Supplier {
    MaNCC: number;
    TenNCC: string;
    SDT: string | null;
    DiaChi: string | null;
}

export interface PurchaseItem {
    MaSP: number;
    MaSKU: string;
    TenSP: string;
    SoLuong: number;
    GiaNhap: number;
}

export interface PurchaseReceipt {
    MaPN: number;
    MaNCC: number;
    MaNV: number;
    NgayNhap: string;
    TongTien: number;
    GhiChu: string | null;
    TenNCC: string;
    TenNhanVien: string;
    Items?: PurchaseItem[];
    SoMatHang?: number;
    TongSoLuong?: number;
}

export interface PurchaseItemInput {
    MaSP: number;
    SoLuong: number;
    GiaNhap: number;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const response = await fetch(`${API_URL}/api/purchases${path}`, {
        ...options,
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
            ...options.headers,
        },
    });
    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Yêu cầu không thành công.");
    }

    return result.data as T;
}

export function getPurchaseSuppliers(): Promise<Supplier[]> {
    return request<Supplier[]>("/suppliers", { cache: "no-store" });
}

export function createPurchaseSupplier(data: {
    TenNCC: string;
    SDT: string;
    DiaChi: string;
}): Promise<Supplier> {
    return request<Supplier>("/suppliers", {
        method: "POST",
        body: JSON.stringify(data),
    });
}

export function updatePurchaseSupplier(
    id: number,
    data: { TenNCC: string; SDT: string; DiaChi: string },
): Promise<Supplier> {
    return request<Supplier>(`/suppliers/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
    });
}

export async function deletePurchaseSupplier(id: number): Promise<void> {
    await request<never>(`/suppliers/${id}`, { method: "DELETE" });
}

export async function getPurchaseReceipts(): Promise<PurchaseReceipt[]> {
    const receipts = await request<PurchaseReceipt[]>("/", { cache: "no-store" });
    return receipts.map(normalizePurchaseReceipt);
}

export async function getPurchaseReceipt(id: number): Promise<PurchaseReceipt> {
    const receipt = await request<PurchaseReceipt>(`/${id}`, { cache: "no-store" });
    return normalizePurchaseReceipt(receipt);
}

export function createPurchaseReceipt(data: {
    MaNCC: number;
    GhiChu: string;
    items: PurchaseItemInput[];
}): Promise<{ MaPN: number }> {
    return request<{ MaPN: number }>("/", {
        method: "POST",
        body: JSON.stringify(data),
    });
}

export function normalizePurchaseReceipt(receipt: PurchaseReceipt): PurchaseReceipt {
    return {
        ...receipt,
        MaPN: Number(receipt.MaPN),
        MaNCC: Number(receipt.MaNCC),
        MaNV: Number(receipt.MaNV),
        TongTien: Number(receipt.TongTien),
        Items: receipt.Items?.map((item) => ({
            ...item,
            MaSP: Number(item.MaSP),
            SoLuong: Number(item.SoLuong),
            GiaNhap: Number(item.GiaNhap),
        })),
    };
}
