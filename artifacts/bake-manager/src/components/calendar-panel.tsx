import { useState, useMemo } from "react";
import { useListOrders } from "@workspace/api-client-react";
import { formatCurrency } from "@/lib/format";
import { ChevronLeft, ChevronRight, CalendarDays, Package, X } from "lucide-react";
import { Button } from "./ui/button";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function isSameDay(d1: Date, d2: Date) {
  return d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth() && d1.getDate() === d2.getDate();
}

function toDateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const statusDot: Record<string, string> = {
  pending: "bg-amber-400",
  confirmed: "bg-blue-400",
  completed: "bg-emerald-400",
  cancelled: "bg-red-400",
};

const statusLabel: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700",
  confirmed: "bg-blue-50 text-blue-700",
  completed: "bg-emerald-50 text-emerald-700",
  cancelled: "bg-red-50 text-red-600",
};

export function CalendarPanel({ onClose }: { onClose: () => void }) {
  const { data: orders } = useListOrders();
  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [selectedDate, setSelectedDate] = useState<Date>(today);

  const ordersByDate = useMemo(() => {
    const map = new Map<string, typeof orders>();
    orders?.forEach(order => {
      if (!order.deliveryDate) return;
      const parts = order.deliveryDate.split("-");
      if (parts.length !== 3) return;
      const key = order.deliveryDate;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(order);
    });
    return map;
  }, [orders]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(currentYear, currentMonth, 1);
    const startOffset = firstDay.getDay();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(currentYear, currentMonth, 0).getDate();

    const cells: Array<{ date: Date; isCurrentMonth: boolean }> = [];

    for (let i = startOffset - 1; i >= 0; i--) {
      cells.push({ date: new Date(currentYear, currentMonth - 1, daysInPrevMonth - i), isCurrentMonth: false });
    }
    for (let i = 1; i <= daysInMonth; i++) {
      cells.push({ date: new Date(currentYear, currentMonth, i), isCurrentMonth: true });
    }
    const remaining = 42 - cells.length;
    for (let i = 1; i <= remaining; i++) {
      cells.push({ date: new Date(currentYear, currentMonth + 1, i), isCurrentMonth: false });
    }
    return cells;
  }, [currentMonth, currentYear]);

  const prevMonth = () => {
    if (currentMonth === 0) { setCurrentMonth(11); setCurrentYear(y => y - 1); }
    else setCurrentMonth(m => m - 1);
  };

  const nextMonth = () => {
    if (currentMonth === 11) { setCurrentMonth(0); setCurrentYear(y => y + 1); }
    else setCurrentMonth(m => m + 1);
  };

  const selectedKey = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, "0")}-${String(selectedDate.getDate()).padStart(2, "0")}`;
  const selectedOrders = ordersByDate.get(selectedKey) || [];

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center">
            <CalendarDays className="h-4 w-4 text-primary" />
          </div>
          <h2 className="font-bold text-[15px]">Schedule</h2>
        </div>
        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl md:hidden" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="px-4 py-2">
        <div className="flex items-center justify-between mb-3">
          <button onClick={prevMonth} className="p-1.5 rounded-lg hover:bg-muted transition-colors">
            <ChevronLeft className="h-4 w-4 text-muted-foreground" />
          </button>
          <span className="text-sm font-semibold">{MONTHS[currentMonth]} {currentYear}</span>
          <button onClick={nextMonth} className="p-1.5 rounded-lg hover:bg-muted transition-colors">
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-0">
          {DAYS.map(d => (
            <div key={d} className="text-center text-[10px] font-medium text-muted-foreground py-1">{d}</div>
          ))}
          {calendarDays.map(({ date, isCurrentMonth }, idx) => {
            const key = toDateKey(date);
            const dayOrders = ordersByDate.get(key) || [];
            const isToday = isSameDay(date, today);
            const isSelected = isSameDay(date, selectedDate);
            const hasOrders = dayOrders.length > 0;
            const hasPending = dayOrders.some(o => o.status === "pending" || o.status === "confirmed");

            return (
              <button
                key={idx}
                onClick={() => setSelectedDate(date)}
                className={`relative flex flex-col items-center justify-center h-9 rounded-xl text-xs transition-all
                  ${!isCurrentMonth ? "text-muted-foreground/30" : ""}
                  ${isSelected ? "bg-primary text-white font-bold shadow-sm shadow-primary/25" : ""}
                  ${isToday && !isSelected ? "font-bold text-primary" : ""}
                  ${!isSelected && isCurrentMonth ? "hover:bg-muted" : ""}
                `}
              >
                {date.getDate()}
                {hasOrders && (
                  <div className="absolute bottom-0.5 flex gap-0.5">
                    {hasPending ? (
                      <span className={`w-1 h-1 rounded-full ${isSelected ? "bg-white" : "bg-amber-400"}`} />
                    ) : null}
                    <span className={`w-1 h-1 rounded-full ${isSelected ? "bg-white/70" : "bg-primary/50"}`} />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-4 border-t border-border/50 mt-1">
        <div className="py-3">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            {selectedDate.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}
          </p>
        </div>

        {selectedOrders.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground">
            <Package className="h-8 w-8 mx-auto mb-2 opacity-20" />
            <p className="text-xs">No orders on this day</p>
          </div>
        ) : (
          <div className="space-y-2">
            {selectedOrders.map(order => (
              <div key={order.id} className="bg-background rounded-xl p-3">
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div className="min-w-0">
                    <p className="font-semibold text-[13px] truncate">{order.customerName}</p>
                    <p className="text-[11px] text-muted-foreground">#{order.id}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${statusLabel[order.status] || ""}`}>
                    {order.status}
                  </span>
                </div>
                <div className="text-[11px] text-muted-foreground mb-1.5">
                  {order.items.map((item, i) => (
                    <span key={i}>{i > 0 && ", "}{item.quantity}x {item.productName}</span>
                  ))}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-primary">{formatCurrency(order.totalAmount)}</span>
                  {order.deliveryDate && (
                    <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                      <CalendarDays className="h-2.5 w-2.5" /> Delivery
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="px-4 py-3 border-t border-border/50">
        <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-amber-400" /> Pending</span>
          <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-blue-400" /> Confirmed</span>
          <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Done</span>
        </div>
      </div>
    </div>
  );
}
