"use client";

import { useEffect, useState } from "react";

import {
    createManagedAccount,
    deleteManagedStaff,
    getManagedAccounts,
    updateManagedAccount,
    updateManagedAccountStatus,
    type Account,
    type AccountRole,
} from "@/services/authService";

interface AccountManagerProps {
    role: AccountRole;
}

interface ManagedAccountForm {
    fullName: string;
    email: string;
    phone: string;
    dateOfBirth: string;
    gender: string;
    password: string;
    staffLevel: "quan_ly" | "nhan_vien";
}

const emptyForm: ManagedAccountForm = {
    fullName: "",
    email: "",
    phone: "",
    dateOfBirth: "",
    gender: "",
    password: "",
    staffLevel: "nhan_vien" as const,
};

export default function AccountManager({ role }: AccountManagerProps) {
    const isCustomer = role === "khach_hang";
    const title = isCustomer ? "Quản lý khách hàng" : "Quản lý nhân viên";
    const [accounts, setAccounts] = useState<Account[]>([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState<ManagedAccountForm>(emptyForm);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const loadAccounts = async (keyword = search) => {
        setLoading(true);
        setError("");
        try {
            const result = await getManagedAccounts(role, keyword);
            setAccounts(result.data?.items || []);
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Không thể tải tài khoản.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void loadAccounts("");
    }, [role]);

    const openCreate = () => {
        setEditingId(null);
        setForm(emptyForm);
        setMessage("");
        setError("");
        setShowForm(true);
    };

    const openEdit = (account: Account) => {
        setEditingId(account.id);
        setForm({
            fullName: account.name,
            email: account.email,
            phone: account.phone,
            dateOfBirth: account.dateOfBirth,
            gender: account.gender,
            password: "",
            staffLevel: account.staffLevel || "nhan_vien",
        });
        setMessage("");
        setError("");
        setShowForm(true);
    };

    const save = async (event: React.FormEvent) => {
        event.preventDefault();
        setSaving(true);
        setMessage("");
        setError("");
        try {
            if (editingId) {
                await updateManagedAccount(editingId, {
                    role,
                    staffLevel: isCustomer ? undefined : form.staffLevel,
                    fullName: form.fullName,
                    email: form.email,
                    phone: form.phone,
                    dateOfBirth: form.dateOfBirth,
                    gender: form.gender,
                });
                setMessage("Đã cập nhật tài khoản.");
            } else {
                await createManagedAccount({
                    role,
                    ...form,
                    staffLevel: isCustomer ? undefined : form.staffLevel,
                });
                setMessage("Đã tạo tài khoản.");
            }
            setShowForm(false);
            await loadAccounts();
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Không thể lưu tài khoản.");
        } finally {
            setSaving(false);
        }
    };

    const toggleStatus = async (account: Account) => {
        const nextStatus = account.status === "vo_hieu_hoa" ? "hoat_dong" : "vo_hieu_hoa";
        setError("");
        setMessage("");
        try {
            await updateManagedAccountStatus(account.id, role, nextStatus);
            setAccounts((current) => current.map((item) =>
                item.id === account.id ? { ...item, status: nextStatus } : item
            ));
            setMessage(nextStatus === "hoat_dong" ? "Đã mở khóa tài khoản." : "Đã khóa tài khoản.");
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Không thể cập nhật trạng thái.");
        }
    };

    const deleteEmployee = async (account: Account) => {
        if (!window.confirm(`Xóa nhân viên "${account.name}" khỏi hệ thống?`)) return;
        setError("");
        setMessage("");
        try {
            await deleteManagedStaff(account.id);
            setAccounts((current) => current.filter((item) => item.id !== account.id));
            setMessage("Đã xóa nhân viên.");
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Không thể xóa nhân viên.");
        }
    };

    return (
        <div>
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-700">
                        Tài khoản
                    </p>
                    <h2 className="mt-1 text-2xl font-bold text-slate-900">{title}</h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Thêm, cập nhật và quản lý trạng thái tài khoản {isCustomer ? "khách hàng" : "nhân viên"}.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={openCreate}
                    className="rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-800"
                >
                    + Thêm {isCustomer ? "khách hàng" : "nhân viên"}
                </button>
            </div>

            <div className="mt-5 flex gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    onKeyDown={(event) => {
                        if (event.key === "Enter") void loadAccounts(search);
                    }}
                    placeholder="Tìm theo mã, tên, email hoặc số điện thoại"
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-blue-500"
                />
                <button type="button" onClick={() => void loadAccounts(search)} className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white">
                    Tìm kiếm
                </button>
            </div>

            {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
            {message && <p role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p>}

            {showForm && (
                <form onSubmit={save} className="mt-5 grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-2">
                    <div>
                        <label className="text-xs font-semibold text-slate-600">Họ và tên</label>
                        <input required value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-slate-600">Email</label>
                        <input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-slate-600">Số điện thoại</label>
                        <input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-slate-600">Ngày sinh</label>
                        <input type="date" value={form.dateOfBirth} onChange={(event) => setForm({ ...form, dateOfBirth: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-slate-600">Giới tính</label>
                        <select value={form.gender} onChange={(event) => setForm({ ...form, gender: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm">
                            <option value="">Chọn giới tính</option>
                            <option value="Nam">Nam</option>
                            <option value="Nữ">Nữ</option>
                            <option value="Khác">Khác</option>
                        </select>
                    </div>
                    {!editingId && (
                        <div>
                            <label className="text-xs font-semibold text-slate-600">Mật khẩu</label>
                            <input required type="password" minLength={8} maxLength={128} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
                        </div>
                    )}
                    {!isCustomer && (
                        <div>
                            <label className="text-xs font-semibold text-slate-600">Cấp quyền</label>
                            <select
                                value={form.staffLevel}
                                onChange={(event) => setForm({
                                    ...form,
                                    staffLevel: event.target.value as "quan_ly" | "nhan_vien",
                                })}
                                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                            >
                                <option value="nhan_vien">Nhân viên</option>
                                <option value="quan_ly">Quản lý</option>
                            </select>
                        </div>
                    )}
                    <div className="flex gap-3 md:col-span-2">
                        <button disabled={saving} type="submit" className="rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
                            {saving ? "Đang lưu..." : editingId ? "Cập nhật" : "Tạo tài khoản"}
                        </button>
                        <button type="button" onClick={() => setShowForm(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700">
                            Hủy
                        </button>
                    </div>
                </form>
            )}

            <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                {loading ? (
                    <p className="px-5 py-14 text-center text-sm text-slate-500">Đang tải tài khoản...</p>
                ) : accounts.length === 0 ? (
                    <p className="px-5 py-14 text-center text-sm text-slate-500">Không có tài khoản phù hợp.</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[760px] text-left text-sm">
                            <thead className="bg-slate-100 text-xs font-semibold uppercase text-slate-600">
                                <tr>
                                    <th className="px-4 py-3">Tài khoản</th>
                                    <th className="px-4 py-3">Liên hệ</th>
                                    <th className="px-4 py-3">Ngày sinh</th>
                                    {!isCustomer && <th className="px-4 py-3">Cấp quyền</th>}
                                    <th className="px-4 py-3">Trạng thái</th>
                                    <th className="px-4 py-3">Thao tác</th>
                                </tr>
                            </thead>
                            <tbody>
                                {accounts.map((account) => (
                                    <tr key={account.id} className="border-t border-slate-100">
                                        <td className="px-4 py-4">
                                            <p className="font-semibold text-slate-900">{account.name}</p>
                                            <p className="mt-1 text-xs text-slate-400">TK{String(account.id).padStart(4, "0")}</p>
                                        </td>
                                        <td className="px-4 py-4">
                                            <p className="text-slate-700">{account.email}</p>
                                            <p className="mt-1 text-xs text-slate-400">{account.phone || "Chưa có số điện thoại"}</p>
                                        </td>
                                        <td className="px-4 py-4 text-slate-600">{account.dateOfBirth || "—"}</td>
                                        {!isCustomer && (
                                            <td className="px-4 py-4 text-slate-600">
                                                {account.staffLevel === "quan_ly" ? "Quản lý" : "Nhân viên"}
                                            </td>
                                        )}
                                        <td className="px-4 py-4">
                                            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${account.status === "vo_hieu_hoa" ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}>
                                                {account.status === "vo_hieu_hoa" ? "Đã khóa" : "Hoạt động"}
                                            </span>
                                        </td>
                                        <td className="px-4 py-4">
                                            <div className="flex gap-2">
                                                <button type="button" onClick={() => openEdit(account)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Sửa</button>
                                                {isCustomer ? (
                                                    <button type="button" onClick={() => void toggleStatus(account)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${account.status === "vo_hieu_hoa" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                                                        {account.status === "vo_hieu_hoa" ? "Mở khóa" : "Khóa"}
                                                    </button>
                                                ) : (
                                                    <button type="button" onClick={() => void deleteEmployee(account)} className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100">
                                                        Xóa
                                                    </button>
                                                )}
                                            </div>
                                        </td>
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
