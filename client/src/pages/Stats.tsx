import { trpc } from "@/lib/trpc";
import { formatDate, formatMoney } from "@/lib/utils";
import { BarChart3, TrendingUp } from "lucide-react";
import { useState } from "react";
import MobileLayout from "@/components/MobileLayout";
import PageHeader from "@/components/PageHeader";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

type Period = "7d" | "30d" | "90d";

export default function Stats() {
  const [period, setPeriod] = useState<Period>("7d");

  const { data: dashboard } = trpc.stats.dashboard.useQuery(undefined, { refetchInterval: 60000 });
  const { data: trend = [] } = trpc.stats.salesTrend.useQuery(
    { days: period === "7d" ? 7 : period === "30d" ? 30 : 90 },
    { refetchInterval: 60000 }
  );

  // 格式化图表数据
  const chartData = trend.map((item) => ({
    date: formatDate(item.date),
    sales: Number(item.total) / 100,
    count: item.count,
  }));

  return (
    <MobileLayout>
      <PageHeader title="数据统计" subtitle="销售趋势与利润分析" />

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
        {/* 关键指标卡片 */}
        <div className="grid grid-cols-2 gap-3">
          <MetricCard
            label="本月销售额"
            value={formatMoney(dashboard?.monthSales ?? 0)}
            icon="📊"
            color="blue"
          />
          <MetricCard
            label="本月利润"
            value={formatMoney(dashboard?.monthProfit ?? 0)}
            icon="💰"
            color="green"
          />
          <MetricCard
            label="本月进货额"
            value={formatMoney(dashboard?.monthPurchase ?? 0)}
            icon="📦"
            color="orange"
          />
          <MetricCard
            label="应收账款"
            value={formatMoney(dashboard?.totalReceivable ?? 0)}
            icon="💳"
            color="red"
          />
        </div>

        {/* 销售趋势 */}
        <div className="bg-card rounded-xl border border-border p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <TrendingUp size={16} className="text-primary" />
              销售趋势
            </h3>
            <div className="flex gap-1">
              {(["7d", "30d", "90d"] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`text-xs px-2.5 py-1 rounded-lg font-medium transition-colors ${
                    period === p
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {p === "7d" ? "7天" : p === "30d" ? "30天" : "90天"}
                </button>
              ))}
            </div>
          </div>

          {chartData.length > 0 ? (
            <div className="h-64 -mx-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11 }}
                    stroke="var(--muted-foreground)"
                  />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    stroke="var(--muted-foreground)"
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      border: "1px solid var(--border)",
                      borderRadius: "8px",
                    }}
                    labelStyle={{ color: "var(--foreground)" }}
                    formatter={(value) => `¥${(value as number).toFixed(2)}`}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line
                    type="monotone"
                    dataKey="sales"
                    stroke="var(--primary)"
                    strokeWidth={2}
                    dot={{ fill: "var(--primary)", r: 3 }}
                    activeDot={{ r: 5 }}
                    name="销售额(元)"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-center text-muted-foreground text-sm py-8">暂无销售数据</p>
          )}
        </div>

        {/* 销售订单数 */}
        <div className="bg-card rounded-xl border border-border p-4">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 mb-4">
            <BarChart3 size={16} className="text-primary" />
            订单数量
          </h3>

          {chartData.length > 0 ? (
            <div className="h-64 -mx-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11 }}
                    stroke="var(--muted-foreground)"
                  />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    stroke="var(--muted-foreground)"
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      border: "1px solid var(--border)",
                      borderRadius: "8px",
                    }}
                    labelStyle={{ color: "var(--foreground)" }}
                    formatter={(value) => `${value}单`}
                  />
                  <Bar
                    dataKey="count"
                    fill="var(--chart-2)"
                    radius={[4, 4, 0, 0]}
                    name="订单数"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-center text-muted-foreground text-sm py-8">暂无订单数据</p>
          )}
        </div>

        {/* 统计摘要 */}
        <div className="bg-card rounded-xl border border-border p-4">
          <h3 className="text-sm font-semibold text-foreground mb-3">统计摘要</h3>
          <div className="space-y-2">
            <SummaryRow
              label="今日销售额"
              value={formatMoney(dashboard?.todaySales ?? 0)}
            />
            <SummaryRow
              label="本月销售额"
              value={formatMoney(dashboard?.monthSales ?? 0)}
            />
            <SummaryRow
              label="本月进货额"
              value={formatMoney(dashboard?.monthPurchase ?? 0)}
            />
            <SummaryRow
              label="本月利润"
              value={formatMoney(dashboard?.monthProfit ?? 0)}
              highlight
            />
            <SummaryRow
              label="应收账款"
              value={formatMoney(dashboard?.totalReceivable ?? 0)}
              warning
            />
            <SummaryRow
              label="库存预警"
              value={`${dashboard?.alertCount ?? 0} 个产品`}
              warning={dashboard?.alertCount ? true : false}
            />
          </div>
        </div>

        {/* 提示 */}
        <div className="bg-blue-50 rounded-xl border border-blue-200 p-3 mb-2">
          <p className="text-xs text-blue-700">
            💡 数据每小时自动更新一次，显示的是完成状态的订单数据。
          </p>
        </div>
      </div>
    </MobileLayout>
  );
}

function MetricCard({
  label,
  value,
  icon,
  color = "blue",
}: {
  label: string;
  value: string;
  icon: string;
  color?: "blue" | "green" | "orange" | "red";
}) {
  const bgColor = {
    blue: "bg-blue-50",
    green: "bg-green-50",
    orange: "bg-orange-50",
    red: "bg-red-50",
  }[color];

  const textColor = {
    blue: "text-blue-700",
    green: "text-green-700",
    orange: "text-orange-700",
    red: "text-red-700",
  }[color];

  return (
    <div className={`${bgColor} rounded-xl p-3 border border-${color}-200`}>
      <div className="flex items-center gap-2 mb-1">
        <span className="text-lg">{icon}</span>
        <p className={`text-xs font-medium ${textColor}`}>{label}</p>
      </div>
      <p className={`text-base font-bold ${textColor}`}>{value}</p>
    </div>
  );
}

function SummaryRow({
  label,
  value,
  highlight = false,
  warning = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
  warning?: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-border last:border-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span
        className={`text-sm font-semibold ${
          highlight ? "text-primary" : warning ? "text-orange-600" : "text-foreground"
        }`}
      >
        {value}
      </span>
    </div>
  );
}
