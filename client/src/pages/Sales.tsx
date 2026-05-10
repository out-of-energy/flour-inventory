import { trpc } from "@/lib/trpc";
import { formatDate, formatMoney, statusLabels, yuanToFen, fenToYuan } from "@/lib/utils";
import { Minus, Package, Plus, Trash2, Wallet, X } from "lucide-react";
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
  costPrice: number; // 分
};

export default function Sales() {
  const { data: orders = [], isLoading } = trpc.sales.list.useQuery();

  return (
    <MobileLayout>
      <PageHeader
        title="销售管理"
        rightSlot={
          <Link href="/sales/new">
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
            <Package size={48} className="text-muted-foreground/40" />
            <p className="text-muted-foreground text-sm">暂无销售记录</p>
            <Link href="/sales/new">
              <button className="bg-primary text-primary-foreground px-6 py-2 rounded-xl text-sm font-medium">
                新建销售单
              </button>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => (
              <Link key={order.id} href={`/sales/${order.id}`}>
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
                        {order.customerName ?? "散户"}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {formatDate(order.orderDate)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-base font-bold text-foreground">{formatMoney(order.totalAmount)}</p>
                      {order.debtAmount > 0 && (
                        <p className="text-xs text-orange-600">欠款 {formatMoney(order.debtAmount)}</p>
                      )}
                      {order.debtAmount === 0 && order.status === "completed" && (
                        <p className="text-xs text-green-600">已结清</p>
                      )}
                    </div>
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

export function NewSale() {
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();
  const { data: products = [] } = trpc.products.list.useQuery();
  const { data: customers = [] } = trpc.customers.list.useQuery();
  const { data: inventoryList = [] } = trpc.inventory.list.useQuery();

  const [customerId, setCustomerId] = useState<number | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [paidAmount, setPaidAmount] = useState("");
  const [remark, setRemark] = useState("");
  const [items, setItems] = useState<OrderItem[]>([]);
  const [showProductPicker, setShowProductPicker] = useState(false);

  const createMutation = trpc.sales.create.useMutation({
    onSuccess: () => {
      utils.sales.list.invalidate();
      utils.inventory.list.invalidate();
      utils.stats.dashboard.invalidate();
      utils.customers.list.invalidate();
      toast.success("销售单创建成功");
      navigate("/sales");
    },
    onError: (e) => toast.error(e.message),
  });

  const totalAmount = items.reduce((sum, i) => sum + i.subtotal, 0);

  const getStock = (productId: number) => {
    return inventoryList.find((i) => i.productId === productId)?.quantity ?? 0;
  };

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
      unitPrice: fenToYuan(p.salePrice),
      subtotal: p.salePrice,
      costPrice: p.costPrice,
    }]);
    setShowProductPicker(false);
  };

  const updateItem = (idx: number, field: "quantity" | "unitPrice", value: string) => {
    const newItems = [...items];
    const item = { ...newItems[idx] };
    if (field === "quantity") {
      const stock = getStock(item.productId);
      const qty = Math.max(1, parseInt(value) || 1);
      if (qty > stock) {
        toast.warning(`库存不足，当前库存 ${stock}`);
        item.quantity = stock > 0 ? stock : 1;
      } else {
        item.quantity = qty;
      }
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
      customerId: customerId ?? undefined,
      customerName: customerName || undefined,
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
        costPrice: i.costPrice,
      })),
    });
  };

  return (
    <MobileLayout showNav={false}>
      <PageHeader title="新建销售单" showBack />

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
        {/* 客户选择 */}
        <div className="bg-card rounded-xl border border-border p-4">
          <h3 className="text-sm font-semibold text-foreground mb-3">客户信息</h3>
          <div className="space-y-3">
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">选择客户</label>
              <select
                value={customerId ?? ""}
                onChange={(e) => {
                  const id = parseInt(e.target.value);
                  setCustomerId(isNaN(id) ? null : id);
                  const c = customers.find((c) => c.id === id);
                  if (c) setCustomerName(c.name);
                  else setCustomerName("");
                }}
                className="form-input"
              >
                <option value="">-- 散户/手动输入 --</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}{c.receivable > 0 ? ` (欠款${formatMoney(c.receivable)})` : ""}
                  </option>
                ))}
              </select>
            </div>
            {!customerId && (
              <div>
                <label className="text-xs text-muted-foreground mb-1.5 block">客户名称</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="输入客户名称（可选）"
                  className="form-input"
                />
              </div>
            )}
          </div>
        </div>

        {/* 产品明细 */}
        <div className="bg-card rounded-xl border border-border p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-foreground">销售明细</h3>
            <button
              onClick={() => setShowProductPicker(true)}
              className="flex items-center gap-1 text-xs text-primary font-medium bg-primary/10 px-3 py-1.5 rounded-lg active:scale-[0.95] transition-transform"
            >
              <Plus size={14} /> 添加产品
            </button>
          </div>

          {items.length === 0 ? (
            <p className="text-center text-muted-foreground text-sm py-6">点击"添加产品"选择销售商品</p>
          ) : (
            <div className="space-y-3">
              {items.map((item, idx) => (
                <div key={idx} className="border border-border rounded-lg p-3">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <p className="text-sm font-medium text-foreground">{item.productName}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.spec} · 库存: {getStock(item.productId)}
                      </p>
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
                      <label className="text-xs text-muted-foreground block mb-1">售价(元)</label>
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
                      <p className="text-sm font-semibold text-primary py-1.5">{formatMoney(item.subtotal)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 收款信息 */}
        <div className="bg-card rounded-xl border border-border p-4">
          <h3 className="text-sm font-semibold text-foreground mb-3">收款信息</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">应收金额</span>
              <span className="text-base font-bold text-foreground">{formatMoney(totalAmount)}</span>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">实收金额（元，留空表示全额收清）</label>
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
            {paidAmount && yuanToFen(paidAmount) < totalAmount && (
              <div className="bg-orange-50 rounded-lg p-2 flex items-center gap-2">
                <Wallet size={14} className="text-orange-500 shrink-0" />
                <p className="text-xs text-orange-700">
                  欠款 {formatMoney(totalAmount - yuanToFen(paidAmount))}，将计入客户应收账款
                </p>
              </div>
            )}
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
          <span className="text-sm text-muted-foreground">应收合计</span>
          <span className="text-lg font-bold text-primary">{formatMoney(totalAmount)}</span>
        </div>
        <button
          onClick={handleSubmit}
          disabled={createMutation.isPending || items.length === 0}
          className="w-full bg-primary text-primary-foreground rounded-xl py-3 font-semibold disabled:opacity-60 active:scale-[0.98] transition-transform"
        >
          {createMutation.isPending ? "提交中..." : "确认销售"}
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
              {products.map((p) => {
                const stock = getStock(p.id);
                return (
                  <button
                    key={p.id}
                    onClick={() => stock > 0 ? addProduct(p) : toast.error("库存不足")}
                    className={`w-full text-left rounded-xl p-3 flex items-center justify-between active:scale-[0.98] transition-transform ${
                      stock > 0 ? "bg-muted" : "bg-gray-50 opacity-60"
                    }`}
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground">{p.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {p.spec} · 售价 {formatMoney(p.salePrice)} · 库存 {stock}
                      </p>
                    </div>
                    {stock > 0 ? (
                      <Plus size={18} className="text-primary shrink-0" />
                    ) : (
                      <span className="text-xs text-destructive shrink-0">缺货</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </MobileLayout>
  );
}

export function SaleDetail() {
  const [location] = useLocation();
  const id = parseInt(location.split("/").pop() ?? "0");
  const utils = trpc.useUtils();
  const [showCollect, setShowCollect] = useState(false);
  const [collectAmount, setCollectAmount] = useState("");

  const { data: order, isLoading } = trpc.sales.getById.useQuery({ id }, { enabled: !!id });

  const deleteMutation = trpc.sales.delete.useMutation({
    onSuccess: () => {
      utils.sales.list.invalidate();
      utils.inventory.list.invalidate();
      utils.stats.dashboard.invalidate();
      utils.customers.list.invalidate();
      toast.success("销售单已撤销");
      window.history.back();
    },
    onError: (e) => toast.error(e.message),
  });

  const collectMutation = trpc.sales.collectPayment.useMutation({
    onSuccess: () => {
      utils.sales.getById.invalidate({ id });
      utils.stats.dashboard.invalidate();
      utils.customers.list.invalidate();
      setShowCollect(false);
      setCollectAmount("");
      toast.success("收款成功");
    },
    onError: (e) => toast.error(e.message),
  });

  if (isLoading) {
    return (
      <MobileLayout showNav={false}>
        <PageHeader title="销售单详情" showBack />
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 rounded-full border-3 border-primary border-t-transparent animate-spin" />
        </div>
      </MobileLayout>
    );
  }

  if (!order) {
    return (
      <MobileLayout showNav={false}>
        <PageHeader title="销售单详情" showBack />
        <p className="text-center text-muted-foreground py-12">订单不存在</p>
      </MobileLayout>
    );
  }

  return (
    <MobileLayout showNav={false}>
      <PageHeader
        title="销售单详情"
        showBack
        rightSlot={
          order.status !== "cancelled" && (
            <button
              onClick={() => {
                if (confirm("确定撤销此销售单？库存将相应恢复。")) {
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
            <span className="text-xs text-muted-foreground">客户</span>
            <span className="text-sm font-medium text-foreground">{order.customerName ?? "散户"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-xs text-muted-foreground">销售日期</span>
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
          <h3 className="text-sm font-semibold text-foreground mb-3">销售明细</h3>
          <div className="space-y-2">
            {order.items.map((item) => (
              <div key={item.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">{item.productName}</p>
                  <p className="text-xs text-muted-foreground">{item.spec} · {formatMoney(item.unitPrice)}/{item.unit}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-foreground">×{item.quantity}</p>
                  <p className="text-xs text-primary">{formatMoney(item.subtotal)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 金额汇总 */}
        <div className="bg-card rounded-xl border border-border p-4 space-y-2">
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">应收金额</span>
            <span className="text-base font-bold text-foreground">{formatMoney(order.totalAmount)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">已收金额</span>
            <span className="text-sm text-green-600 font-medium">{formatMoney(order.paidAmount)}</span>
          </div>
          {order.debtAmount > 0 && (
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">欠款金额</span>
              <span className="text-sm text-orange-600 font-bold">{formatMoney(order.debtAmount)}</span>
            </div>
          )}
        </div>

        {/* 收款按钮 */}
        {order.debtAmount > 0 && order.status !== "cancelled" && (
          <button
            onClick={() => setShowCollect(true)}
            className="w-full bg-green-600 text-white rounded-xl py-3 font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
          >
            <Wallet size={18} />
            收款 {formatMoney(order.debtAmount)}
          </button>
        )}
      </div>

      {/* 收款弹窗 */}
      {showCollect && (
        <div className="fixed inset-0 z-50 flex items-end" style={{ maxWidth: 480, left: "50%", transform: "translateX(-50%)" }}>
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowCollect(false)} />
          <div className="relative w-full bg-card rounded-t-2xl p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-foreground">收款</h2>
              <button onClick={() => setShowCollect(false)} className="p-1 rounded-lg hover:bg-muted">
                <X size={20} className="text-muted-foreground" />
              </button>
            </div>
            <p className="text-sm text-muted-foreground mb-3">
              欠款金额：<span className="text-orange-600 font-bold">{formatMoney(order.debtAmount)}</span>
            </p>
            <div className="mb-4">
              <label className="text-xs text-muted-foreground mb-1.5 block">收款金额（元）</label>
              <input
                type="number"
                value={collectAmount}
                onChange={(e) => setCollectAmount(e.target.value)}
                placeholder={fenToYuan(order.debtAmount)}
                step="0.01"
                min="0.01"
                className="form-input"
                autoFocus
              />
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setCollectAmount(fenToYuan(order.debtAmount))}
                className="flex-1 border border-border rounded-xl py-2.5 text-sm font-medium text-foreground active:scale-[0.98] transition-transform"
              >
                全额收清
              </button>
              <button
                onClick={() => {
                  if (!collectAmount || parseFloat(collectAmount) <= 0) {
                    toast.error("请输入收款金额");
                    return;
                  }
                  collectMutation.mutate({ orderId: order.id, amount: yuanToFen(collectAmount) });
                }}
                disabled={collectMutation.isPending}
                className="flex-1 bg-green-600 text-white rounded-xl py-2.5 text-sm font-semibold disabled:opacity-60 active:scale-[0.98] transition-transform"
              >
                {collectMutation.isPending ? "处理中..." : "确认收款"}
              </button>
            </div>
          </div>
        </div>
      )}
    </MobileLayout>
  );
}
