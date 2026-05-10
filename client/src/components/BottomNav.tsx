import { BarChart3, Home, Package, ShoppingCart, Users } from "lucide-react";
import { Link, useLocation } from "wouter";

const navItems = [
  { path: "/", icon: Home, label: "首页" },
  { path: "/purchases", icon: ShoppingCart, label: "进货" },
  { path: "/sales", icon: Package, label: "销售" },
  { path: "/inventory", icon: BarChart3, label: "库存" },
  { path: "/contacts", icon: Users, label: "联系人" },
];

export default function BottomNav() {
  const [location] = useLocation();

  return (
    <nav className="bottom-nav">
      <div className="flex items-center justify-around py-2">
        {navItems.map(({ path, icon: Icon, label }) => {
          const isActive = path === "/" ? location === "/" : location.startsWith(path);
          return (
            <Link key={path} href={path}>
              <button className="flex flex-col items-center gap-0.5 px-3 py-1 min-w-[56px]">
                <Icon
                  size={22}
                  className={isActive ? "text-primary" : "text-muted-foreground"}
                  strokeWidth={isActive ? 2.5 : 1.8}
                />
                <span
                  className={`text-[10px] font-medium ${
                    isActive ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  {label}
                </span>
              </button>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
