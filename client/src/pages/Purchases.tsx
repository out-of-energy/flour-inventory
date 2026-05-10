import { trpc } from "@/lib/trpc";
import { formatDate, formatMoney, statusLabels, yuanToFen, fenToYuan } from "@/lib/utils";
import { ChevronRight, Plus, ShoppingCart, Trash2, X, Minus } from "lucide-react";
import { useState } from "react";
import MobileLayout from "@/components/MobileLayout";
import PageHeader from "@/components/PageHeader";
import { toast } from "sonner";
import { Link, useLocation } from "wouter";

type OrderItem = {
  productId: number;
  productName: string;
  spec?: string;
  unit?: string;
  quantity: number;
  unitPrice: string; // 元
  subtotal: number; // 分
  costPrice?: number;
};

export default function Purchases() {
  const [, navigate] = useLocation();
  const { data: orders = [], isLoading } = trpc.purchases.list.useQuery();

  return (
    <MobileLayout>
      <PageHeader
        title="进货管理"
        rightSlot={
          <Link href="/purchases/new">
            <button className="p-1.5 rounded-lg bg-white/20 hover:bg-white/30 active:bg-white/40 transition-colors">
              <Plus size={20} />
            </button>
          </Link>
        }
      />

      <div className="flex-1 overflow-y-auto px-4 py-3">
        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 rounded-full border-3 border-primary border-t-transparent animate-spin" />
          </div>
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center py-16 gap-3">
            <ShoppingCart size={48} className="text-muted-foreground/40" />
            <p className="text-muted-foreground text-sm">暂无进货记录</p>
            <Link href="/purchases/new">
              <button className="bg-primary text-primary-foreground px-6 py-2 rounded-xl text-sm font-medium">
                新建进货单
              </button>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => (
              <Link key={order.id} href={`/purchases/${order.id}`}>
                <div className="bg-card rounded-xl border border-border p-4 shadow-sm active:scale-[0.98] transition-transform">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-mono text-muted-foreground">{order.orderNo}</span>
                        <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${
                          order.status === "completed" ? "bg-green-50 text-green-700" :
                          order.status === "cancelled" ? "bg-gray-100 text-gray-500" :
                          "bg-yellow-50 text-yellow-700"
                        }`}>
                          {statusLabels[order.status]}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-foreground">
                        {order.supplierName ?? "散户供应商"}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {formatDate(order.orderDate)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-base font-bold text-foreground">{formatMoney(order.totalAmount)}</p>
                      {order.paidAmount < order.totalAmount && (
                        <p className="text-xs text-orange-600">
                          欠款 {formatMoney(order.totalAmount - order.paidAmount)}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-end mt-2">
                    <ChevronRight size={16} className="text-muted-foreground" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </MobileLayout>
  );
}

export function NewPurchase() {
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();
  const { data: products = [] } = trpc.products.list.useQuery();
  const { data: suppliers = [] } = trpc.suppliers.list.useQuery();

  const [supplierId, setSupplierId] = useState<number | null>(null);
  const [supplierName, setSupplierName] = useState("");
  const [paidAmount, setPaidAmount] = useState("");
  const [remark, setRemark] = useState("");
  const [items, setItems] = useState<OrderItem[]>([]);
  const [showProductPicker, setShowProductPicker] = useState(false);

  const createMutation = trpc.purchases.create.useMutation({
    onSuccess: () => {
      utils.purchases.list.invalidate();
      utils.inventory.list.invalidate();
      utils.stats.dashboard.invalidate();
      toast.success("进货单创建成功");
      navigate("/purchases");
    },
    onError: (e) => toast.error(e.message),
  });

  const totalAmount = items.reduce((sum, i) => sum + i.subtotal, 0);

  const addProduct = (p: typeof products[0]) => {
    const existing = items.find((i) => i.productId === p.id);
    if (existing) {
      toast.info("该产品已添加，请直接修改数量");
      setShowProductPicker(false);
      return;
    }
    setItems([...items, {
      productId: p.id,
      productName: p.name,
      spec: p.spec ?? undefined,
      unit: p.unit ?? undefined,
      quantity: 1,
      unitPrice: fenToYuan(p.costPrice),
      subtotal: p.costPrice,
      costPrice: p.costPrice,
    }]);
    setShowProductPicker(false);
  };

  const updateItem = (idx: number, field: "quantity" | "unitPrice", value: string) => {
    const newItems = [...items];
    const item = { ...newItems[idx] };
    if (field === "quantity") {
      item.quantity = Math.max(1, parseInt(value) || 1);
    } else {
      item.unitPrice = value;
    }
    item.subtotal = yuanToFen(item.unitPrice) * item.quantity;
    newItems[idx] = item;
    setItems(newItems);
  };

  const removeItem = (idx: number) => {
    setItems(items.filter((_, i) => i !== idx));
  };

  const handleSubmit = () => {
    if (items.length === 0) { toast.error("请至少添加一个产品"); return; }
    const paid = paidAmount ? yuanToFen(paidAmount) : totalAmount;
    createMutation.mutate({
      supplierId: supplierId ?? undefined,
      supplierName: supplierName || undefined,
      paidAmount: paid,
      remark: remark || undefined,
      items: items.map((i) => ({
        productId: i.productId,
        productName: i.productName,
        spec: i.spec,
        unit: i.unit,
        quantity: i.quantity,
        unitPrice: yuanToFen(i.unitPrice),
        subtotal: i.subtotal,
      })),
    });
  };

  return (
    <MobileLayout showNav={false}>
      <PageHeader title="新建进货单" showBack />

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
        {/* 供应商选择 */}
        <div className="bg-card rounded-xl border border-border p-4">
          <h3 className="text-sm font-semibold text-foreground mb-3">供应商信息</h3>
          <div className="space-y-3">
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">选择供应商</label>
              <select
                value={supplierId ?? ""}
                onChange={(e) => {
                  const id = parseInt(e.target.value);
                  setSupplierId(isNaN(id) ? null : id);
                  const s = suppliers.find((s) => s.id === id);
                  if (s) setSupplierName(s.name);
                  else setSupplierName("");
                }}
                className="form-input"
              >
                <option value="">-- 手动输入 --</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            {!supplierId && (
              <div>
                <label className="text-xs text-muted-foreground mb-1.5 block">供应商名称</label>
                <input
                  type="text"
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  placeholder="输入供应商名称"
                  className="form-input"
                />
              </div>
            )}
          </div>
        </div>

        {/* 产品明细 */}
        <div className="bg-card rounded-xl border border-border p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-foreground">进货明细</h3>
            <button
              onClick={() => setShowProductPicker(true)}
              className="flex items-center gap-1 text-xs text-primary font-medium bg-primary/10 px-3 py-1.5 rounded-lg active:scale-[0.95] transition-transform"
            >
              <Plus size={14} /> 添加产品
            </button>
          </div>

          {items.length === 0 ? (
            <p className="text-center text-muted-foreground text-sm py-6">点击"添加产品"选择进货商品</p>
          ) : (
            <div className="space-y-3">
              {items.map((item, idx) => (
                <div key={idx} className="border border-border rounded-lg p-3">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <p className="text-sm font-medium text-foreground">{item.productName}</p>
                      {item.spec && <p className="text-xs text-muted-foreground">{item.spec}</p>}
                    </div>
                    <button onClick={() => removeItem(idx)} className="p-1 rounded hover:bg-red-50">
                      <X size={14} className="text-destructive" />
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">数量</label>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => updateItem(idx, "quantity", String(item.quantity - 1))}
                          className="w-7 h-7 rounded bg-muted flex items-center justify-center"
                        >
                          <Minus size={12} />
                        </button>
                        <input
                          type="number"
                          value={item.quantity}
                          onChange={(e) => updateItem(idx, "quantity", e.target.value)}
                          min="1"
                          className="w-10 text-center text-sm font-medium bg-transparent outline-none"
                        />
                        <button
                          onClick={() => updateItem(idx, "quantity", String(item.quantity + 1))}
                          className="w-7 h-7 rounded bg-muted flex items-center justify-center"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">进价(元)</label>
                      <input
                        type="number"
                        value={item.unitPrice}
                        onChange={(e) => updateItem(idx, "unitPrice", e.target.value)}
                        step="0.01"
                        min="0"
                        className="form-input py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">小计</label>
                      <p className="text-sm font-semibold text-foreground py-1.5">{formatMoney(item.subtotal)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 付款信息 */}
        <div className="bg-card rounded-xl border border-border p-4">
          <h3 className="text-sm font-semibold text-foreground mb-3">付款信息</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">合计金额</span>
              <span className="text-base font-bold text-foreground">{formatMoney(totalAmount)}</span>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">实付金额（元，留空表示全额付清）</label>
              <input
                type="number"
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                placeholder={fenToYuan(totalAmount)}
                step="0.01"
                min="0"
                className="form-input"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">备注</label>
              <textarea
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                placeholder="可选备注"
                rows={2}
                className="form-input resize-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 底部提交 */}
      <div className="px-4 py-3 bg-card border-t border-border">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-muted-foreground">合计</span>
          <span className="text-lg font-bold text-primary">{formatMoney(totalAmount)}</span>
        </div>
        <button
          onClick={handleSubmit}
          disabled={createMutation.isPending || items.length === 0}
          className="w-full bg-primary text-primary-foreground rounded-xl py-3 font-semibold disabled:opacity-60 active:scale-[0.98] transition-transform"
        >
          {createMutation.isPending ? "提交中..." : "确认进货"}
        </button>
      </div>

      {/* 产品选择弹窗 */}
      {showProductPicker && (
        <div className="fixed inset-0 z-50 flex items-end" style={{ maxWidth: 480, left: "50%", transform: "translateX(-50%)" }}>
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowProductPicker(false)} />
          <div className="relative w-full bg-card rounded-t-2xl max-h-[70dvh] overflow-y-auto">
            <div className="sticky top-0 bg-card border-b border-border px-4 py-3 flex items-center justify-between">
              <h2 className="font-semibold text-foreground">选择产品</h2>
              <button onClick={() => setShowProductPicker(false)} className="p-1 rounded-lg hover:bg-muted">
                <X size={20} className="text-muted-foreground" />
              </button>
            </div>
            <div className="p-4 space-y-2">
              {products.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">暂无产品，请先在产品管理中添加</p>
              ) : (
                products.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => addProduct(p)}
                    className="w-full text-left bg-muted rounded-xl p-3 flex items-center justify-between active:scale-[0.98] transition-transform"
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground">{p.name}</p>
                      <p className="text-xs text-muted-foreground">{p.spec} · {p.unit} · 进价 {formatMoney(p.costPrice)}</p>
                    </div>
                    <Plus size={18} className="text-primary shrink-0" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </MobileLayout>
  );
}

export function PurchaseDetail() {
  const [location] = useLocation();
  const id = parseInt(location.split("/").pop() ?? "0");
  const utils = trpc.useUtils();
  const { data: order, isLoading } = trpc.purchases.getById.useQuery({ id }, { enabled: !!id });

  const deleteMutation = trpc.purchases.delete.useMutation({
    onSuccess: () => {
      utils.purchases.list.invalidate();
      utils.inventory.list.invalidate();
      utils.stats.dashboard.invalidate();
      toast.success("进货单已撤销");
      window.history.back();
    },
    onError: (e) => toast.error(e.message),
  });

  if (isLoading) {
    return (
      <MobileLayout showNav={false}>
        <PageHeader title="进货单详情" showBack />
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 rounded-full border-3 border-primary border-t-transparent animate-spin" />
        </div>
      </MobileLayout>
    );
  }

  if (!order) {
    return (
      <MobileLayout showNav={false}>
        <PageHeader title="进货单详情" showBack />
        <p className="text-center text-muted-foreground py-12">订单不存在</p>
      </MobileLayout>
    );
  }

  return (
    <MobileLayout showNav={false}>
      <PageHeader
        title="进货单详情"
        showBack
        rightSlot={
          order.status !== "cancelled" && (
            <button
              onClick={() => {
                if (confirm("确定撤销此进货单？库存将相应减少。")) {
                  deleteMutation.mutate({ id: order.id });
                }
              }}
              className="p-1.5 rounded-lg bg-white/20 hover:bg-white/30 active:bg-white/40 transition-colors"
            >
              <Trash2 size={18} />
            </button>
          )
        }
      />
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
        {/* 基本信息 */}
        <div className="bg-card rounded-xl border border-border p-4 space-y-2">
          <div className="flex justify-between">
            <span className="text-xs text-muted-foreground">单据编号</span>
            <span className="text-xs font-mono text-foreground">{order.orderNo}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-xs text-muted-foreground">供应商</span>
            <span className="text-sm font-medium text-foreground">{order.supplierName ?? "-"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-xs text-muted-foreground">进货日期</span>
            <span className="text-sm text-foreground">{formatDate(order.orderDate)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-xs text-muted-foreground">状态</span>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
              order.status === "completed" ? "bg-green-50 text-green-700" :
              order.status === "cancelled" ? "bg-gray-100 text-gray-500" :
              "bg-yellow-50 text-yellow-700"
            }`}>{statusLabels[order.status]}</span>
          </div>
          {order.remark && (
            <div className="flex justify-between">
              <span className="text-xs text-muted-foreground">备注</span>
              <span className="text-sm text-foreground">{order.remark}</span>
            </div>
          )}
        </div>

        {/* 明细 */}
        <div className="bg-card rounded-xl border border-border p-4">
          <h3 className="text-sm font-semibold text-foreground mb-3">进货明细</h3>
          <div className="space-y-2">
            {order.items.map((item) => (
              <div key={item.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">{item.productName}</p>
                  <p className="text-xs text-muted-foreground">{item.spec} · {formatMoney(item.unitPrice)}/{item.unit}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-foreground">×{item.quantity}</p>
                  <p className="text-xs text-muted-foreground">{formatMoney(item.subtotal)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 金额汇总 */}
        <div className="bg-card rounded-xl border border-border p-4 space-y-2">
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">合计金额</span>
            <span className="text-base font-bold text-foreground">{formatMoney(order.totalAmount)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">已付金额</span>
            <span className="text-sm text-green-600 font-medium">{formatMoney(order.paidAmount)}</span>
          </div>
          {order.totalAmount > order.paidAmount && (
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">欠款金额</span>
              <span className="text-sm text-orange-600 font-medium">{formatMoney(order.totalAmount - order.paidAmount)}</span>
            </div>
          )}
        </div>
      </div>
    </MobileLayout>
  );
}
