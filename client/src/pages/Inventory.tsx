import { trpc } from "@/lib/trpc";
import { changeTypeLabels, formatDateTime, formatMoney } from "@/lib/utils";
import { AlertTriangle, BarChart3, ClipboardList, Package, X } from "lucide-react";
import { useState } from "react";
import MobileLayout from "@/components/MobileLayout";
import PageHeader from "@/components/PageHeader";
import { toast } from "sonner";

type Tab = "stock" | "logs";

export default function Inventory() {
  const [tab, setTab] = useState<Tab>("stock");
  const [showAdjust, setShowAdjust] = useState(false);
  const [adjustProductId, setAdjustProductId] = useState<number | null>(null);
  const [adjustQty, setAdjustQty] = useState("");
  const [adjustRemark, setAdjustRemark] = useState("");

  const utils = trpc.useUtils();
  const { data: inventoryList = [], isLoading: stockLoading } = trpc.inventory.list.useQuery();
  const { data: logs = [], isLoading: logsLoading } = trpc.inventory.logs.useQuery({ limit: 100 }, { enabled: tab === "logs" });

  const adjustMutation = trpc.inventory.adjust.useMutation({
    onSuccess: () => {
      utils.inventory.list.invalidate();
      utils.inventory.logs.invalidate();
      setShowAdjust(false);
      setAdjustQty("");
      setAdjustRemark("");
      setAdjustProductId(null);
      toast.success("库存调整成功");
    },
    onError: (e) => toast.error(e.message),
  });

  const alertItems = inventoryList.filter((i) => i.quantity <= i.alertStock);

  const handleAdjust = () => {
    if (!adjustProductId) return;
    const qty = parseInt(adjustQty);
    if (isNaN(qty) || qty === 0) { toast.error("请输入有效的调整数量（正数增加，负数减少）"); return; }
    adjustMutation.mutate({ productId: adjustProductId, quantity: qty, remark: adjustRemark || undefined });
  };

  return (
    <MobileLayout>
      <PageHeader title="库存管理" />

      {/* Tab切换 */}
      <div className="px-4 py-2 bg-card border-b border-border">
        <div className="flex bg-muted rounded-lg p-1 gap-1">
          <button
            onClick={() => setTab("stock")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-md text-sm font-medium transition-colors ${
              tab === "stock" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
            }`}
          >
            <Package size={15} /> 库存列表
          </button>
          <button
            onClick={() => setTab("logs")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-md text-sm font-medium transition-colors ${
              tab === "logs" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
            }`}
          >
            <ClipboardList size={15} /> 流水记录
          </button>
        </div>
      </div>

      {tab === "stock" && (
        <div className="flex-1 overflow-y-auto px-4 py-3">
          {/* 预警提示 */}
          {alertItems.length > 0 && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 mb-3 flex items-center gap-2">
              <AlertTriangle size={16} className="text-yellow-600 shrink-0" />
              <p className="text-xs text-yellow-800">
                {alertItems.length} 个产品库存低于预警值，请及时补货
              </p>
            </div>
          )}

          {stockLoading ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 rounded-full border-3 border-primary border-t-transparent animate-spin" />
            </div>
          ) : inventoryList.length === 0 ? (
            <div className="flex flex-col items-center py-16 gap-3">
              <BarChart3 size={48} className="text-muted-foreground/40" />
              <p className="text-muted-foreground text-sm">暂无库存数据，请先添加产品</p>
            </div>
          ) : (
            <div className="space-y-2">
              {inventoryList.map((item) => {
                const isAlert = item.quantity <= item.alertStock;
                return (
                  <div
                    key={item.id}
                    className={`bg-card rounded-xl border p-4 shadow-sm ${isAlert ? "border-yellow-300" : "border-border"}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-sm font-semibold text-foreground truncate">{item.productName}</h3>
                          {item.brand && <span className="badge-red shrink-0">{item.brand}</span>}
                        </div>
                        <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                          {item.spec && <span>{item.spec}</span>}
                          {item.unit && <span>单位: {item.unit}</span>}
                          {item.category && <span>{item.category}</span>}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className={`text-xl font-bold ${isAlert ? "text-yellow-600" : "text-foreground"}`}>
                          {item.quantity}
                        </p>
                        <p className="text-xs text-muted-foreground">{item.unit ?? "件"}</p>
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
                      <div className="flex gap-4">
                        <div>
                          <p className="text-xs text-muted-foreground">预警值</p>
                          <p className="text-sm font-medium text-foreground">{item.alertStock}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">售价</p>
                          <p className="text-sm font-medium text-primary">{formatMoney(item.salePrice)}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          setAdjustProductId(item.productId);
                          setShowAdjust(true);
                        }}
                        className="text-xs text-primary bg-primary/10 px-3 py-1.5 rounded-lg font-medium active:scale-[0.95] transition-transform"
                      >
                        调整库存
                      </button>
                    </div>
                    {isAlert && (
                      <div className="mt-2 flex items-center gap-1">
                        <AlertTriangle size={12} className="text-yellow-600" />
                        <p className="text-xs text-yellow-700">库存不足，建议补货</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === "logs" && (
        <div className="flex-1 overflow-y-auto px-4 py-3">
          {logsLoading ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 rounded-full border-3 border-primary border-t-transparent animate-spin" />
            </div>
          ) : logs.length === 0 ? (
            <div className="flex flex-col items-center py-16 gap-3">
              <ClipboardList size={48} className="text-muted-foreground/40" />
              <p className="text-muted-foreground text-sm">暂无库存流水记录</p>
            </div>
          ) : (
            <div className="space-y-2">
              {logs.map((log) => (
                <div key={log.id} className="bg-card rounded-xl border border-border p-3 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{log.productName ?? `产品#${log.productId}`}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {formatDateTime(log.createdAt)} · {log.remark ?? ""}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`text-base font-bold ${log.changeQty > 0 ? "text-green-600" : "text-destructive"}`}>
                        {log.changeQty > 0 ? "+" : ""}{log.changeQty}
                      </p>
                      <p className="text-xs text-muted-foreground">余 {log.afterQty}</p>
                    </div>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      log.changeType === "purchase" ? "bg-blue-50 text-blue-700" :
                      log.changeType === "sale" ? "bg-green-50 text-green-700" :
                      "bg-gray-100 text-gray-600"
                    }`}>
                      {changeTypeLabels[log.changeType]}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 库存调整弹窗 */}
      {showAdjust && (
        <div className="fixed inset-0 z-50 flex items-end" style={{ maxWidth: 480, left: "50%", transform: "translateX(-50%)" }}>
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowAdjust(false)} />
          <div className="relative w-full bg-card rounded-t-2xl p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-foreground">调整库存</h2>
              <button onClick={() => setShowAdjust(false)} className="p-1 rounded-lg hover:bg-muted">
                <X size={20} className="text-muted-foreground" />
              </button>
            </div>
            {adjustProductId && (
              <p className="text-sm text-muted-foreground mb-3">
                当前库存：{inventoryList.find((i) => i.productId === adjustProductId)?.quantity ?? 0}
              </p>
            )}
            <div className="space-y-3 mb-4">
              <div>
                <label className="text-xs text-muted-foreground mb-1.5 block">调整数量（正数增加，负数减少）</label>
                <input
                  type="number"
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value)}
                  placeholder="如：10 或 -5"
                  className="form-input"
                  autoFocus
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1.5 block">备注</label>
                <input
                  type="text"
                  value={adjustRemark}
                  onChange={(e) => setAdjustRemark(e.target.value)}
                  placeholder="如：盘点调整"
                  className="form-input"
                />
              </div>
            </div>
            <button
              onClick={handleAdjust}
              disabled={adjustMutation.isPending}
              className="w-full bg-primary text-primary-foreground rounded-xl py-3 font-semibold disabled:opacity-60 active:scale-[0.98] transition-transform"
            >
              {adjustMutation.isPending ? "调整中..." : "确认调整"}
            </button>
          </div>
        </div>
      )}
    </MobileLayout>
  );
}
