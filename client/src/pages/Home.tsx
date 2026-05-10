import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { formatMoney } from "@/lib/utils";
import {
  AlertTriangle,
  BarChart3,
  ChevronRight,
  Package,
  PlusCircle,
  ShoppingCart,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { Link } from "wouter";
import MobileLayout from "@/components/MobileLayout";

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();
  const { data: stats, isLoading: statsLoading } = trpc.stats.dashboard.useQuery(undefined, {
    enabled: isAuthenticated,
    refetchInterval: 30000,
  });

  if (loading) {
    return (
      <div className="mobile-container flex items-center justify-center min-h-dvh">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          <p className="text-muted-foreground text-sm">加载中...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="mobile-container flex flex-col items-center justify-center min-h-dvh px-6 gap-8">
        {/* Logo区域 */}
        <div className="text-center">
          <div className="w-20 h-20 rounded-2xl bg-primary flex items-center justify-center mx-auto mb-4 shadow-lg">
            <Package size={40} className="text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">面粉进销存</h1>
          <p className="text-muted-foreground mt-2 text-sm">陈克明面条面粉代理商专用</p>
        </div>

        {/* 功能介绍 */}
        <div className="w-full space-y-3">
          {[
            { icon: ShoppingCart, text: "进货管理 · 快速录入进货单" },
            { icon: Package, text: "销售管理 · 开单收款一步完成" },
            { icon: BarChart3, text: "库存管理 · 实时掌握库存动态" },
            { icon: TrendingUp, text: "数据统计 · 经营数据一目了然" },
          ].map(({ icon: Icon, text }) => (
            <div key={text} className="flex items-center gap-3 bg-card rounded-xl p-3 border border-border">
              <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <Icon size={18} className="text-primary" />
              </div>
              <span className="text-sm text-foreground">{text}</span>
            </div>
          ))}
        </div>

        {/* 登录按钮 */}
        <a
          href={getLoginUrl()}
          className="w-full bg-primary text-primary-foreground rounded-xl py-4 text-center font-semibold text-base shadow-lg active:scale-[0.98] transition-transform block"
        >
          立即登录
        </a>
      </div>
    );
  }

  const quickActions = [
    { icon: ShoppingCart, label: "新建进货", href: "/purchases/new", color: "bg-blue-50 text-blue-600" },
    { icon: Package, label: "新建销售", href: "/sales/new", color: "bg-green-50 text-green-600" },
    { icon: BarChart3, label: "库存查询", href: "/inventory", color: "bg-orange-50 text-orange-600" },
    { icon: Users, label: "客户管理", href: "/contacts/customers", color: "bg-purple-50 text-purple-600" },
  ];

  return (
    <MobileLayout>
      {/* 顶部头部 */}
      <header className="bg-primary text-primary-foreground px-4 pt-4 pb-6">
        <div className="flex items-center justify-between mb-1">
          <div>
            <p className="text-primary-foreground/70 text-xs">欢迎回来</p>
            <h1 className="text-lg font-bold">{user?.name ?? "经销商"}</h1>
          </div>
          <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
            <span className="text-sm font-bold">{user?.name?.charAt(0) ?? "U"}</span>
          </div>
        </div>
        <p className="text-primary-foreground/60 text-xs">
          {new Date().toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric", weekday: "long" })}
        </p>
      </header>

      {/* 统计卡片 */}
      <div className="px-4 -mt-3">
        <div className="bg-card rounded-2xl shadow-md border border-border p-4 grid grid-cols-2 gap-4">
          <StatItem
            label="今日销售额"
            value={statsLoading ? "..." : formatMoney(stats?.todaySales ?? 0)}
            icon={<TrendingUp size={16} className="text-green-500" />}
            highlight
          />
          <StatItem
            label="本月销售额"
            value={statsLoading ? "..." : formatMoney(stats?.monthSales ?? 0)}
            icon={<BarChart3 size={16} className="text-blue-500" />}
          />
          <StatItem
            label="应收账款"
            value={statsLoading ? "..." : formatMoney(stats?.totalReceivable ?? 0)}
            icon={<Wallet size={16} className="text-orange-500" />}
          />
          <StatItem
            label="本月利润"
            value={statsLoading ? "..." : formatMoney(stats?.monthProfit ?? 0)}
            icon={<TrendingUp size={16} className="text-primary" />}
          />
        </div>
      </div>

      {/* 库存预警 */}
      {(stats?.alertCount ?? 0) > 0 && (
        <div className="px-4 mt-4">
          <Link href="/inventory">
            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 flex items-center gap-3 active:scale-[0.98] transition-transform">
              <AlertTriangle size={20} className="text-yellow-600 shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-medium text-yellow-800">
                  {stats?.alertCount} 个产品库存不足
                </p>
                <p className="text-xs text-yellow-600">点击查看详情</p>
              </div>
              <ChevronRight size={16} className="text-yellow-500" />
            </div>
          </Link>
        </div>
      )}

      {/* 快捷操作 */}
      <div className="px-4 mt-4">
        <h2 className="text-sm font-semibold text-foreground mb-3">快捷操作</h2>
        <div className="grid grid-cols-4 gap-3">
          {quickActions.map(({ icon: Icon, label, href, color }) => (
            <Link key={href} href={href}>
              <button className="flex flex-col items-center gap-2 active:scale-[0.95] transition-transform w-full">
                <div className={`w-12 h-12 rounded-xl ${color} flex items-center justify-center shadow-sm`}>
                  <Icon size={22} />
                </div>
                <span className="text-xs text-foreground font-medium text-center leading-tight">{label}</span>
              </button>
            </Link>
          ))}
        </div>
      </div>

      {/* 本月数据 */}
      <div className="px-4 mt-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-foreground">本月概览</h2>
          <Link href="/stats">
            <span className="text-xs text-primary flex items-center gap-0.5">
              查看报表 <ChevronRight size={12} />
            </span>
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-card rounded-xl p-3 border border-border">
            <p className="text-xs text-muted-foreground mb-1">本月进货额</p>
            <p className="text-base font-bold text-foreground">
              {statsLoading ? "..." : formatMoney(stats?.monthPurchase ?? 0)}
            </p>
          </div>
          <div className="bg-card rounded-xl p-3 border border-border">
            <p className="text-xs text-muted-foreground mb-1">本月利润</p>
            <p className="text-base font-bold text-primary">
              {statsLoading ? "..." : formatMoney(stats?.monthProfit ?? 0)}
            </p>
          </div>
        </div>
      </div>

      {/* 底部菜单入口 */}
      <div className="px-4 mt-4 mb-2">
        <h2 className="text-sm font-semibold text-foreground mb-3">功能菜单</h2>
        <div className="space-y-2">
          {[
            { icon: ShoppingCart, label: "进货管理", sub: "查看所有进货记录", href: "/purchases", color: "text-blue-500 bg-blue-50" },
            { icon: Package, label: "销售管理", sub: "查看所有销售记录", href: "/sales", color: "text-green-500 bg-green-50" },
            { icon: BarChart3, label: "库存管理", sub: "实时库存与流水", href: "/inventory", color: "text-orange-500 bg-orange-50" },
            { icon: Users, label: "联系人管理", sub: "客户与供应商", href: "/contacts", color: "text-purple-500 bg-purple-50" },
            { icon: TrendingUp, label: "数据报表", sub: "销售趋势与利润分析", href: "/stats", color: "text-primary bg-primary/10" },
          ].map(({ icon: Icon, label, sub, href, color }) => (
            <Link key={href} href={href}>
              <div className="bg-card rounded-xl p-3 border border-border flex items-center gap-3 active:scale-[0.98] transition-transform">
                <div className={`w-9 h-9 rounded-lg ${color} flex items-center justify-center shrink-0`}>
                  <Icon size={18} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground">{sub}</p>
                </div>
                <ChevronRight size={16} className="text-muted-foreground shrink-0" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </MobileLayout>
  );
}

function StatItem({
  label,
  value,
  icon,
  highlight = false,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  highlight?: boolean;
}) {
  return (
    <div>
      <div className="flex items-center gap-1 mb-1">
        {icon}
        <span className="text-xs text-muted-foreground">{label}</span>
      </div>
      <p className={`text-base font-bold ${highlight ? "text-primary" : "text-foreground"}`}>
        {value}
      </p>
    </div>
  );
}
