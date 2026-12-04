export type AccountRole = "khach_hang" | "nhan_vien";

export interface Account {
    id: number;
    name: string;
    email: string;
    role: AccountRole;
    staffLevel?: "quan_ly" | "nhan_vien" | null;
    phone: string;
    dateOfBirth: string;
    gender: string;
    status?: "hoat_dong" | "vo_hieu_hoa";
    createdAt?: string;
}

interface ApiResponse<T> {
    success: boolean;
    message?: string;
    data?: T;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

async function request<T>(
    path: string,
    options: RequestInit = {}
): Promise<ApiResponse<T>> {
    const response = await fetch(`${API_URL}/api/auth${path}`, {
        ...options,
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
            ...options.headers,
        },
    });
    const result = await response.json() as ApiResponse<T>;

    if (!response.ok) {
        throw new Error(result.message || "Yêu cầu không thành công.");
    }

    return result;
}

export async function registerCustomer(data: {
    fullName: string;
    email: string;
    phone: string;
    dateOfBirth: string;
    gender: string;
    password: string;
    confirmPassword: string;
    acceptedTerms: boolean;
}) {
    return request<never>("/register", {
        method: "POST",
        body: JSON.stringify(data),
    });
}

export async function login(
    role: AccountRole | "all",
    data: { identifier: string; password: string; rememberMe: boolean }
) {
    const path = role === "all"
        ? "/login"
        : role === "nhan_vien"
            ? "/login/staff"
            : "/login/customer";
    return request<{ account: Account }>(path, {
        method: "POST",
        body: JSON.stringify(data),
    });
}

export async function getCurrentAccount() {
    const result = await request<{ account: Account }>("/me", { method: "GET" });
    return result.data?.account;
}

export async function updateCustomerProfile(data: {
    fullName: string;
    phone: string;
    dateOfBirth: string;
    gender: string;
}) {
    return request<{ account: Account }>("/profile", {
        method: "PATCH",
        body: JSON.stringify(data),
    });
}

export async function logout() {
    return request<never>("/logout", { method: "POST", body: "{}" });
}

export async function getManagedAccounts(
    role: AccountRole,
    search = ""
) {
    const params = new URLSearchParams({ role });
    if (search.trim()) params.set("search", search.trim());
    return request<{ items: Account[] }>(`/admin/accounts?${params}`, {
        method: "GET",
    });
}

export async function createManagedAccount(data: {
    role: AccountRole;
    staffLevel?: "quan_ly" | "nhan_vien";
    fullName: string;
    email: string;
    phone: string;
    dateOfBirth: string;
    gender: string;
    password: string;
}) {
    return request<{ account: Account }>("/admin/accounts", {
        method: "POST",
        body: JSON.stringify(data),
    });
}

export async function updateManagedAccount(
    accountId: number,
    data: {
        role: AccountRole;
        staffLevel?: "quan_ly" | "nhan_vien";
        fullName: string;
        email: string;
        phone: string;
        dateOfBirth: string;
        gender: string;
    }
) {
    return request<{ account: Account }>(`/admin/accounts/${accountId}`, {
        method: "PATCH",
        body: JSON.stringify(data),
    });
}

export async function updateManagedAccountStatus(
    accountId: number,
    role: AccountRole,
    status: "hoat_dong" | "vo_hieu_hoa"
) {
    return request<never>(`/admin/accounts/${accountId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ role, status }),
    });
}

export async function deleteManagedStaff(accountId: number) {
    return request<never>(`/admin/accounts/${accountId}/staff`, {
        method: "DELETE",
    });
}
