import Link from "next/link";
import { Product } from "@/services/homeService";

interface ProductCardProps {
    product: Product;
    layout?: "grid" | "list";
}

export default function ProductCard({
    product,
    layout = "grid",
}: ProductCardProps) {
    const formatPrice = (price: number) => {
        return new Intl.NumberFormat("vi-VN").format(price);
    };

    return (
        <article className={`group overflow-hidden border border-slate-200 bg-white transition hover:border-blue-200 hover:shadow-md ${
            layout === "grid" ? "rounded-xl" : "flex flex-col rounded-xl sm:flex-row"
        }`}>
            <Link
                href={`/products/${product.MaSP}`}
                className={layout === "grid" ? "block" : "flex flex-col sm:flex-row"}
            >
                <div className={`flex items-center justify-center bg-slate-50 ${
                    layout === "grid" ? "h-52 border-b border-slate-100" : "h-48 shrink-0 border-b border-slate-100 sm:h-40 sm:w-48 sm:border-b-0 sm:border-r"
                }`}>
                    {product.AnhChinh ? (
                        <img
                            src={product.AnhChinh}
                            alt={product.TenSP}
                            className="h-full w-full object-contain p-5 transition duration-300 group-hover:scale-[1.03]"
                        />
                    ) : (
                        <div className="text-center text-slate-300">
                            <svg aria-hidden="true" className="mx-auto h-12 w-12" fill="none" stroke="currentColor" strokeWidth="1.2" viewBox="0 0 24 24">
                                <rect height="13" rx="1.5" width="18" x="3" y="3" />
                                <path d="M2 20h20M8 16l-1 4m9-4 1 4" />
                            </svg>
                            <p className="mt-2 text-xs text-slate-400">Chưa có hình ảnh</p>
                        </div>
                    )}
                </div>

                <div className={`flex min-w-0 flex-1 flex-col p-4 ${layout === "list" ? "sm:flex-row sm:items-center sm:justify-between sm:gap-5" : ""}`}>
                    <div className="min-w-0">
                        <div className="mb-2 flex items-center justify-between gap-2">
                            <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                                {product.TenHang}
                            </span>
                            <span className={`text-[11px] font-medium ${
                                product.SoLuongTon > 0 ? "text-emerald-700" : "text-rose-600"
                            }`}>
                                {product.SoLuongTon > 0 ? "Còn hàng" : "Hết hàng"}
                            </span>
                        </div>
                        <h2 className={`font-semibold leading-5 text-slate-800 transition group-hover:text-blue-700 ${
                            layout === "grid" ? "min-h-10 line-clamp-2" : "line-clamp-2"
                        }`}>
                            {product.TenSP}
                        </h2>
                        <p className="mt-1 text-xs text-slate-400">Mã sản phẩm: {product.MaSKU}</p>
                    </div>

                    <div className={`mt-4 flex items-end justify-between gap-3 ${layout === "list" ? "sm:mt-0 sm:min-w-[180px] sm:flex-col sm:items-end sm:justify-center" : ""}`}>
                        <div>
                            <p className="text-lg font-bold tracking-tight text-rose-600">
                                {formatPrice(product.GiaBan)}đ
                            </p>
                            {product.GiaCu && (
                                <p className="text-xs text-slate-400 line-through">
                                    {formatPrice(product.GiaCu)}đ
                                </p>
                            )}
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 transition group-hover:text-blue-900">
                            Xem chi tiết
                            <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24">
                                <path d="M5 12h14m-6-6 6 6-6 6" />
                            </svg>
                        </span>
                    </div>
                </div>
            </Link>
        </article>
    );
}