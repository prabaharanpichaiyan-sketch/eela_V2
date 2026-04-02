import { useState, useMemo } from "react";
import { format } from "date-fns";
import { 
  useGetDashboardSummary, 
  useGetSalesExpensesChart, 
  useGetRecentOrders, 
  useGetLowStockItems 
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { AlertCircle, TrendingUp, Receipt, PackageSearch, Users, ShoppingBag, Banknote, CalendarDays } from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";
import type { DateRange } from "react-day-picker";
import { cn } from "@/lib/utils";

type RangePreset = "all" | "7d" | "14d" | "30d" | "month" | "custom";

const PRESETS: { value: RangePreset; label: string }[] = [
  { value: "all", label: "All Time" },
  { value: "7d", label: "Last 7 days" },
  { value: "14d", label: "Last 14 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "month", label: "This month" },
  { value: "custom", label: "Custom" },
];

function toDateString(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function getPresetRange(preset: RangePreset): { from?: Date; to?: Date } {
  const now = new Date();
  switch (preset) {
    case "7d": {
      const d = new Date(now);
      d.setDate(d.getDate() - 7);
      return { from: d, to: now };
    }
    case "14d": {
      const d = new Date(now);
      d.setDate(d.getDate() - 14);
      return { from: d, to: now };
    }
    case "30d": {
      const d = new Date(now);
      d.setDate(d.getDate() - 30);
      return { from: d, to: now };
    }
    case "month": {
      const d = new Date(now.getFullYear(), now.getMonth(), 1);
      return { from: d, to: now };
    }
    default:
      return {};
  }
}

function getDateRange(preset: RangePreset, customRange?: DateRange): { from?: string; to?: string } {
  if (preset === "custom") {
    return {
      from: customRange?.from ? toDateString(customRange.from) : undefined,
      to: customRange?.to ? toDateString(customRange.to) : undefined,
    };
  }
  if (preset === "all") return {};
  const r = getPresetRange(preset);
  return {
    from: r.from ? toDateString(r.from) : undefined,
    to: r.to ? toDateString(r.to) : undefined,
  };
}

function getDisplayLabel(preset: RangePreset, customRange?: DateRange): string {
  if (preset === "custom" && customRange?.from) {
    return customRange.to
      ? `${format(customRange.from, "MMM d")} – ${format(customRange.to, "MMM d")}`
      : format(customRange.from, "MMM d") + " –";
  }
  const found = PRESETS.find((p) => p.value === preset);
  return found?.label || "All Time";
}

export default function Dashboard() {
  const [rangePreset, setRangePreset] = useState<RangePreset>("all");
  const [customRange, setCustomRange] = useState<DateRange | undefined>();
  const [calendarOpen, setCalendarOpen] = useState(false);

  const dateRange = useMemo(() => getDateRange(rangePreset, customRange), [rangePreset, customRange]);

  const chartPeriod = (rangePreset === "7d" || rangePreset === "14d") ? "daily" : rangePreset === "30d" || rangePreset === "month" ? "daily" : "monthly";

  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary(dateRange);
  const { data: chartData, isLoading: isLoadingChart } = useGetSalesExpensesChart({ period: chartPeriod, ...dateRange });
  const { data: recentOrders, isLoading: isLoadingOrders } = useGetRecentOrders();
  const { data: lowStockItems, isLoading: isLoadingStock } = useGetLowStockItems();

  function handlePresetClick(p: RangePreset) {
    setRangePreset(p);
    if (p !== "custom") {
      setCustomRange(undefined);
      setCalendarOpen(false);
    }
  }

  const calendarSelected: DateRange | undefined =
    rangePreset === "custom"
      ? customRange
      : rangePreset !== "all"
        ? getPresetRange(rangePreset) as DateRange
        : undefined;

  if (isLoadingSummary || isLoadingChart || isLoadingOrders || isLoadingStock) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl md:text-3xl font-bold">Dashboard</h1>
        <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="animate-pulse bg-card rounded-lg h-24 md:h-28 shadow-sm" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Hello, Chef</h1>
          <p className="text-muted-foreground text-sm mt-1">Here is how your business is doing today.</p>
        </div>

        <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
          <PopoverTrigger asChild>
            <button className="flex items-center gap-2 px-4 py-2 bg-card border border-border rounded-lg shadow-sm text-[13px] font-medium text-foreground hover:bg-accent/50 transition-colors flex-shrink-0 self-start">
              <CalendarDays className="h-4 w-4 text-muted-foreground" />
              {getDisplayLabel(rangePreset, customRange)}
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="end" sideOffset={8}>
            <div className="flex">
              <Calendar
                className="p-4 [--cell-size:2.75rem] border-r border-border"
                mode="range"
                selected={calendarSelected}
                onSelect={(range) => {
                  setRangePreset("custom");
                  setCustomRange(range);
                  if (range?.from && range?.to) {
                    setCalendarOpen(false);
                  }
                }}
                numberOfMonths={1}
                disabled={{ after: new Date() }}
              />
              <div className="flex flex-col py-3 px-1 min-w-[140px]">
                {PRESETS.map((p) => (
                  <button
                    key={p.value}
                    onClick={() => handlePresetClick(p.value)}
                    className={cn(
                      "px-4 py-2 text-[13px] text-left rounded-md transition-colors",
                      rangePreset === p.value
                        ? "text-primary font-semibold bg-primary/5"
                        : "text-foreground hover:bg-accent font-medium"
                    )}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </PopoverContent>
        </Popover>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <SummaryCard 
          title="Total Sales" 
          value={formatCurrency(summary?.totalSales || 0)} 
          icon={TrendingUp} 
          color="blue"
        />
        <SummaryCard 
          title="Expenses" 
          value={formatCurrency(summary?.totalExpenses || 0)} 
          icon={Receipt} 
          color="orange"
        />
        <SummaryCard 
          title="Net Profit" 
          value={formatCurrency(summary?.profit || 0)} 
          icon={Banknote} 
          color="green"
        />
        <SummaryCard 
          title="Pending" 
          value={formatCurrency(summary?.pendingPayments || 0)} 
          icon={AlertCircle} 
          color="red"
          alert={summary?.pendingPayments && summary.pendingPayments > 0 ? true : false}
        />
        <SummaryCard 
          title="Low Stock" 
          value={summary?.lowStockCount || 0} 
          icon={PackageSearch} 
          color="orange"
          alert={summary?.lowStockCount && summary.lowStockCount > 0 ? true : false}
        />
        <SummaryCard 
          title="Orders" 
          value={summary?.totalOrders || 0} 
          icon={ShoppingBag} 
          color="purple"
        />
        <SummaryCard 
          title="Customers" 
          value={summary?.totalCustomers || 0} 
          icon={Users} 
          color="blue"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 border-0 shadow-sm rounded-lg">
          <CardHeader className="pb-2 md:pb-4">
            <CardTitle className="text-[15px] md:text-base font-semibold">Sales vs Expenses</CardTitle>
          </CardHeader>
          <CardContent className="px-2 md:px-6">
            <div className="h-52 md:h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData || []} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(338, 61%, 43%)" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="hsl(338, 61%, 43%)" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorExpenses" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(0, 72%, 58%)" stopOpacity={0.15}/>
                      <stop offset="95%" stopColor="hsl(0, 72%, 58%)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border" />
                  <XAxis dataKey="label" className="fill-muted-foreground" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis className="fill-muted-foreground" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(val) => `$${val}`} width={45} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '16px', border: '1px solid hsl(var(--border))', fontSize: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.06)', color: 'hsl(var(--foreground))' }}
                    formatter={(value: number) => formatCurrency(value)}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Area type="monotone" dataKey="sales" name="Sales" stroke="hsl(338, 61%, 43%)" strokeWidth={2} fillOpacity={1} fill="url(#colorSales)" />
                  <Area type="monotone" dataKey="expenses" name="Expenses" stroke="hsl(0, 72%, 58%)" strokeWidth={2} fillOpacity={1} fill="url(#colorExpenses)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="border-0 shadow-sm rounded-lg">
            <CardHeader className="pb-2 md:pb-3">
              <CardTitle className="text-[15px] md:text-base font-semibold flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-red-50 flex items-center justify-center">
                  <AlertCircle className="h-3.5 w-3.5 text-red-500" />
                </div>
                Low Stock
              </CardTitle>
            </CardHeader>
            <CardContent>
              {lowStockItems?.length === 0 ? (
                <p className="text-muted-foreground text-sm">Pantry is fully stocked!</p>
              ) : (
                <div className="space-y-3">
                  {lowStockItems?.map(item => (
                    <div key={item.id} className="flex justify-between items-center border-b border-border/50 pb-3 last:border-0 last:pb-0">
                      <div>
                        <p className="font-medium text-sm">{item.name}</p>
                        <p className="text-xs text-muted-foreground">Only {item.quantity} {item.unit} left</p>
                      </div>
                      <Badge className="text-[10px] bg-red-50 text-red-600 border-0 rounded-full font-semibold">Reorder</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm rounded-lg">
            <CardHeader className="pb-2 md:pb-3">
              <CardTitle className="text-[15px] md:text-base font-semibold">Recent Orders</CardTitle>
            </CardHeader>
            <CardContent>
              {recentOrders?.length === 0 ? (
                <p className="text-muted-foreground text-sm">No recent orders yet.</p>
              ) : (
                <div className="space-y-3">
                  {recentOrders?.slice(0, 5).map(order => (
                    <div key={order.id} className="flex justify-between items-center border-b border-border/50 pb-3 last:border-0 last:pb-0">
                      <div>
                        <p className="font-medium text-sm">{order.customerName}</p>
                        <p className="text-xs text-muted-foreground">{formatDate(order.createdAt)}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-sm text-primary">{formatCurrency(order.totalAmount)}</p>
                        <Badge variant="outline" className="text-[10px] uppercase rounded-full border-border/60">{order.status}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

const colorMap: Record<string, { bg: string; text: string; iconBg: string }> = {
  blue: { bg: "bg-rose-50", text: "text-rose-600", iconBg: "bg-rose-100" },
  green: { bg: "bg-emerald-50", text: "text-emerald-600", iconBg: "bg-emerald-100" },
  orange: { bg: "bg-amber-50", text: "text-amber-600", iconBg: "bg-amber-100" },
  red: { bg: "bg-red-50", text: "text-red-600", iconBg: "bg-red-100" },
  purple: { bg: "bg-violet-50", text: "text-violet-600", iconBg: "bg-violet-100" },
};

function SummaryCard({ title, value, icon: Icon, color = "blue", alert }: { title: string, value: string | number, icon: any, color?: string, alert?: boolean }) {
  const c = colorMap[color] || colorMap.blue;
  return (
    <div className="bg-card rounded-lg p-3.5 md:p-5 shadow-sm">
      <div className="flex items-center justify-between mb-2.5">
        <p className="text-xs md:text-[13px] font-medium text-muted-foreground">{title}</p>
        <div className={`w-8 h-8 md:w-9 md:h-9 rounded-lg flex items-center justify-center ${c.iconBg}`}>
          <Icon className={`h-4 w-4 ${c.text}`} />
        </div>
      </div>
      <p className={`text-xl md:text-2xl font-bold ${alert ? 'text-red-600' : 'text-foreground'}`}>{value}</p>
    </div>
  );
}
