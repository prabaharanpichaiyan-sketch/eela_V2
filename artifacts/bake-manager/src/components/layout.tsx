import { Link, useLocation } from "wouter";
import { useAuth } from "@workspace/replit-auth-web";
import { 
  LayoutDashboard, 
  Package, 
  Receipt, 
  CakeSlice, 
  Users, 
  ShoppingCart, 
  CreditCard,
  LogOut,
  MoreHorizontal,
  CalendarDays,
  Bell,
  Settings,
  CakeSlice as Logo,
} from "lucide-react";
import { Button } from "./ui/button";
import { Sheet, SheetContent } from "./ui/sheet";
import { useState } from "react";
import { CalendarPanel } from "./calendar-panel";
import { useGetLowStockItems, useListOrders } from "@workspace/api-client-react";

const mainNavItems = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Orders", href: "/orders", icon: ShoppingCart },
  { name: "Customers", href: "/customers", icon: Users },
  { name: "Products", href: "/products", icon: CakeSlice },
  { name: "Inventory", href: "/stock", icon: Package },
  { name: "Expenses", href: "/expenses", icon: Receipt },
  { name: "Payments", href: "/payments", icon: CreditCard },
];

const bottomTabs = [
  { name: "Home", href: "/", icon: LayoutDashboard },
  { name: "Orders", href: "/orders", icon: ShoppingCart },
  { name: "Products", href: "/products", icon: CakeSlice },
  { name: "Stock", href: "/stock", icon: Package },
];

function useNotificationCount() {
  const { data: lowStock } = useGetLowStockItems();
  const { data: orders } = useListOrders();
  const pendingOrders = orders?.filter(o => o.status === "pending").length || 0;
  const lowStockCount = lowStock?.length || 0;
  return pendingOrders + lowStockCount;
}

