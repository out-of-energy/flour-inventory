import { trpc } from "@/lib/trpc";
import { formatMoney, yuanToFen, fenToYuan } from "@/lib/utils";
import { Edit2, Package, Plus, Search, Trash2, X } from "lucide-react";
import { useState } from "react";
import MobileLayout from "@/components/MobileLayout";
import PageHeader from "@/components/PageHeader";
import { toast } from "sonner";

type ProductForm = {
  name: string;
  brand: string;
  category: string;
  spec: string;
  unit: string;
  costPrice: string;
  salePrice: string;
  alertStock: string;
  remark: string;
};

const defaultForm: ProductForm = {
  name: "",
  brand: "陈克明",
  category: "",
  spec: "",
  unit: "袋",
  costPrice: "",
  salePrice: "",
  alertStock: "10",
  remark: "",
};

const categories = ["面条", "面粉", "挂面", "其他"];
const units = ["袋", "箱", "件", "公斤", "包"];

export default function Products() {
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<ProductForm>(defaultForm);

  const utils = trpc.useUtils();
  const { data: products = [], isLoading } = trpc.products.list.useQuery({ search });

  const createMutation = trpc.products.create.useMutation({
    onSuccess: () => {
      utils.products.list.invalidate();
      utils.inventory.list.invalidate();
      setShowForm(false);
      setForm(defaultForm);
      toast.success("产品添加成功");
    },
    onError: (e) => toast.error(e.message),
  });

  const updateMutation = trpc.products.update.useMutation({
    onSuccess: () => {
      utils.products.list.invalidate();
      setShowForm(false);
      setEditId(null);
      setForm(defaultForm);
      toast.success("产品更新成功");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteMutation = trpc.products.delete.useMutation({
    onSuccess: () => {
      utils.products.list.invalidate();
      toast.success("产品已删除");
    },
    onError: (e) => toast.error(e.message),
  });

  const handleSubmit = () => {
    if (!form.name.trim()) { toast.error("请输入产品名称"); return; }
    if (!form.costPrice || !form.salePrice) { toast.error("请输入进价和售价"); return; }
    const data = {
      name: form.name.trim(),
      brand: form.brand || "陈克明",
      category: form.category || undefined,
      spec: form.spec || undefined,
      unit: form.unit || "袋",
      costPrice: yuanToFen(form.costPrice),
      salePrice: yuanToFen(form.salePrice),
      alertStock: parseInt(form.alertStock) || 10,
      remark: form.remark || undefined,
    };
    if (editId) {
      updateMutation.mutate({ id: editId, ...data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (p: typeof products[0]) => {
    setForm({
      name: p.name,
      brand: p.brand ?? "陈克明",
      category: p.category ?? "",
      spec: p.spec ?? "",
      unit: p.unit ?? "袋",
      costPrice: fenToYuan(p.costPrice),
      salePrice: fenToYuan(p.salePrice),
      alertStock: String(p.alertStock),
      remark: p.remark ?? "",
    });
    setEditId(p.id);
    setShowForm(true);
  };

  const handleDelete = (id: number, name: string) => {
    if (confirm(`确定删除"${name}"吗？`)) {
      deleteMutation.mutate({ id });
    }
  };

  return (
    <MobileLayout>
      <PageHeader
        title="产品管理"
        subtitle="陈克明面条面粉等产品"
        rightSlot={
          <button
            onClick={() => { setForm(defaultForm); setEditId(null); setShowForm(true); }}
            className="p-1.5 rounded-lg bg-white/20 hover:bg-white/30 active:bg-white/40 transition-colors"
          >
            <Plus size={20} />
          </button>
        }
      />

      {/* 搜索栏 */}
      <div className="px-4 py-3 bg-card border-b border-border">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="搜索产品名称..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-muted rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
      </div>

      {/* 产品列表 */}
      <div className="flex-1 overflow-y-auto px-4 py-3">
        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 rounded-full border-3 border-primary border-t-transparent animate-spin" />
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center py-16 gap-3">
            <Package size={48} className="text-muted-foreground/40" />
            <p className="text-muted-foreground text-sm">暂无产品，点击右上角添加</p>
          </div>
        ) : (
          <div className="space-y-3">
            {products.map((p) => (
              <div key={p.id} className="bg-card rounded-xl border border-border p-4 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-sm text-foreground truncate">{p.name}</h3>
                      {p.brand && <span className="badge-red shrink-0">{p.brand}</span>}
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      {p.spec && <span>规格: {p.spec}</span>}
                      {p.unit && <span>单位: {p.unit}</span>}
                      {p.category && <span>分类: {p.category}</span>}
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button
                      onClick={() => handleEdit(p)}
                      className="p-2 rounded-lg hover:bg-muted active:bg-muted/80 transition-colors"
                    >
                      <Edit2 size={16} className="text-muted-foreground" />
                    </button>
                    <button
                      onClick={() => handleDelete(p.id, p.name)}
                      className="p-2 rounded-lg hover:bg-red-50 active:bg-red-100 transition-colors"
                    >
                      <Trash2 size={16} className="text-destructive" />
                    </button>
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-border flex gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground">进价</p>
                    <p className="text-sm font-semibold text-foreground">{formatMoney(p.costPrice)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">售价</p>
                    <p className="text-sm font-semibold text-primary">{formatMoney(p.salePrice)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">预警库存</p>
                    <p className="text-sm font-semibold text-foreground">{p.alertStock}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 新增/编辑弹窗 */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end" style={{ maxWidth: 480, left: "50%", transform: "translateX(-50%)" }}>
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowForm(false)} />
          <div className="relative w-full bg-card rounded-t-2xl max-h-[90dvh] overflow-y-auto">
            <div className="sticky top-0 bg-card border-b border-border px-4 py-3 flex items-center justify-between">
              <h2 className="font-semibold text-foreground">{editId ? "编辑产品" : "新增产品"}</h2>
              <button onClick={() => setShowForm(false)} className="p-1 rounded-lg hover:bg-muted">
                <X size={20} className="text-muted-foreground" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <FormField label="产品名称 *">
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="如：陈克明挂面500g"
                  className="form-input"
                />
              </FormField>
              <div className="grid grid-cols-2 gap-3">
                <FormField label="品牌">
                  <input
                    type="text"
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    placeholder="陈克明"
                    className="form-input"
                  />
                </FormField>
                <FormField label="分类">
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="form-input"
                  >
                    <option value="">请选择</option>
                    {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </FormField>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <FormField label="规格">
                  <input
                    type="text"
                    value={form.spec}
                    onChange={(e) => setForm({ ...form, spec: e.target.value })}
                    placeholder="如：500g/袋"
                    className="form-input"
                  />
                </FormField>
                <FormField label="单位">
                  <select
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    className="form-input"
                  >
                    {units.map((u) => <option key={u} value={u}>{u}</option>)}
                  </select>
                </FormField>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <FormField label="进价（元）*">
                  <input
                    type="number"
                    value={form.costPrice}
                    onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
                    placeholder="0.00"
                    step="0.01"
                    min="0"
                    className="form-input"
                  />
                </FormField>
                <FormField label="售价（元）*">
                  <input
                    type="number"
                    value={form.salePrice}
                    onChange={(e) => setForm({ ...form, salePrice: e.target.value })}
                    placeholder="0.00"
                    step="0.01"
                    min="0"
                    className="form-input"
                  />
                </FormField>
              </div>
              <FormField label="库存预警数量">
                <input
                  type="number"
                  value={form.alertStock}
                  onChange={(e) => setForm({ ...form, alertStock: e.target.value })}
                  placeholder="10"
                  min="0"
                  className="form-input"
                />
              </FormField>
              <FormField label="备注">
                <textarea
                  value={form.remark}
                  onChange={(e) => setForm({ ...form, remark: e.target.value })}
                  placeholder="可选备注信息"
                  rows={2}
                  className="form-input resize-none"
                />
              </FormField>
              <button
                onClick={handleSubmit}
                disabled={createMutation.isPending || updateMutation.isPending}
                className="w-full bg-primary text-primary-foreground rounded-xl py-3 font-semibold text-sm disabled:opacity-60 active:scale-[0.98] transition-transform"
              >
                {createMutation.isPending || updateMutation.isPending ? "保存中..." : editId ? "保存修改" : "添加产品"}
              </button>
            </div>
          </div>
        </div>
      )}
    </MobileLayout>
  );
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-muted-foreground mb-1.5">{label}</label>
      {children}
    </div>
  );
}
