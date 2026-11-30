export interface OrderItem {
    MaSP: number;
    TenSanPham: string;
    DonGia: number;
    SoLuong: number;
    ThanhTien: number;
    AnhChinh: string | null;
    TenMau?: string | null;
}

export interface Order {
    MaDH: number;
    MaKH: number;
    HoTenNguoiNhan: string;
    SDTNguoiNhan: string;
    EmailNguoiNhan: string | null;
    DiaChiGiaoHang: string;
    PhuongThucVanChuyen: "TieuChuan" | "HoaToc";
    PhiVanChuyen: number;
    PhuongThucThanhToan: "COD" | "ChuyenKhoan";
    TrangThaiThanhToan: "ChuaThanhToan" | "DaThanhToan" | "HoanTien";
    TrangThai: "ChoXuLy" | "DaDuyet" | "DangGiao" | "HoanThanh" | "DaHuy";
    GhiChu: string | null;
    TamTinh: number;
    TongTien: number;
    NgayDat: string;
    TenKhachHang?: string;
    SDTKhachHang?: string;
    EmailKhachHang?: string;
    Items?: OrderItem[];
    GhnShipment?: {
        OrderCode: string;
        TrangThaiGHN: string | null;
        DuLieuJSON?: unknown;
    } | null;
}

export interface GhnProvince {
    ProvinceID: number;
    ProvinceName: string;
}

export interface GhnDistrict {
    DistrictID: number;
    DistrictName: string;
}

export interface GhnWard {
    WardCode: string;
    WardName: string;
}

export interface CheckoutData {
    fullName: string;
    phone: string;
    email: string;
    address: string;
    note: string;
    shippingMethod: "TieuChuan" | "HoaToc";
    paymentMethod: "COD" | "ChuyenKhoan";
    productIds: number[];
}

export interface PayosPaymentLink {
    orderCode: number;
    paymentLinkId: string;
    checkoutUrl: string;
    qrCode: string;
    amount: number;
    expiresAt?: number;
}

export interface CheckoutResult {
    order: Order | null;
    paymentLink: PayosPaymentLink | null;
    paymentId?: number;
}

export interface PayosPendingStatus {
    paymentId: number;
    orderCode: number | null;
    amount: number;
    status: "ChoThanhToan" | "DaThanhToan" | "DaHuy";
    orderId: number | null;
}

