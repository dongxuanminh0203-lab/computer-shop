"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import ProductCard from "@/components/product/ProductCard";
import type {
    Brand,
    Category,
    Product,
} from "@/services/productService";

type SortOrder = "newest" | "price-asc" | "price-desc";
type ViewMode = "grid" | "list";

interface ProductCatalogProps {
    products: Product[];
    brands: Brand[];
    categories: Category[];
    initialBrandId?: number | null;
}

const pageSize = 12;

function Chevron({ open = false }: { open?: boolean }) {
    return (
        <svg
            aria-hidden="true"
            className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
            viewBox="0 0 24 24"
        >
            <path d="m6 9 6 6 6-6" />
        </svg>
    );
}

function FilterSection({
    title,
    children,
}: {
    title: string;
    children: React.ReactNode;
}) {
    return (
        <section className="border-t border-slate-100 py-5">
            <h2 className="mb-4 text-sm font-semibold text-slate-900">{title}</h2>
            {children}
        </section>
    );
}

function Pagination({
    page,
    pageCount,
    onPageChange,
}: {
    page: number;
    pageCount: number;
    onPageChange: (page: number) => void;
}) {
    if (pageCount <= 1) {
        return null;
    }

    const pages = Array.from({ length: pageCount }, (_, index) => index + 1);
    const visiblePages = pages.length <= 5
        ? pages
        : [...new Set([1, page - 1, page, page + 1, pageCount])]
            .filter((number) => number > 0 && number <= pageCount)
            .sort((a, b) => a - b);

    return (
        <nav aria-label="Phân trang sản phẩm" className="flex items-center justify-center gap-1.5 border-t border-slate-100 px-4 py-5">
            <button
                type="button"
                disabled={page === 1}
                onClick={() => onPageChange(page - 1)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
                Trước
            </button>
            {visiblePages.map((number, index) => (
                <span key={number} className="contents">
                    {index > 0 && number - visiblePages[index - 1] > 1 && (
                        <span aria-hidden="true" className="px-1 text-slate-400">…</span>
                    )}
                    <button
                        type="button"
                        aria-current={page === number ? "page" : undefined}
                        onClick={() => onPageChange(number)}
                        className={`h-9 min-w-9 rounded-lg px-2.5 text-sm font-semibold transition ${
                            page === number
                                ? "bg-blue-700 text-white"
                                : "text-slate-600 hover:bg-slate-100"
                        }`}
                    >
                        {number}
                    </button>
                </span>
            ))}
            <button
                type="button"
                disabled={page === pageCount}
                onClick={() => onPageChange(page + 1)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
                Sau
            </button>
        </nav>
    );
}

export default function ProductCatalog({
    products,
    brands,
    categories,
    initialBrandId = null,
}: ProductCatalogProps) {
    const [selectedBrand, setSelectedBrand] = useState<number | null>(initialBrandId);
    const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
    const [search, setSearch] = useState("");
    const [minPrice, setMinPrice] = useState("");
    const [maxPrice, setMaxPrice] = useState("");
    const [appliedMinPrice, setAppliedMinPrice] = useState("");
    const [appliedMaxPrice, setAppliedMaxPrice] = useState("");
    const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
    const [viewMode, setViewMode] = useState<ViewMode>("grid");
    const [page, setPage] = useState(1);

    const categoriesByBrand = useMemo(() => {
        const grouped = new Map<number, Category[]>();
        for (const category of categories) {
            const current = grouped.get(category.MaHang) ?? [];
            current.push(category);
            grouped.set(category.MaHang, current);
        }
        return grouped;
    }, [categories]);

    const filteredProducts = useMemo(() => {
        const normalizedSearch = search.trim().toLocaleLowerCase("vi");
        const minimum = appliedMinPrice ? Number(appliedMinPrice) : null;
        const maximum = appliedMaxPrice ? Number(appliedMaxPrice) : null;

        return products
            .filter((product) => product.TrangThai !== "NgungBan")
            .filter((product) => selectedBrand === null || product.MaHang === selectedBrand)
            .filter((product) => selectedCategory === null || product.MaDM === selectedCategory)
            .filter((product) => !normalizedSearch || [
                product.TenSP,
                product.TenHang,
                product.TenDM,
                product.MaSKU,
            ].some((value) => value.toLocaleLowerCase("vi").includes(normalizedSearch)))
            .filter((product) => minimum === null || product.GiaBan >= minimum)
            .filter((product) => maximum === null || product.GiaBan <= maximum)
            .sort((a, b) => {
                if (sortOrder === "price-asc") {
                    return a.GiaBan - b.GiaBan;
                }
                if (sortOrder === "price-desc") {
                    return b.GiaBan - a.GiaBan;
                }
                return new Date(b.NgayTao).getTime() - new Date(a.NgayTao).getTime();
            });
    }, [
        appliedMaxPrice,
        appliedMinPrice,
        products,
        search,
        selectedBrand,
        selectedCategory,
        sortOrder,
    ]);

    const pageCount = Math.ceil(filteredProducts.length / pageSize);
    const visibleProducts = filteredProducts.slice((page - 1) * pageSize, page * pageSize);
    const activeBrand = brands.find((brand) => brand.MaHang === selectedBrand);
    const hasFilters = Boolean(
        selectedBrand !== null ||
        selectedCategory !== null ||
        search ||
        appliedMinPrice ||
        appliedMaxPrice
    );

    const resetFilters = () => {
        setSelectedBrand(null);
        setSelectedCategory(null);
        setSearch("");
        setMinPrice("");
        setMaxPrice("");
        setAppliedMinPrice("");
        setAppliedMaxPrice("");
        setPage(1);
    };

    const changeBrand = (brandId: number | null) => {
        setSelectedBrand(brandId);
        setSelectedCategory(null);
        setPage(1);
    };

    const applyPriceFilter = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setAppliedMinPrice(minPrice);
        setAppliedMaxPrice(maxPrice);
        setPage(1);
    };

    return (
        <div className="mx-auto max-w-[1320px]">
            <nav aria-label="Đường dẫn" className="mb-5 flex items-center gap-2 text-xs text-slate-400">
                <Link href="/" className="transition hover:text-blue-700">Trang chủ</Link>
                <span aria-hidden="true">/</span>
                <span className="text-slate-600">Sản phẩm</span>
                {activeBrand && (
                    <>
                        <span aria-hidden="true">/</span>
                        <span className="font-medium text-slate-700">{activeBrand.TenHang}</span>
                    </>
                )}
            </nav>

            <header className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-700">CPTStore</p>
                    <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                        {activeBrand ? `Sản phẩm ${activeBrand.TenHang}` : "Laptop & máy tính"}
                    </h1>
                    <p className="mt-2 text-sm text-slate-500">
                        Tìm thiết bị phù hợp cho công việc, học tập và giải trí.
                    </p>
                </div>
                <label className="relative block w-full sm:max-w-xs">
                    <span className="sr-only">Tìm sản phẩm</span>
                    <svg aria-hidden="true" className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24">
                        <circle cx="11" cy="11" r="7" />
                        <path d="m20 20-4-4" />
                    </svg>
                    <input
                        type="search"
                        value={search}
                        onChange={(event) => {
                            setSearch(event.target.value);
                            setPage(1);
                        }}
                        placeholder="Tìm tên, mã sản phẩm..."
                        className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-50"
                    />
                </label>
            </header>

            <div className="grid items-start gap-5 lg:grid-cols-[250px_minmax(0,1fr)]">
                <aside className="rounded-2xl border border-slate-200 bg-white px-5 shadow-sm">
                    <div className="flex items-center justify-between py-5">
                        <h2 className="font-semibold text-slate-900">Bộ lọc sản phẩm</h2>
                        {hasFilters && (
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="text-xs font-medium text-blue-700 hover:text-blue-900"
                            >
                                Xóa lọc
                            </button>
                        )}
                    </div>

                    <FilterSection title="Danh mục theo hãng">
                        <div className="space-y-1">
                            <button
                                type="button"
                                onClick={() => changeBrand(null)}
                                aria-pressed={selectedBrand === null}
                                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition ${
                                    selectedBrand === null
                                        ? "bg-blue-50 font-semibold text-blue-800"
                                        : "text-slate-600 hover:bg-slate-50"
                                }`}
                            >
                                <span>Tất cả hãng</span>
                                <span className="text-xs text-slate-400">{products.length}</span>
                            </button>
                            {brands.map((brand) => {
                                const isOpen = selectedBrand === brand.MaHang;
                                const brandCategories = categoriesByBrand.get(brand.MaHang) ?? [];
                                const count = products.filter((product) => product.MaHang === brand.MaHang).length;

                                return (
                                    <div key={brand.MaHang}>
                                        <button
                                            type="button"
                                            aria-expanded={isOpen}
                                            onClick={() => changeBrand(isOpen ? null : brand.MaHang)}
                                            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition ${
                                                isOpen
                                                    ? "font-semibold text-blue-800"
                                                    : "text-slate-600 hover:bg-slate-50"
                                            }`}
                                        >
                                            <span className="flex items-center gap-2">
                                                <Chevron open={isOpen} />
                                                {brand.TenHang}
                                            </span>
                                            <span className="text-xs text-slate-400">{count}</span>
                                        </button>
                                        {isOpen && brandCategories.length > 0 && (
                                            <div className="ml-3 border-l border-slate-100 py-1 pl-3">
                                                {brandCategories.map((category) => (
                                                    <button
                                                        key={category.MaDM}
                                                        type="button"
                                                        aria-pressed={selectedCategory === category.MaDM}
                                                        onClick={() => {
                                                            setSelectedCategory(
                                                                selectedCategory === category.MaDM
                                                                    ? null
                                                                    : category.MaDM
                                                            );
                                                            setPage(1);
                                                        }}
                                                        className={`block w-full rounded-md px-2 py-1.5 text-left text-xs transition ${
                                                            selectedCategory === category.MaDM
                                                                ? "font-semibold text-blue-700"
                                                                : "text-slate-500 hover:text-blue-700"
                                                        }`}
                                                    >
                                                        {category.TenDM}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </FilterSection>

                    <FilterSection title="Lọc theo giá">
                        <form onSubmit={applyPriceFilter} className="space-y-3">
                            <label className="block">
                                <span className="mb-1.5 block text-xs text-slate-500">Từ (₫)</span>
                                <input
                                    type="number"
                                    min="0"
                                    value={minPrice}
                                    onChange={(event) => setMinPrice(event.target.value)}
                                    placeholder="0"
                                    className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50"
                                />
                            </label>
                            <label className="block">
                                <span className="mb-1.5 block text-xs text-slate-500">Đến (₫)</span>
                                <input
                                    type="number"
                                    min="0"
                                    value={maxPrice}
                                    onChange={(event) => setMaxPrice(event.target.value)}
                                    placeholder="Không giới hạn"
                                    className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50"
                                />
                            </label>
                            <button
                                type="submit"
                                className="w-full rounded-lg bg-blue-700 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
                            >
                                Áp dụng
                            </button>
                        </form>
                    </FilterSection>
                </aside>

                <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="flex flex-col justify-between gap-4 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
                        <p aria-live="polite" className="text-sm text-slate-500">
                            Hiển thị <span className="font-semibold text-slate-800">{filteredProducts.length}</span> sản phẩm
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                            <label className="flex items-center gap-2 text-xs text-slate-500">
                                <span>Sắp xếp:</span>
                                <select
                                    value={sortOrder}
                                    onChange={(event) => {
                                        setSortOrder(event.target.value as SortOrder);
                                        setPage(1);
                                    }}
                                    className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 outline-none focus:border-blue-400"
                                >
                                    <option value="newest">Mới nhất</option>
                                    <option value="price-asc">Giá tăng dần</option>
                                    <option value="price-desc">Giá giảm dần</option>
                                </select>
                            </label>
                            <div className="flex rounded-lg border border-slate-200 p-0.5" aria-label="Kiểu hiển thị">
                                <button
                                    type="button"
                                    aria-label="Hiển thị dạng lưới"
                                    aria-pressed={viewMode === "grid"}
                                    onClick={() => setViewMode("grid")}
                                    className={`rounded-md p-1.5 ${viewMode === "grid" ? "bg-blue-50 text-blue-700" : "text-slate-400 hover:text-slate-700"}`}
                                >
                                    <svg aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                                        <rect height="7" rx="1" width="7" x="3" y="3" />
                                        <rect height="7" rx="1" width="7" x="14" y="3" />
                                        <rect height="7" rx="1" width="7" x="3" y="14" />
                                        <rect height="7" rx="1" width="7" x="14" y="14" />
                                    </svg>
                                </button>
                                <button
                                    type="button"
                                    aria-label="Hiển thị dạng danh sách"
                                    aria-pressed={viewMode === "list"}
                                    onClick={() => setViewMode("list")}
                                    className={`rounded-md p-1.5 ${viewMode === "list" ? "bg-blue-50 text-blue-700" : "text-slate-400 hover:text-slate-700"}`}
                                >
                                    <svg aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" viewBox="0 0 24 24">
                                        <path d="M9 5h12M9 12h12M9 19h12M4 5h.01M4 12h.01M4 19h.01" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                    </div>

                    {visibleProducts.length === 0 ? (
                        <div className="px-6 py-16 text-center sm:py-20">
                            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                                <svg aria-hidden="true" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24">
                                    <path d="m3 7 9-4 9 4-9 4-9-4Z" />
                                    <path d="M3 7v10l9 4 9-4V7M12 11v10" />
                                </svg>
                            </span>
                            <h2 className="mt-4 text-base font-semibold text-slate-800">
                                {products.length === 0 ? "Sản phẩm đang được cập nhật" : "Không tìm thấy sản phẩm"}
                            </h2>
                            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                                {products.length === 0
                                    ? "Danh sách sản phẩm sẽ sớm được cập nhật. Bạn có thể quay lại cửa hàng sau."
                                    : "Thử đổi từ khóa tìm kiếm hoặc điều chỉnh bộ lọc để xem thêm sản phẩm."}
                            </p>
                            {hasFilters && (
                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    className="mt-5 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                                >
                                    Xóa bộ lọc
                                </button>
                            )}
                        </div>
                    ) : (
                        <>
                            <div className={viewMode === "grid"
                                ? "grid gap-4 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3"
                                : "divide-y divide-slate-100 p-4 sm:p-5"
                            }>
                                {visibleProducts.map((product) => (
                                    <ProductCard
                                        key={product.MaSP}
                                        product={product}
                                        layout={viewMode}
                                    />
                                ))}
                            </div>
                            <Pagination
                                page={page}
                                pageCount={pageCount}
                                onPageChange={setPage}
                            />
                        </>
                    )}
                </section>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-400">
                <span className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Sản phẩm chính hãng
                </span>
                <span>Hỗ trợ tư vấn chọn máy</span>
                <Link href="/employee/login" className="transition hover:text-blue-700">
                    Đăng nhập quản lý
                </Link>
            </div>
        </div>
    );
}
