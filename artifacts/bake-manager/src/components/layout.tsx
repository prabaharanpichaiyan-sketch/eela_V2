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
} from "lucide-react";
import { Button } from "./ui/button";
import { Sheet, SheetContent } from "./ui/sheet";
import { useState } from "react";
import { CalendarPanel } from "./calendar-panel";

const navItems = [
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

function SidebarNav({ onCalendarOpen }: { onCalendarOpen: () => void }) {
  const [location] = useLocation();
  const { logout } = useAuth();

  return (
    <div className="flex flex-col h-full bg-white/80 backdrop-blur-sm border-r border-border/50">
      <div className="p-6 pb-4">
        <h2 className="text-xl font-bold text-primary tracking-tight">Bake Manager</h2>
        <p className="text-[11px] text-muted-foreground mt-0.5">Kitchen companion</p>
      </div>

      <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = location === item.href;
          return (
            <Link key={item.name} href={item.href} className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-[13px] font-medium ${isActive ? "bg-primary text-white shadow-sm shadow-primary/25" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
              <item.icon className="h-[18px] w-[18px]" />
              {item.name}
            </Link>
          );
        })}
        <div className="pt-2">
          <button
            onClick={onCalendarOpen}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-[13px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground w-full"
          >
            <CalendarDays className="h-[18px] w-[18px]" />
            Schedule
          </button>
        </div>
      </nav>

      <div className="p-3 border-t border-border/50">
        <Button variant="ghost" className="w-full justify-start gap-3 text-muted-foreground hover:text-foreground rounded-xl text-[13px] h-10" onClick={() => logout()}>
          <LogOut className="h-[18px] w-[18px]" />
          Log out
        </Button>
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
  ];

  const isMoreActive = moreItems.some(item => location === item.href);

  return (
    <>
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-xl border-t border-border/40 safe-area-bottom">
        <div className="flex items-stretch">
          {bottomTabs.map((item) => {
            const isActive = location === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex-1 flex flex-col items-center justify-center py-2 pt-2.5 gap-0.5 transition-all ${
                  isActive 
                    ? "text-primary" 
                    : "text-muted-foreground/70"
                }`}
              >
                <div className={`p-1 rounded-xl transition-all ${isActive ? 'bg-primary/10' : ''}`}>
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
            <div className="p-1 rounded-xl">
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
            <div className={`p-1 rounded-xl transition-all ${isMoreActive ? 'bg-primary/10' : ''}`}>
              <MoreHorizontal className="h-5 w-5" />
            </div>
            <span className={`text-[10px] font-medium ${isMoreActive ? 'font-semibold' : ''}`}>More</span>
          </button>
        </div>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" className="rounded-t-3xl px-0 pb-safe bg-white" hideClose>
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
                  className={`flex items-center gap-4 px-4 py-3.5 rounded-2xl text-[15px] font-medium transition-all ${
                    isActive 
                      ? "bg-primary/8 text-primary" 
                      : "text-foreground active:bg-muted"
                  }`}
                >
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${isActive ? 'bg-primary/15' : 'bg-muted'}`}>
                    <item.icon className="h-[18px] w-[18px]" />
                  </div>
                  {item.name}
                </Link>
              );
            })}
            <div className="border-t border-border/50 my-3" />
            <button
              onClick={() => { logout(); setMoreOpen(false); }}
              className="flex items-center gap-4 px-4 py-3.5 rounded-2xl text-[15px] font-medium text-muted-foreground w-full active:bg-muted"
            >
              <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-muted">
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
        <main className="flex-1 overflow-y-auto p-4 md:p-8 pb-20 md:pb-8">
          <div className="max-w-6xl mx-auto space-y-6">
            {children}
          </div>
        </main>

        <BottomTabBar onCalendarOpen={() => setCalendarOpen(true)} />
      </div>

      <div className={`hidden md:block transition-all duration-300 ease-in-out overflow-hidden ${calendarOpen ? 'w-72' : 'w-0'}`}>
        <div className="w-72 h-full bg-white border-l border-border/50">
          <CalendarPanel onClose={() => setCalendarOpen(false)} />
        </div>
      </div>

      <Sheet open={calendarOpen} onOpenChange={setCalendarOpen}>
        <SheetContent side="right" className="w-[320px] p-0 md:hidden bg-white" hideClose>
          <CalendarPanel onClose={() => setCalendarOpen(false)} />
        </SheetContent>
      </Sheet>
    </div>
  );
}
