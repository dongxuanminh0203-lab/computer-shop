import Link from "next/link";

import HomeHero from "@/components/home/HomeHero";
import ProductCard from "@/components/product/ProductCard";
import { getHomeData } from "@/services/homeService";

export default async function HomePage() {
    const { brands, products } = await getHomeData();

    return (
        <div>
            {/* =========================
                DANH MỤC
            ========================= */}
            <section aria-label="Danh mục sản phẩm" className="border-y border-slate-200 bg-white">
                <div className="mx-auto max-w-7xl px-6">
                    <nav className="flex items-center gap-8 overflow-x-auto py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        <span className="flex shrink-0 items-center gap-2 whitespace-nowrap text-xl font-bold text-slate-900">
                            <svg
                                aria-hidden="true"
                                className="h-6 w-6"
                                fill="none"
                                stroke="currentColor"
                                strokeLinecap="round"
                                strokeWidth="2.5"
                                viewBox="0 0 24 24"
                            >
                                <path d="M4 6h16M4 12h16M4 18h16" />
                            </svg>
                            Danh mục:
                        </span>

                        {brands.map((brand) => (
                            <Link
                                key={brand.MaHang}
                                href={`/products?brand=${brand.MaHang}`}
                                className="shrink-0 whitespace-nowrap text-lg text-slate-700 transition-colors hover:text-blue-700 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700 sm:text-xl"
                            >
                                {brand.TenHang}
                            </Link>
                        ))}
                    </nav>
                </div>
            </section>

            {/* =========================
                BANNER
            ========================= */}
            <HomeHero featuredProduct={products[0]} />

            {/* =========================
                THƯƠNG HIỆU
            ========================= */}
            <section className="bg-white py-12">
                <div className="mx-auto max-w-7xl px-6">
                    <div className="mb-8 flex items-end justify-between">
                        <div>
                            <p className="text-sm font-semibold uppercase text-blue-600">
                                Thương hiệu
                            </p>

                            <h2 className="mt-1 text-3xl font-bold text-gray-900">
                                Thương hiệu nổi bật
                            </h2>
                        </div>

                        <Link
                            href="/products"
                            className="text-sm font-medium text-blue-600 hover:underline"
                        >
                            Xem tất cả →
                        </Link>
                    </div>

                    {brands.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 py-12 text-center">
                            <p className="text-gray-500">
                                Chưa có thương hiệu nào.
                            </p>

                            <p className="mt-1 text-sm text-gray-400">
                                Thương hiệu sẽ xuất hiện khi được thêm từ trang quản trị.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 md:grid-cols-7">
                            {brands.map((brand) => (
                                <Link
                                    key={brand.MaHang}
                                    href={`/products?brand=${brand.MaHang}`}
                                    className="flex h-28 items-center justify-center rounded-xl border border-gray-200 bg-white p-4 font-semibold text-gray-700 transition hover:border-blue-500 hover:text-blue-600 hover:shadow-md"
                                >
                                    {brand.Logo ? (
                                        <img
                                            src={brand.Logo}
                                            alt={brand.TenHang}
                                            className="max-h-14 max-w-full object-contain"
                                        />
                                    ) : (
                                        brand.TenHang
                                    )}
                                </Link>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            {/* =========================
                SẢN PHẨM NỔI BẬT
            ========================= */}
            <section className="bg-gray-50 py-12">
                <div className="mx-auto max-w-7xl px-6">
                    <div className="mb-8 flex items-end justify-between">
                        <div>
                            <p className="text-sm font-semibold uppercase text-blue-600">
                                Sản phẩm
                            </p>

                            <h2 className="mt-1 text-3xl font-bold text-gray-900">
                                Sản phẩm nổi bật
                            </h2>
                        </div>

                        <Link
                            href="/products"
                            className="text-sm font-medium text-blue-600 hover:underline"
                        >
                            Xem tất cả →
                        </Link>
                    </div>

                    {products.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-gray-300 bg-white py-16 text-center">
                            <div className="text-5xl">💻</div>

                            <h3 className="mt-4 text-lg font-semibold text-gray-700">
                                Chưa có sản phẩm
                            </h3>

                            <p className="mt-2 text-sm text-gray-500">
                                Sản phẩm sẽ được thêm từ giao diện quản trị.
                            </p>

                            <Link
                                href="/products"
                                className="mt-5 inline-block rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
                            >
                                Xem sản phẩm
                            </Link>
                        </div>
                    ) : (
                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                            {products.map((product) => (
                                <ProductCard
                                    key={product.MaSP}
                                    product={product}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </section>

            {/* =========================
                CAM KẾT
            ========================= */}
            <section className="bg-white py-12">
                <div className="mx-auto grid max-w-7xl gap-6 px-6 md:grid-cols-3">
                    <div className="rounded-xl border border-gray-200 p-6">
                        <div className="text-3xl">🛡️</div>
                        <h3 className="mt-4 font-bold text-gray-900">
                            Chính hãng
                        </h3>
                        <p className="mt-2 text-sm text-gray-500">
                            Cam kết sản phẩm chính hãng, nguồn gốc rõ ràng.
                        </p>
                    </div>

                    <div className="rounded-xl border border-gray-200 p-6">
                        <div className="text-3xl">🚚</div>
                        <h3 className="mt-4 font-bold text-gray-900">
                            Giao hàng nhanh
                        </h3>
                        <p className="mt-2 text-sm text-gray-500">
                            Hỗ trợ giao hàng tiêu chuẩn và hỏa tốc.
                        </p>
                    </div>

                    <div className="rounded-xl border border-gray-200 p-6">
                        <div className="text-3xl">🔧</div>
                        <h3 className="mt-4 font-bold text-gray-900">
                            Bảo hành uy tín
                        </h3>
                        <p className="mt-2 text-sm text-gray-500">
                            Chính sách bảo hành rõ ràng và hỗ trợ tận tâm.
                        </p>
                    </div>
                </div>
            </section>
        </div>
    );
}