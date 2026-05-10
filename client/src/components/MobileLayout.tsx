import BottomNav from "./BottomNav";

interface MobileLayoutProps {
  children: React.ReactNode;
  showNav?: boolean;
}

export default function MobileLayout({ children, showNav = true }: MobileLayoutProps) {
  return (
    <div className="mobile-container">
      <div className="min-h-dvh flex flex-col">
        <main className="flex-1 flex flex-col">
          {children}
        </main>
        {showNav && <div className="bottom-nav-spacer" />}
      </div>
      {showNav && <BottomNav />}
    </div>
  );
}
