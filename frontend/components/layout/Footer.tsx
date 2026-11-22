"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Footer() {
    const pathname = usePathname();

    if (pathname.startsWith("/admin")) {
        return null;
    }

    return (
        <footer className="border-t bg-gray-900 text-white">
            <div className="mx-auto max-w-7xl px-6 py-10">
                <div className="grid gap-8 md:grid-cols-3">
                    <div>
                        <h2 className="mb-3 text-xl font-bold">
                            ComputerShop
                        </h2>

                        <p className="text-sm text-gray-400">
                            Website bán máy tính, laptop và phụ kiện công nghệ.
                        </p>
                    </div>

                    <div>
                        <h3 className="mb-3 font-semibold">
                            Liên kết
                        </h3>

                        <div className="flex flex-col gap-2 text-sm text-gray-400">
                            <Link href="/">Trang chủ</Link>
                            <Link href="/products">Sản phẩm</Link>
                            <Link href="/cart">Giỏ hàng</Link>
                            <Link href="/login">Đăng nhập</Link>
                        </div>
                    </div>

                    <div>
                        <h3 className="mb-3 font-semibold">
                            Liên hệ
                        </h3>

                        <div className="space-y-2 text-sm text-gray-400">
                            <p>Email: support@computershop.vn</p>
                            <p>Hotline: 0123 456 789</p>
                            <p>Địa chỉ: Việt Nam</p>
                        </div>
                    </div>
                </div>

                <div className="mt-8 border-t border-gray-700 pt-6 text-center text-sm text-gray-500">
                    © 2026 ComputerShop. All rights reserved.
                </div>
            </div>
        </footer>
    );
}