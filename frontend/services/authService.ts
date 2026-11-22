export type AccountRole = "khach_hang" | "nhan_vien";

export interface Account {
    id: number;
    name: string;
    email: string;
    role: AccountRole;
    phone: string;
    dateOfBirth: string;
    gender: string;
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
    role: AccountRole,
    data: { identifier: string; password: string; rememberMe: boolean }
) {
    const path = role === "nhan_vien" ? "/login/staff" : "/login/customer";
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
