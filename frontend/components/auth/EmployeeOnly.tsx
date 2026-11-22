"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { getCurrentAccount } from "@/services/authService";

export default function EmployeeOnly({ children }: { children: React.ReactNode }) {
    const [authorized, setAuthorized] = useState(false);
    const [checking, setChecking] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        getCurrentAccount()
            .then((account) => setAuthorized(account?.role === "nhan_vien"))
            .catch((requestError: unknown) => {
                setAuthorized(false);
                setError(
                    requestError instanceof Error
                        ? requestError.message
                        : "Không thể xác thực phiên đăng nhập."
                );
            })
            .finally(() => setChecking(false));
    }, []);

    if (checking) {
        return (
            <div className="mx-auto max-w-7xl px-6 py-20 text-center text-gray-600">
                Đang xác thực tài khoản nhân viên...
            </div>
        );
    }

    if (!authorized) {
        return (
            <div className="mx-auto max-w-2xl px-6 py-24 text-center">
                <h1 className="text-2xl font-bold text-gray-900">Cần đăng nhập nhân viên</h1>
                <p className="mt-3 text-gray-600">
                    {error || "Trang quản lý chỉ dành cho tài khoản nhân viên."}
                </p>
                <Link
                    href="/employee/login"
                    className="mt-6 inline-flex rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
                >
                    Đăng nhập quản lý
                </Link>
            </div>
        );
    }

    return children;
}
