"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { login, registerCustomer, type AccountRole } from "@/services/authService";

interface AuthFormProps {
    mode: "login" | "register";
    role: AccountRole | "all";
}

const inputClassName =
    "mt-2 w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

export default function AuthForm({ mode, role }: AuthFormProps) {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const isRegister = mode === "register";
    const isStaff = role === "nhan_vien";
    const isUnifiedLogin = !isRegister && role === "all";

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError("");
        setSuccess("");
        setLoading(true);

        const form = event.currentTarget;
        const formData = new FormData(form);

        try {
            if (isRegister) {
                await registerCustomer({
                    fullName: String(formData.get("fullName") || ""),
                    email: String(formData.get("email") || ""),
                    phone: String(formData.get("phone") || ""),
                    dateOfBirth: String(formData.get("dateOfBirth") || ""),
                    gender: String(formData.get("gender") || ""),
                    password: String(formData.get("password") || ""),
                    confirmPassword: String(formData.get("confirmPassword") || ""),
                    acceptedTerms: formData.get("acceptedTerms") === "on",
                });
                setSuccess("Tạo tài khoản thành công. Bạn có thể đăng nhập ngay.");
                form.reset();
                return;
            }

            const result = await login(role, {
                identifier: String(formData.get("identifier") || ""),
                password: String(formData.get("password") || ""),
                rememberMe: formData.get("rememberMe") === "on",
            });
            const account = result.data?.account;
            const staffLandingPage = account?.staffLevel === "quan_ly"
                ? "/admin"
                : "/admin/products";
            router.push(account?.role === "nhan_vien" || isStaff
                ? staffLandingPage
                : "/account");
            router.refresh();
        } catch (requestError) {
            setError(
                requestError instanceof Error
                    ? requestError.message
                    : "Có lỗi xảy ra. Vui lòng thử lại."
            );
        } finally {
            setLoading(false);
        }
    };

    const title = isUnifiedLogin
        ? "Đăng nhập"
        : isStaff
        ? "Đăng nhập quản lý"
        : isRegister
            ? "Tạo tài khoản khách hàng"
            : "Đăng nhập khách hàng";

    return (
        <main className="min-h-[70vh] bg-gray-50 px-4 py-12 sm:px-6">
            <section className="mx-auto max-w-lg overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                <div className={`px-7 py-7 text-white ${isStaff ? "bg-gray-800" : "bg-blue-800"}`}>
                    <p className="text-sm font-semibold uppercase tracking-wider text-blue-200">
                        CPTStore
                    </p>
                    <h1 className="mt-2 text-2xl font-bold">{title}</h1>
                    <p className="mt-2 text-sm text-blue-100">
                        {isUnifiedLogin
                            ? "Dùng email hoặc số điện thoại khách hàng, hoặc email/mã nhân viên. Hệ thống sẽ tự nhận diện tài khoản."
                            : isStaff
                            ? "Dành cho nhân viên được quản lý cấp tài khoản."
                            : "Mua sắm máy tính và thiết bị công nghệ dễ dàng."}
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5 p-7">
                    {isRegister ? (
                        <>
                            <label className="block text-sm font-medium text-gray-700">
                                Họ và tên *
                                <input
                                    name="fullName"
                                    autoComplete="name"
                                    required
                                    maxLength={150}
                                    className={inputClassName}
                                    placeholder="Nguyễn Văn An"
                                />
                            </label>
                            <div className="grid gap-5 sm:grid-cols-2">
                                <label className="block text-sm font-medium text-gray-700">
                                    Email *
                                    <input
                                        name="email"
                                        type="email"
                                        autoComplete="email"
                                        required
                                        maxLength={254}
                                        className={inputClassName}
                                        placeholder="ban@email.com"
                                    />
                                </label>
                                <label className="block text-sm font-medium text-gray-700">
                                    Số điện thoại *
                                    <input
                                        name="phone"
                                        type="tel"
                                        autoComplete="tel"
                                        required
                                        pattern="[\d\s()+-]{10,20}"
                                        className={inputClassName}
                                        placeholder="0912 345 678"
                                    />
                                </label>
                            </div>
                            <div className="grid gap-5 sm:grid-cols-2">
                                <label className="block text-sm font-medium text-gray-700">
                                    Ngày sinh
                                    <input
                                        name="dateOfBirth"
                                        type="date"
                                        className={inputClassName}
                                    />
                                </label>
                                <label className="block text-sm font-medium text-gray-700">
                                    Giới tính
                                    <select name="gender" defaultValue="" className={inputClassName}>
                                        <option value="">Không chọn</option>
                                        <option value="Nam">Nam</option>
                                        <option value="Nữ">Nữ</option>
                                        <option value="Khác">Khác</option>
                                    </select>
                                </label>
                            </div>
                        </>
                    ) : (
                        <label className="block text-sm font-medium text-gray-700">
                            {isUnifiedLogin
                                ? "Email, số điện thoại hoặc mã nhân viên"
                                : isStaff
                                    ? "Mã nhân viên hoặc email công ty"
                                    : "Email hoặc số điện thoại"}
                            <input
                                name="identifier"
                                autoComplete="username"
                                required
                                className={inputClassName}
                                placeholder={isUnifiedLogin
                                    ? "Email, số điện thoại hoặc mã nhân viên"
                                    : isStaff
                                        ? "ma.nhanvien hoặc email@cptstore.vn"
                                        : "Email hoặc số điện thoại"}
                            />
                        </label>
                    )}

                    <label className="block text-sm font-medium text-gray-700">
                        Mật khẩu{isRegister ? " *" : ""}
                        <input
                            name="password"
                            type="password"
                            autoComplete={isRegister ? "new-password" : "current-password"}
                            required
                            minLength={8}
                            maxLength={128}
                            className={inputClassName}
                            placeholder={isRegister ? "Ít nhất 8 ký tự" : "Nhập mật khẩu"}
                        />
                    </label>

                    {isRegister && (
                        <>
                            <label className="block text-sm font-medium text-gray-700">
                                Nhập lại mật khẩu *
                                <input
                                    name="confirmPassword"
                                    type="password"
                                    autoComplete="new-password"
                                    required
                                    minLength={8}
                                    maxLength={128}
                                    className={inputClassName}
                                    placeholder="Nhập lại mật khẩu"
                                />
                            </label>
                            <label className="flex items-start gap-3 text-sm text-gray-600">
                                <input
                                    name="acceptedTerms"
                                    type="checkbox"
                                    required
                                    className="mt-1 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                />
                                <span>
                                    Tôi đồng ý với điều khoản sử dụng và chính sách bảo mật.
                                </span>
                            </label>
                        </>
                    )}

                    {!isRegister && (
                        <label className="flex items-center gap-2 text-sm text-gray-600">
                            <input
                                name="rememberMe"
                                type="checkbox"
                                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            Ghi nhớ đăng nhập
                        </label>
                    )}

                    {error && (
                        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                            {error}
                        </p>
                    )}
                    {success && (
                        <p role="status" className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">
                            {success}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className={`w-full rounded-lg px-5 py-3 font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${
                            isStaff
                                ? "bg-orange-600 hover:bg-orange-700"
                                : isRegister
                                    ? "bg-green-700 hover:bg-green-800"
                                    : "bg-blue-600 hover:bg-blue-700"
                        }`}
                    >
                        {loading ? "Đang xử lý..." : isRegister ? "Đăng ký tài khoản" : "Đăng nhập"}
                    </button>

                    <div className="text-center text-sm text-gray-600">
                        {isStaff ? (
                            <Link href="/login" className="font-medium text-blue-600 hover:underline">
                                Đăng nhập khách hàng
                            </Link>
                        ) : isRegister ? (
                            <>
                                Đã có tài khoản?{" "}
                                <Link href="/login" className="font-medium text-blue-600 hover:underline">
                                    Đăng nhập
                                </Link>
                            </>
                        ) : (
                            <>
                                Chưa có tài khoản?{" "}
                                <Link href="/register" className="font-medium text-blue-600 hover:underline">
                                    Đăng ký ngay
                                </Link>
                            </>
                        )}
                    </div>

                    {isStaff && !isUnifiedLogin && (
                        <p className="text-center text-xs leading-5 text-gray-500">
                            Tài khoản quản lý do quản trị viên cấp; không có chức năng tự đăng ký.
                        </p>
                    )}
                </form>
            </section>
        </main>
    );
}
