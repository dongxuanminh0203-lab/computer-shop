"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { getCurrentAccount, logout, type Account } from "@/services/authService";

export default function StaffDashboard() {
    const router = useRouter();
    const [account, setAccount] = useState<Account | null>(null);
    const [checking, setChecking] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        getCurrentAccount()
            .then((current) => {
                if (current?.role === "nhan_vien") {
                    setAccount(current);
                }
            })
            .catch(() => setError("Bạn cần đăng nhập bằng tài khoản nhân viên để tiếp tục."))
            .finally(() => setChecking(false));
    }, []);

    const handleLogout = async () => {
        try {
            await logout();
            router.replace("/employee/login");
            router.refresh();
        } catch (logoutError) {
            setError(
                logoutError instanceof Error
                    ? logoutError.message
                    : "Không thể đăng xuất lúc này."
            );
        }
    };

    if (checking) {
        return <div className="px-6 py-24 text-center text-gray-600">Đang kiểm tra phiên đăng nhập...</div>;
    }

    if (!account) {
        return (
            <div className="mx-auto max-w-xl px-6 py-24 text-center">
                <h1 className="text-2xl font-bold text-gray-900">Khu vực quản lý</h1>
                <p role="alert" className="mt-3 text-gray-600">{error || "Bạn không có quyền truy cập."}</p>
                <Link href="/employee/login" className="mt-6 inline-flex rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700">
                    Đăng nhập quản lý
                </Link>
            </div>
        );
    }

    return (
        <main className="min-h-[70vh] bg-gray-50 px-6 py-12">
            <div className="mx-auto max-w-5xl">
                <div className="flex flex-col justify-between gap-4 rounded-2xl bg-gray-800 p-8 text-white sm:flex-row sm:items-center">
                    <div>
                        <p className="text-sm font-semibold uppercase tracking-wider text-blue-200">CPTStore Admin</p>
                        <h1 className="mt-2 text-3xl font-bold">Xin chào, {account.name}</h1>
                        <p className="mt-2 text-gray-300">Quản lý cửa hàng bằng tài khoản nhân viên.</p>
                    </div>
                    <button type="button" onClick={handleLogout} className="rounded-lg bg-red-600 px-5 py-3 font-semibold text-white hover:bg-red-700">
                        Đăng xuất
                    </button>
                </div>

                {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

                <section className="mt-8 grid gap-5 sm:grid-cols-2">
                    <Link href="/admin/products" className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition hover:border-blue-400 hover:shadow-md">
                        <span className="text-3xl" aria-hidden="true">📦</span>
                        <h2 className="mt-4 text-xl font-bold text-gray-900">Quản lý sản phẩm</h2>
                        <p className="mt-2 text-sm text-gray-600">Xem danh sách và thêm sản phẩm vào cửa hàng.</p>
                    </Link>
                    <Link href="/" className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition hover:border-blue-400 hover:shadow-md">
                        <span className="text-3xl" aria-hidden="true">🛍️</span>
                        <h2 className="mt-4 text-xl font-bold text-gray-900">Xem cửa hàng</h2>
                        <p className="mt-2 text-sm text-gray-600">Quay lại trang bán hàng của CPTStore.</p>
                    </Link>
                </section>
            </div>
        </main>
    );
}