interface ApiResponse<T> {
    success: boolean;
    message?: string;
    data?: T;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

async function request<T>(path: string, options: RequestInit = {}, prefix = "/api/orders"): Promise<ApiResponse<T>> {
    const response = await fetch(`${API_URL}${prefix}${path}`, {
        ...options,
        credentials: "include",
        headers: { "Content-Type": "application/json", ...options.headers },
    });
    const result = await response.json() as ApiResponse<T>;
    if (!response.ok) throw new Error(result.message || "Yêu cầu không thành công.");
    return result;
}

function normalizeOrder(order: Order): Order {
    return {
        ...order,
        MaDH: Number(order.MaDH),
        MaKH: Number(order.MaKH),
        PhiVanChuyen: Number(order.PhiVanChuyen),
        TamTinh: Number(order.TamTinh),
        TongTien: Number(order.TongTien),
        Items: order.Items?.map((item) => ({
            ...item,
            MaSP: Number(item.MaSP),
            DonGia: Number(item.DonGia),
            SoLuong: Number(item.SoLuong),
            ThanhTien: Number(item.ThanhTien),
            AnhChinh: item.AnhChinh?.startsWith("/api/products/")
                ? `${API_URL.replace(/\/$/, "")}${item.AnhChinh}`
                : item.AnhChinh,
        })),
    };
}

export async function checkout(data: CheckoutData): Promise<CheckoutResult> {
    const result = await request<{ order: Order | null; paymentLink: PayosPaymentLink | null; paymentId?: number }>("/checkout", {
        method: "POST",
        body: JSON.stringify(data),
    });
    if (!result.data) throw new Error("Máy chủ không trả về dữ liệu thanh toán.");
    return {
        order: result.data.order ? normalizeOrder(result.data.order) : null,
        paymentLink: result.data.paymentLink,
        paymentId: result.data.paymentId,
    };
}

export async function getCustomerOrders(): Promise<Order[]> {
    const result = await request<{ items: Order[] }>("/customer");
    if (!Array.isArray(result.data?.items)) throw new Error("Dữ liệu đơn hàng không hợp lệ.");
    return result.data.items.map(normalizeOrder);
}

export async function getCustomerOrder(orderId: number): Promise<Order> {
    const result = await request<{ order: Order }>(`/customer/${orderId}`);
    if (!result.data?.order) throw new Error("Không tìm thấy đơn hàng.");
    return normalizeOrder(result.data.order);
}

export async function cancelCustomerOrder(orderId: number): Promise<Order> {
    const result = await request<{ order: Order }>(`/customer/${orderId}/cancel`, {
        method: "PATCH",
    });
    if (!result.data?.order) throw new Error("Không nhận được đơn hàng sau khi hủy.");
    return normalizeOrder(result.data.order);
}

export async function deleteCustomerOrder(orderId: number): Promise<void> {
    await request(`/customer/${orderId}`, { method: "DELETE" });
}

export async function deleteAdminOrder(orderId: number): Promise<void> {
    await request(`/admin/${orderId}`, { method: "DELETE" });
}

export async function getPayosPendingStatus(paymentId: number): Promise<PayosPendingStatus> {
    const result = await request<PayosPendingStatus>(`/payment/payos/pending/${paymentId}/status`);
    if (!result.data) throw new Error("Không kiểm tra được trạng thái thanh toán.");
    return result.data;
}

export async function cancelPayosPending(paymentId: number): Promise<void> {
    await request(`/payment/payos/pending/${paymentId}/cancel`, { method: "PATCH" });
}

export async function getAdminOrders(filters: { status?: string; payment?: string; search?: string } = {}): Promise<Order[]> {
    const params = new URLSearchParams();
    if (filters.status) params.set("status", filters.status);
    if (filters.payment) params.set("payment", filters.payment);
    if (filters.search) params.set("search", filters.search);
    const query = params.size ? `?${params.toString()}` : "";
    const result = await request<{ items: Order[] }>(`/admin${query}`);
    if (!Array.isArray(result.data?.items)) throw new Error("Dữ liệu đơn hàng không hợp lệ.");
    return result.data.items.map(normalizeOrder);
}

export async function getAdminOrder(orderId: number): Promise<Order> {
    const result = await request<{ order: Order }>(`/admin/${orderId}`);
    if (!result.data?.order) throw new Error("Không tìm thấy đơn hàng.");
    return normalizeOrder(result.data.order);
}

export async function updateAdminOrderStatus(
    orderId: number,
    status: Order["TrangThai"],
    paymentStatus: Order["TrangThaiThanhToan"],
): Promise<void> {
    await request(`/admin/${orderId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status, paymentStatus }),
    });
}

export async function getGhnProvinces(): Promise<GhnProvince[]> {
    const result = await request<GhnProvince[]>("/shipping/ghn/provinces");
    return result.data || [];
}

export async function getGhnDistricts(provinceId: number): Promise<GhnDistrict[]> {
    const result = await request<GhnDistrict[]>(`/shipping/ghn/districts/${provinceId}`);
    return result.data || [];
}

export async function getGhnWards(districtId: number): Promise<GhnWard[]> {
    const result = await request<GhnWard[]>(`/shipping/ghn/wards/${districtId}`);
    return result.data || [];
}

export async function createGhnShippingOrder(
    orderId: number,
    payload: { toDistrictId: number; toWardCode: string; weight: number; insuranceValue: number; requiredNote: string },
): Promise<{ orderCode: string }> {
    const result = await request<{ orderCode: string }>(`/shipping/ghn/create/${orderId}`, {
        method: "POST",
        body: JSON.stringify(payload),
    });
    if (!result.data) throw new Error("GHN không trả về mã vận đơn.");
    return result.data;
}
