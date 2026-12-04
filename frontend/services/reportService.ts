export type ReportGroupBy = "day" | "month" | "year";

export interface StoreReport {
    summary: {
        orderCount: number;
        revenue: number;
        shippingRevenue: number;
        cancelledOrders: number;
        estimatedProfit: number;
        totalCustomers: number;
        newCustomers: number;
        productCount: number;
        totalStock: number;
        lowStock: number;
        outOfStock: number;
    };
    trend: Array<{ period: string; orderCount: number; revenue: number }>;
    brands: Array<{ brand: string; revenue: number; profit: number; quantity: number }>;
    topProducts: Array<{
        productId: number;
        productName: string;
        brand: string;
        quantity: number;
        revenue: number;
        profit: number;
    }>;
    orderStatuses: Array<{ status: string; count: number }>;
}

interface ApiResponse<T> {
    success: boolean;
    message?: string;
    data?: T;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export async function getStoreReport(filters: {
    startDate: string;
    endDate: string;
    groupBy: ReportGroupBy;
}): Promise<StoreReport> {
    const params = new URLSearchParams(filters);
    const response = await fetch(`${API_URL}/api/reports/store?${params}`, {
        credentials: "include",
        cache: "no-store",
    });
    const result = await response.json() as ApiResponse<StoreReport>;
    if (!response.ok || !result.data) {
        throw new Error(result.message || "Không thể tải báo cáo thống kê.");
    }
    return result.data;
}
