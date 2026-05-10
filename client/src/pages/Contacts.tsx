import { trpc } from "@/lib/trpc";
import { formatMoney } from "@/lib/utils";
import { Building2, Edit2, Phone, Plus, Search, Trash2, User, Users, X } from "lucide-react";
import { useState } from "react";
import MobileLayout from "@/components/MobileLayout";
import PageHeader from "@/components/PageHeader";
import { toast } from "sonner";

type Tab = "customers" | "suppliers";

type ContactForm = {
  name: string;
  contact: string;
  phone: string;
  address: string;
  remark: string;
};

const defaultForm: ContactForm = { name: "", contact: "", phone: "", address: "", remark: "" };

export default function Contacts() {
  const [tab, setTab] = useState<Tab>("customers");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<ContactForm>(defaultForm);

  const utils = trpc.useUtils();

  // 客户
  const { data: customers = [], isLoading: cLoading } = trpc.customers.list.useQuery({ search });
  const createCustomer = trpc.customers.create.useMutation({
    onSuccess: () => { utils.customers.list.invalidate(); setShowForm(false); setForm(defaultForm); toast.success("客户添加成功"); },
    onError: (e) => toast.error(e.message),
  });
  const updateCustomer = trpc.customers.update.useMutation({
    onSuccess: () => { utils.customers.list.invalidate(); setShowForm(false); setEditId(null); setForm(defaultForm); toast.success("客户更新成功"); },
    onError: (e) => toast.error(e.message),
  });
  const deleteCustomer = trpc.customers.delete.useMutation({
    onSuccess: () => { utils.customers.list.invalidate(); toast.success("客户已删除"); },
    onError: (e) => toast.error(e.message),
  });

  // 供应商
  const { data: suppliers = [], isLoading: sLoading } = trpc.suppliers.list.useQuery({ search });
  const createSupplier = trpc.suppliers.create.useMutation({
    onSuccess: () => { utils.suppliers.list.invalidate(); setShowForm(false); setForm(defaultForm); toast.success("供应商添加成功"); },
    onError: (e) => toast.error(e.message),
  });
  const updateSupplier = trpc.suppliers.update.useMutation({
    onSuccess: () => { utils.suppliers.list.invalidate(); setShowForm(false); setEditId(null); setForm(defaultForm); toast.success("供应商更新成功"); },
    onError: (e) => toast.error(e.message),
  });
  const deleteSupplier = trpc.suppliers.delete.useMutation({
    onSuccess: () => { utils.suppliers.list.invalidate(); toast.success("供应商已删除"); },
    onError: (e) => toast.error(e.message),
  });

  const isLoading = tab === "customers" ? cLoading : sLoading;
  const data = tab === "customers" ? customers : suppliers;

  const handleSubmit = () => {
    if (!form.name.trim()) { toast.error("请输入名称"); return; }
    const payload = {
      name: form.name.trim(),
      contact: form.contact || undefined,
      phone: form.phone || undefined,
      address: form.address || undefined,
      remark: form.remark || undefined,
    };
    if (tab === "customers") {
      if (editId) updateCustomer.mutate({ id: editId, ...payload });
      else createCustomer.mutate(payload);
    } else {
      if (editId) updateSupplier.mutate({ id: editId, ...payload });
      else createSupplier.mutate(payload);
    }
  };

  const handleEdit = (item: typeof data[0]) => {
    setForm({
      name: item.name,
      contact: item.contact ?? "",
      phone: item.phone ?? "",
      address: item.address ?? "",
      remark: item.remark ?? "",
    });
    setEditId(item.id);
    setShowForm(true);
  };

  const handleDelete = (id: number, name: string) => {
    if (!confirm(`确定删除"${name}"吗？`)) return;
    if (tab === "customers") deleteCustomer.mutate({ id });
    else deleteSupplier.mutate({ id });
  };

  const isPending = createCustomer.isPending || updateCustomer.isPending || createSupplier.isPending || updateSupplier.isPending;

  return (
    <MobileLayout>
      <PageHeader
        title="联系人管理"
        rightSlot={
          <button
            onClick={() => { setForm(defaultForm); setEditId(null); setShowForm(true); }}
            className="p-1.5 rounded-lg bg-white/20 hover:bg-white/30 active:bg-white/40 transition-colors"
          >
            <Plus size={20} />
          </button>
        }
      />

      {/* Tab切换 */}
      <div className="px-4 py-2 bg-card border-b border-border">
        <div className="flex bg-muted rounded-lg p-1 gap-1">
          <button
            onClick={() => setTab("customers")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-md text-sm font-medium transition-colors ${
              tab === "customers" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
            }`}
          >
            <User size={15} /> 客户
            {customers.length > 0 && <span className="bg-primary/10 text-primary text-xs px-1.5 rounded-full">{customers.length}</span>}
          </button>
          <button
            onClick={() => setTab("suppliers")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-md text-sm font-medium transition-colors ${
              tab === "suppliers" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
            }`}
          >
            <Building2 size={15} /> 供应商
            {suppliers.length > 0 && <span className="bg-primary/10 text-primary text-xs px-1.5 rounded-full">{suppliers.length}</span>}
          </button>
        </div>
      </div>

      {/* 搜索 */}
      <div className="px-4 py-2 bg-card border-b border-border">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder={`搜索${tab === "customers" ? "客户" : "供应商"}...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-muted rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
      </div>

      {/* 列表 */}
      <div className="flex-1 overflow-y-auto px-4 py-3">
        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 rounded-full border-3 border-primary border-t-transparent animate-spin" />
          </div>
        ) : data.length === 0 ? (
          <div className="flex flex-col items-center py-16 gap-3">
            <Users size={48} className="text-muted-foreground/40" />
            <p className="text-muted-foreground text-sm">
              暂无{tab === "customers" ? "客户" : "供应商"}，点击右上角添加
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {data.map((item) => {
              const isCustomer = tab === "customers";
              const customer = isCustomer ? (item as typeof customers[0]) : null;
              return (
                <div key={item.id} className="bg-card rounded-xl border border-border p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                          isCustomer ? "bg-blue-50" : "bg-orange-50"
                        }`}>
                          {isCustomer ? <User size={14} className="text-blue-600" /> : <Building2 size={14} className="text-orange-600" />}
                        </div>
                        <h3 className="font-semibold text-sm text-foreground truncate">{item.name}</h3>
                      </div>
                      <div className="ml-9 space-y-0.5">
                        {item.contact && (
                          <p className="text-xs text-muted-foreground">联系人: {item.contact}</p>
                        )}
                        {item.phone && (
                          <div className="flex items-center gap-1">
                            <Phone size={11} className="text-muted-foreground" />
                            <a href={`tel:${item.phone}`} className="text-xs text-primary">{item.phone}</a>
                          </div>
                        )}
                        {item.address && (
                          <p className="text-xs text-muted-foreground truncate">{item.address}</p>
                        )}
                        {customer && customer.receivable > 0 && (
                          <p className="text-xs text-orange-600 font-medium">
                            欠款: {formatMoney(customer.receivable)}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button
                        onClick={() => handleEdit(item)}
                        className="p-2 rounded-lg hover:bg-muted active:bg-muted/80 transition-colors"
                      >
                        <Edit2 size={15} className="text-muted-foreground" />
                      </button>
                      <button
                        onClick={() => handleDelete(item.id, item.name)}
                        className="p-2 rounded-lg hover:bg-red-50 active:bg-red-100 transition-colors"
                      >
                        <Trash2 size={15} className="text-destructive" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 新增/编辑弹窗 */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end" style={{ maxWidth: 480, left: "50%", transform: "translateX(-50%)" }}>
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowForm(false)} />
          <div className="relative w-full bg-card rounded-t-2xl max-h-[85dvh] overflow-y-auto">
            <div className="sticky top-0 bg-card border-b border-border px-4 py-3 flex items-center justify-between">
              <h2 className="font-semibold text-foreground">
                {editId ? "编辑" : "新增"}{tab === "customers" ? "客户" : "供应商"}
              </h2>
              <button onClick={() => setShowForm(false)} className="p-1 rounded-lg hover:bg-muted">
                <X size={20} className="text-muted-foreground" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <label className="text-xs text-muted-foreground mb-1.5 block">名称 *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder={tab === "customers" ? "客户名称" : "供应商名称"}
                  className="form-input"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-muted-foreground mb-1.5 block">联系人</label>
                  <input
                    type="text"
                    value={form.contact}
                    onChange={(e) => setForm({ ...form, contact: e.target.value })}
                    placeholder="联系人姓名"
                    className="form-input"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1.5 block">电话</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="手机号码"
                    className="form-input"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1.5 block">地址</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="详细地址"
                  className="form-input"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1.5 block">备注</label>
                <textarea
                  value={form.remark}
                  onChange={(e) => setForm({ ...form, remark: e.target.value })}
                  placeholder="可选备注"
                  rows={2}
                  className="form-input resize-none"
                />
              </div>
              <button
                onClick={handleSubmit}
                disabled={isPending}
                className="w-full bg-primary text-primary-foreground rounded-xl py-3 font-semibold text-sm disabled:opacity-60 active:scale-[0.98] transition-transform"
              >
                {isPending ? "保存中..." : editId ? "保存修改" : `添加${tab === "customers" ? "客户" : "供应商"}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </MobileLayout>
  );
}
