"use client";

import { useMemo, useState } from "react";

import { getProducts, updateInventory, type Product } from "@/services/productService";

interface InventoryManagerProps {
    initialProducts: Product[];
}

const statusLabels: Record<string, string> = {
    ConHang: "Còn hàng",
    SapHet: "Sắp hết",
    HetHang: "Hết hàng",
    NgungBan: "Ngừng bán",
};

export default function InventoryManager({ initialProducts }: InventoryManagerProps) {
    const [products, setProducts] = useState(initialProducts);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("");
    const [editingId, setEditingId] = useState<number | null>(null);
    const [stock, setStock] = useState("");
    const [status, setStatus] = useState<"ConHang" | "SapHet" | "NgungBan">("ConHang");
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const filtered = useMemo(() => {
        const keyword = search.trim().toLowerCase();
        return products.filter((product) => {
            const matchesSearch = !keyword || [
                product.TenSP,
                product.MaSKU,
                product.TenHang,
                product.TenDM,
            ].some((value) => value.toLowerCase().includes(keyword));
            const matchesFilter = !filter ||
                (filter === "HetHang" && product.SoLuongTon <= 0) ||
                (filter === "SapHet" && product.SoLuongTon > 0 && product.SoLuongTon <= 5) ||
                (filter === "NgungBan" && product.TrangThai === "NgungBan");
            return matchesSearch && matchesFilter;
        });
    }, [products, search, filter]);

    const counts = useMemo(() => ({
        total: products.reduce((sum, product) => sum + product.SoLuongTon, 0),
        out: products.filter((product) => product.SoLuongTon <= 0).length,
        low: products.filter((product) => product.SoLuongTon > 0 && product.SoLuongTon <= 5).length,
    }), [products]);

    const openEdit = (product: Product) => {
        setEditingId(product.MaSP);
        setStock(String(product.SoLuongTon));
        setStatus(product.TrangThai === "SapHet" ? "SapHet" : product.TrangThai === "NgungBan" ? "NgungBan" : "ConHang");
        setMessage("");
        setError("");
    };

    const save = async (event: React.FormEvent) => {
        event.preventDefault();
        if (editingId === null) return;
        const quantity = Number(stock);
        if (!Number.isSafeInteger(quantity) || quantity < 0) {
            setError("Số lượng tồn phải là số nguyên không âm.");
            return;
        }
        setSaving(true);
        setError("");
        setMessage("");
        try {
            await updateInventory(editingId, { SoLuongTon: quantity, TrangThai: status });
            setProducts((current) => current.map((product) =>
                product.MaSP === editingId
                    ? { ...product, SoLuongTon: quantity, TrangThai: status }
                    : product
            ));
            setEditingId(null);
            setMessage("Đã cập nhật kho hàng.");
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Không thể cập nhật kho hàng.");
        } finally {
            setSaving(false);
        }
    };

    const refresh = async () => {
        setError("");
        try {
            setProducts(await getProducts());
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Không thể tải kho hàng.");
        }
    };

    return (
        <div>
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-700">Kho hàng</p>
                    <h2 className="mt-1 text-2xl font-bold text-slate-900">Quản lý kho hàng</h2>
                    <p className="mt-1 text-sm text-slate-500">Theo dõi và điều chỉnh số lượng tồn của từng sản phẩm.</p>
                </div>
                <button type="button" onClick={() => void refresh()} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700">
                    Làm mới
                </button>
            </div>

            <section className="mt-5 grid gap-4 sm:grid-cols-3">
                <article className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Tổng tồn kho</p><p className="mt-2 text-3xl font-bold text-slate-900">{counts.total}</p></article>
                <article className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Sắp hết</p><p className="mt-2 text-3xl font-bold text-amber-600">{counts.low}</p></article>
                <article className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Hết hàng</p><p className="mt-2 text-3xl font-bold text-red-600">{counts.out}</p></article>
            </section>

            <div className="mt-5 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-[minmax(180px,1fr)_180px]">
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm tên hoặc mã sản phẩm" className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-blue-500" />
                <select value={filter} onChange={(event) => setFilter(event.target.value)} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm">
                    <option value="">Tất cả trạng thái</option>
                    <option value="SapHet">Sắp hết</option>
                    <option value="HetHang">Hết hàng</option>
                    <option value="NgungBan">Ngừng bán</option>
                </select>
            </div>

            {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
            {message && <p role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p>}

            {editingId !== null && (
                <form onSubmit={save} className="mt-5 flex flex-wrap items-end gap-3 rounded-2xl border border-blue-200 bg-blue-50/40 p-4">
                    <div>
                        <label className="text-xs font-semibold text-slate-600">Số lượng tồn</label>
                        <input required type="number" min="0" value={stock} onChange={(event) => setStock(event.target.value)} className="mt-1.5 block w-40 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm" />
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-slate-600">Trạng thái kho</label>
                        <select value={status} onChange={(event) => setStatus(event.target.value as typeof status)} className="mt-1.5 block w-44 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm">
                            <option value="ConHang">Còn hàng</option>
                            <option value="SapHet">Sắp hết</option>
                            <option value="NgungBan">Ngừng bán</option>
                        </select>
                    </div>
                    <button disabled={saving} type="submit" className="rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{saving ? "Đang lưu..." : "Lưu kho"}</button>
                    <button type="button" onClick={() => setEditingId(null)} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700">Hủy</button>
                </form>
            )}

            <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                {filtered.length === 0 ? (
                    <p className="px-5 py-14 text-center text-sm text-slate-500">Không có sản phẩm phù hợp.</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[760px] text-left text-sm">
                            <thead className="bg-slate-100 text-xs font-semibold uppercase text-slate-600">
                                <tr>
                                    <th className="whitespace-nowrap px-4 py-3">Sản phẩm</th>
                                    <th className="whitespace-nowrap px-4 py-3">Hãng / danh mục</th>
                                    <th className="whitespace-nowrap px-4 py-3">Tồn kho</th>
                                    <th className="w-[150px] whitespace-nowrap px-4 py-3">Trạng thái</th>
                                    <th className="whitespace-nowrap px-4 py-3">Thao tác</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map((product) => (
                                    <tr key={product.MaSP} className="border-t border-slate-100">
                                        <td className="px-4 py-4"><p className="font-semibold text-slate-900">{product.TenSP}</p><p className="mt-1 text-xs text-slate-400">{product.MaSKU}</p></td>
                                        <td className="px-4 py-4 text-slate-600">{product.TenHang} · {product.TenDM}</td>
                                        <td className="px-4 py-4"><span className={`font-bold ${product.SoLuongTon <= 0 ? "text-red-600" : product.SoLuongTon <= 5 ? "text-amber-600" : "text-slate-900"}`}>{product.SoLuongTon}</span></td>
                                        <td className="px-4 py-4">
                                            <span className="inline-flex whitespace-nowrap rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
                                                {statusLabels[product.TrangThai] || product.TrangThai}
                                            </span>
                                        </td>
                                        <td className="px-4 py-4"><button type="button" onClick={() => openEdit(product)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cập nhật</button></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
