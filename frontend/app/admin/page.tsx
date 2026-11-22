import Link from "next/link";

import { getProducts, type Product } from "@/services/productService";

const formatNumber = (value: number) => new Intl.NumberFormat("vi-VN").format(value);
const formatPrice = (value: number) =>
    `${new Intl.NumberFormat("vi-VN").format(value)} ₫`;

const getInventoryStatus = (product: Product) => {
    if (product.SoLuongTon <= 0) {
        return { label: "Hết hàng", className: "bg-red-50 text-red-700" };
    }
    if (product.SoLuongTon <= 5 || product.TrangThai === "SapHet") {
        return { label: "Sắp hết", className: "bg-amber-50 text-amber-700" };
    }
    if (product.TrangThai === "NgungBan") {
        return { label: "Ngừng bán", className: "bg-slate-100 text-slate-600" };
    }
    return { label: "Còn hàng", className: "bg-emerald-50 text-emerald-700" };
};

function MetricCard({
    label,
    value,
    note,
    tone,
    icon,
}: {
    label: string;
    value: number;
    note: string;
    tone: "blue" | "violet" | "amber" | "red";
    icon: "catalog" | "stock" | "warning" | "empty";
}) {
    const colors = {
        blue: "bg-blue-50 text-blue-700",
        violet: "bg-violet-50 text-violet-700",
        amber: "bg-amber-50 text-amber-700",
        red: "bg-red-50 text-red-700",
    };

    return (
        <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_8px_rgba(15,23,42,0.03)] sm:p-6">
            <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-medium text-slate-500">{label}</p>
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${colors[tone]}`}>
                    <MetricIcon name={icon} />
                </span>
            </div>
            <p className="mt-4 text-3xl font-bold tracking-tight text-slate-900">{formatNumber(value)}</p>
            <p className="mt-1 text-xs text-slate-400">{note}</p>
        </article>
    );
}

function MetricIcon({ name }: { name: "catalog" | "stock" | "warning" | "empty" }) {
    return (
        <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24">
            {name === "catalog" && <><path d="M4 5.5 12 2l8 3.5L12 9 4 5.5Z" /><path d="M4 5.5v13L12 22l8-3.5v-13M12 9v13" /></>}
            {name === "stock" && <><path d="M4 7h16M6 4h12l1 16H5L6 4Z" /><path d="M9 10v6m6-6v6" /></>}
            {name === "warning" && <><path d="m12 3 10 18H2L12 3Z" /><path d="M12 9v5m0 3h.01" /></>}
            {name === "empty" && <><path d="M4 7h16M6 4h12l1 16H5L6 4Z" /><path d="M9 12h6" /></>}
        </svg>
    );
}

export default async function AdminPage() {
    const products = await getProducts();
    const totalStock = products.reduce((sum, product) => sum + product.SoLuongTon, 0);
    const lowStock = products.filter(
        (product) => product.SoLuongTon > 0 &&
            (product.SoLuongTon <= 5 || product.TrangThai === "SapHet")
    );
    const outOfStock = products.filter((product) => product.SoLuongTon <= 0);
    const recentProducts = [...products]
        .sort((a, b) => new Date(b.NgayTao).getTime() - new Date(a.NgayTao).getTime())
        .slice(0, 5);

    return (
        <div className="space-y-8">
            <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                <div>
                    <p className="text-sm font-medium text-blue-700">Bảng điều khiển</p>
                    <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                        Tổng quan cửa hàng
                    </h2>
                    <p className="mt-2 text-sm text-slate-500">
                        Theo dõi danh mục sản phẩm và tình hình tồn kho.
                    </p>
                </div>
                <Link
                    href="/admin/products"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800"
                >
                    <span aria-hidden="true" className="text-lg leading-none">+</span>
                    Quản lý sản phẩm
                </Link>
            </section>

            <section aria-label="Thống kê sản phẩm" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard label="Sản phẩm" value={products.length} note="Tổng số sản phẩm trong cửa hàng" tone="blue" icon="catalog" />
                <MetricCard label="Tồn kho" value={totalStock} note="Tổng số lượng sản phẩm hiện có" tone="violet" icon="stock" />
                <MetricCard label="Sắp hết hàng" value={lowStock.length} note="Số lượng thấp hoặc được đánh dấu sắp hết" tone="amber" icon="warning" />
                <MetricCard label="Hết hàng" value={outOfStock.length} note="Sản phẩm có số lượng tồn bằng 0" tone="red" icon="empty" />
            </section>

            <section className="grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.85fr)]">
                <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.03)]">
                    <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-6">
                        <div>
                            <h3 className="font-semibold text-slate-900">Sản phẩm gần đây</h3>
                            <p className="mt-1 text-xs text-slate-400">Danh sách cập nhật từ kho hàng</p>
                        </div>
                        <Link href="/admin/products" className="text-xs font-semibold text-blue-700 hover:text-blue-900">
                            Xem tất cả
                        </Link>
                    </div>
                    {recentProducts.length === 0 ? (
                        <div className="px-6 py-14 text-center">
                            <p className="text-sm font-medium text-slate-700">Chưa có sản phẩm</p>
                            <p className="mt-1 text-xs text-slate-400">Thêm sản phẩm để bắt đầu quản lý cửa hàng.</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[620px] text-left">
                                <thead>
                                    <tr className="bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                                        <th className="px-6 py-3">Sản phẩm</th>
                                        <th className="px-4 py-3">Hãng</th>
                                        <th className="px-4 py-3">Giá bán</th>
                                        <th className="px-6 py-3">Tồn kho</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {recentProducts.map((product) => {
                                        const status = getInventoryStatus(product);
                                        return (
                                            <tr key={product.MaSP} className="text-sm">
                                                <td className="px-6 py-4">
                                                    <p className="max-w-[240px] truncate font-medium text-slate-800">{product.TenSP}</p>
                                                    <p className="mt-1 text-xs text-slate-400">Mã sản phẩm: {product.MaSKU}</p>
                                                </td>
                                                <td className="px-4 py-4 text-slate-500">{product.TenHang}</td>
                                                <td className="whitespace-nowrap px-4 py-4 font-medium text-slate-700">{formatPrice(product.GiaBan)}</td>
                                                <td className="px-6 py-4">
                                                    <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${status.className}`}>
                                                        {product.SoLuongTon} · {status.label}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                <aside className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_8px_rgba(15,23,42,0.03)] sm:p-6">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <h3 className="font-semibold text-slate-900">Cần chú ý</h3>
                            <p className="mt-1 text-xs text-slate-400">Tình trạng tồn kho</p>
                        </div>
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                            <MetricIcon name="warning" />
                        </span>
                    </div>
                    <div className="mt-6 space-y-3">
                        <div className="flex items-center justify-between rounded-xl bg-amber-50/70 px-4 py-3">
                            <span className="text-sm text-slate-600">Sắp hết hàng</span>
                            <span className="text-sm font-bold text-amber-700">{formatNumber(lowStock.length)}</span>
                        </div>
                        <div className="flex items-center justify-between rounded-xl bg-red-50/70 px-4 py-3">
                            <span className="text-sm text-slate-600">Hết hàng</span>
                            <span className="text-sm font-bold text-red-700">{formatNumber(outOfStock.length)}</span>
                        </div>
                    </div>
                    {lowStock.length > 0 || outOfStock.length > 0 ? (
                        <div className="mt-5 border-t border-slate-100 pt-4">
                            <p className="text-xs leading-5 text-slate-500">
                                Một số sản phẩm cần được kiểm tra và bổ sung số lượng trong kho.
                            </p>
                            <Link href="/admin/products" className="mt-4 inline-flex text-sm font-semibold text-blue-700 hover:text-blue-900">
                                Mở danh sách sản phẩm <span aria-hidden="true" className="ml-1">→</span>
                            </Link>
                        </div>
                    ) : (
                        <p className="mt-5 border-t border-slate-100 pt-4 text-xs leading-5 text-slate-500">
                            Tồn kho đang ổn định, chưa có sản phẩm nào cần bổ sung.
                        </p>
                    )}
                </aside>
            </section>
        </div>
    );
}