function SidebarNav({ onCalendarOpen }: { onCalendarOpen: () => void }) {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const notifCount = useNotificationCount();

  return (
    <div className="flex flex-col h-full bg-card border-r border-border">
      <div className="px-5 pt-6 pb-5 flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-md bg-primary flex items-center justify-center">
          <Logo className="h-5 w-5 text-primary-foreground" />
        </div>
        <div>
          <h2 className="text-[15px] font-bold text-foreground tracking-tight leading-none">Bake Manager</h2>
          <p className="text-[10px] text-muted-foreground mt-0.5">v1.0</p>
        </div>
      </div>

      <nav className="flex-1 px-3 overflow-y-auto">
        <div className="space-y-0.5">
          {mainNavItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-md transition-all text-[13px] font-medium ${
                  isActive
                    ? "bg-primary/10 text-primary font-semibold"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <item.icon className="h-[18px] w-[18px]" />
                {item.name}
              </Link>
            );
          })}
          <button
            onClick={onCalendarOpen}
            className="flex items-center gap-3 px-3 py-2.5 rounded-md transition-all text-[13px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground w-full"
          >
            <CalendarDays className="h-[18px] w-[18px]" />
            Calendar
          </button>
        </div>

        <div className="mt-6 pt-4 border-t border-border">
          <p className="px-3 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Account</p>
          <div className="space-y-0.5">
            <Link
              href="/settings"
              className={`flex items-center gap-3 px-3 py-2.5 rounded-md transition-all text-[13px] font-medium ${
                location === "/settings"
                  ? "bg-primary/10 text-primary font-semibold"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <Settings className="h-[18px] w-[18px]" />
              Settings
            </Link>
            <Link
              href="/notifications"
              className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-md transition-all text-[13px] font-medium w-full ${
                location === "/notifications"
                  ? "bg-primary/10 text-primary font-semibold"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <span className="flex items-center gap-3">
                <Bell className="h-[18px] w-[18px]" />
                Notifications
              </span>
              {notifCount > 0 && (
                <span className="min-w-5 h-5 px-1.5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">
                  {notifCount > 99 ? "99+" : notifCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </nav>

      <div className="px-3 py-3 border-t border-border">
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
            {user?.username?.[0]?.toUpperCase() || "C"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-semibold text-foreground truncate">{user?.username || "Chef"}</p>
            <p className="text-[10px] text-muted-foreground truncate">Home Baker</p>
          </div>
          <button
            onClick={() => logout()}
            className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            title="Log out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

function TopBar() {
  const { user } = useAuth();
  const notifCount = useNotificationCount();

  return (
    <div className="hidden md:flex items-center justify-end gap-3 px-6 py-3 border-b border-border bg-card">
      <Link href="/notifications" className="relative p-2 rounded-md hover:bg-muted transition-colors text-muted-foreground hover:text-foreground">
        <Bell className="h-5 w-5" />
        {notifCount > 0 && (
          <span className="absolute top-1 right-1 min-w-4 h-4 px-1 rounded-full bg-primary text-primary-foreground text-[9px] font-bold flex items-center justify-center">
            {notifCount > 99 ? "99+" : notifCount}
          </span>
        )}
      </Link>
      <div className="flex items-center gap-2.5 pl-2 border-l border-border">
        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
          {user?.username?.[0]?.toUpperCase() || "C"}
        </div>
        <div>
          <p className="text-[13px] font-semibold text-foreground leading-none">{user?.username || "Chef"}</p>
          <p className="text-[10px] text-muted-foreground">Home Baker</p>
        </div>
      </div>
    </div>
  );
}

function MobileHeader() {
  const notifCount = useNotificationCount();

  return (
    <div className="md:hidden flex items-center justify-between px-4 py-3 bg-card border-b border-border">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center">
          <Logo className="h-4 w-4 text-primary-foreground" />
        </div>
        <span className="text-[15px] font-bold text-foreground">Bake Manager</span>
      </div>
      <div className="flex items-center gap-1">
        <Link href="/settings" className="p-2 rounded-md hover:bg-muted transition-colors text-muted-foreground">
          <Settings className="h-5 w-5" />
        </Link>
        <Link href="/notifications" className="relative p-2 rounded-md hover:bg-muted transition-colors text-muted-foreground">
          <Bell className="h-5 w-5" />
          {notifCount > 0 && (
            <span className="absolute top-1 right-1 min-w-4 h-4 px-1 rounded-full bg-primary text-primary-foreground text-[9px] font-bold flex items-center justify-center">
              {notifCount > 99 ? "99+" : notifCount}
            </span>
          )}
        </Link>
      </div>
    </div>
  );
}

function BottomTabBar({ onCalendarOpen }: { onCalendarOpen: () => void }) {
  const [location] = useLocation();
  const { logout } = useAuth();
  const [moreOpen, setMoreOpen] = useState(false);

  const moreItems = [
    { name: "Customers", href: "/customers", icon: Users },
    { name: "Expenses", href: "/expenses", icon: Receipt },
    { name: "Payments", href: "/payments", icon: CreditCard },
    { name: "Settings", href: "/settings", icon: Settings },
  ];

  const isMoreActive = moreItems.some(item => location === item.href);

  return (
    <>
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-xl border-t border-border safe-area-bottom">
        <div className="flex items-stretch">
          {bottomTabs.map((item) => {
            const isActive = location === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex-1 flex flex-col items-center justify-center py-2 pt-2.5 gap-0.5 transition-all ${
                  isActive ? "text-primary" : "text-muted-foreground/70"
                }`}
              >
                <div className={`p-1 rounded-md transition-all ${isActive ? 'bg-primary/10' : ''}`}>
                  <item.icon className={`h-5 w-5 transition-all ${isActive ? 'scale-105' : ''}`} />
                </div>
                <span className={`text-[10px] font-medium ${isActive ? 'font-semibold' : ''}`}>{item.name}</span>
              </Link>
            );
          })}
          <button
            onClick={onCalendarOpen}
            className="flex-1 flex flex-col items-center justify-center py-2 pt-2.5 gap-0.5 transition-all text-muted-foreground/70"
          >
            <div className="p-1 rounded-md">
              <CalendarDays className="h-5 w-5" />
            </div>
            <span className="text-[10px] font-medium">Schedule</span>
          </button>
          <button
            onClick={() => setMoreOpen(true)}
            className={`flex-1 flex flex-col items-center justify-center py-2 pt-2.5 gap-0.5 transition-all ${
              isMoreActive ? "text-primary" : "text-muted-foreground/70"
            }`}
          >
            <div className={`p-1 rounded-md transition-all ${isMoreActive ? 'bg-primary/10' : ''}`}>
              <MoreHorizontal className="h-5 w-5" />
            </div>
            <span className={`text-[10px] font-medium ${isMoreActive ? 'font-semibold' : ''}`}>More</span>
          </button>
        </div>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" className="rounded-t-3xl px-0 pb-safe bg-card" hideClose>
          <div className="px-6 pb-2">
            <div className="w-10 h-1 bg-muted rounded-full mx-auto mb-5" />
          </div>
          <nav className="px-4 space-y-1">
            {moreItems.map((item) => {
              const isActive = location === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setMoreOpen(false)}
                  className={`flex items-center gap-4 px-4 py-3.5 rounded-md text-[15px] font-medium transition-all ${
                    isActive 
                      ? "bg-primary/8 text-primary" 
                      : "text-foreground active:bg-muted"
                  }`}
                >
                  <div className={`w-9 h-9 rounded-md flex items-center justify-center ${isActive ? 'bg-primary/15' : 'bg-muted'}`}>
                    <item.icon className="h-[18px] w-[18px]" />
                  </div>
                  {item.name}
                </Link>
              );
            })}
            <div className="border-t border-border my-3" />
            <button
              onClick={() => { logout(); setMoreOpen(false); }}
              className="flex items-center gap-4 px-4 py-3.5 rounded-md text-[15px] font-medium text-muted-foreground w-full active:bg-muted"
            >
              <div className="w-9 h-9 rounded-md flex items-center justify-center bg-muted">
                <LogOut className="h-[18px] w-[18px]" />
              </div>
              Log out
            </button>
          </nav>
          <div className="h-4" />
        </SheetContent>
      </Sheet>
    </>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const [calendarOpen, setCalendarOpen] = useState(false);

  return (
    <div className="flex h-[100dvh] bg-background text-foreground overflow-hidden">
      <div className="hidden md:block w-60 flex-shrink-0 h-full">
        <SidebarNav onCalendarOpen={() => setCalendarOpen(true)} />
      </div>

      <div className="flex-1 flex flex-col h-full overflow-hidden">
        <MobileHeader />
        <TopBar />

        <main className="flex-1 overflow-y-auto p-4 md:p-6 pb-20 md:pb-6">
          <div className="max-w-6xl mx-auto space-y-6">
            {children}
          </div>
        </main>

        <BottomTabBar onCalendarOpen={() => setCalendarOpen(true)} />
      </div>

      <div className={`hidden md:block transition-all duration-300 ease-in-out overflow-hidden ${calendarOpen ? 'w-72' : 'w-0'}`}>
        <div className="w-72 h-full bg-card border-l border-border">
          <CalendarPanel onClose={() => setCalendarOpen(false)} />
        </div>
      </div>

      <div className="md:hidden">
        <Sheet open={calendarOpen} onOpenChange={setCalendarOpen}>
          <SheetContent side="right" className="w-[320px] p-0 bg-card" hideClose>
            <CalendarPanel onClose={() => setCalendarOpen(false)} />
          </SheetContent>
        </Sheet>
      </div>
    </div>
  );
}
