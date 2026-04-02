import { 
  useGetDashboardSummary, 
  useGetSalesExpensesChart, 
  useGetRecentOrders, 
  useGetLowStockItems 
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, TrendingUp, Receipt, PackageSearch, Users, ShoppingBag, Banknote } from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";

export default function Dashboard() {
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary();
  const { data: chartData, isLoading: isLoadingChart } = useGetSalesExpensesChart({ period: "monthly" });
  const { data: recentOrders, isLoading: isLoadingOrders } = useGetRecentOrders();
  const { data: lowStockItems, isLoading: isLoadingStock } = useGetLowStockItems();

  if (isLoadingSummary || isLoadingChart || isLoadingOrders || isLoadingStock) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-serif font-bold">Dashboard</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse bg-muted h-32" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-serif font-bold text-foreground">Welcome to the Kitchen</h1>
        <p className="text-muted-foreground mt-1">Here is how your business is doing today.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard 
          title="Total Sales" 
          value={formatCurrency(summary?.totalSales || 0)} 
          icon={TrendingUp} 
          trend="Lifetime revenue"
        />
        <SummaryCard 
          title="Total Expenses" 
          value={formatCurrency(summary?.totalExpenses || 0)} 
          icon={Receipt} 
          trend="Lifetime costs"
        />
        <SummaryCard 
          title="Net Profit" 
          value={formatCurrency(summary?.profit || 0)} 
          icon={Banknote} 
          trend="Sales minus expenses"
        />
        <SummaryCard 
          title="Pending Payments" 
          value={formatCurrency(summary?.pendingPayments || 0)} 
          icon={AlertCircle} 
          trend="Waiting to be paid"
          alert={summary?.pendingPayments && summary.pendingPayments > 0 ? true : false}
        />
        <SummaryCard 
          title="Low Stock Items" 
          value={summary?.lowStockCount || 0} 
          icon={PackageSearch} 
          trend="Needs reordering"
          alert={summary?.lowStockCount && summary.lowStockCount > 0 ? true : false}
        />
        <SummaryCard 
          title="Total Orders" 
          value={summary?.totalOrders || 0} 
          icon={ShoppingBag} 
          trend="All time orders"
        />
        <SummaryCard 
          title="Total Customers" 
          value={summary?.totalCustomers || 0} 
          icon={Users} 
          trend="In your directory"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="font-serif">Sales vs Expenses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData || []} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorExpenses" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--destructive))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--destructive))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="label" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => `$${val}`} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '8px', border: '1px solid hsl(var(--border))' }}
                    formatter={(value: number) => formatCurrency(value)}
                  />
                  <Legend />
                  <Area type="monotone" dataKey="sales" name="Sales" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorSales)" />
                  <Area type="monotone" dataKey="expenses" name="Expenses" stroke="hsl(var(--destructive))" fillOpacity={1} fill="url(#colorExpenses)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="font-serif flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-destructive" />
                Low Stock Alerts
              </CardTitle>
            </CardHeader>
            <CardContent>
              {lowStockItems?.length === 0 ? (
                <p className="text-muted-foreground text-sm">Pantry is fully stocked!</p>
              ) : (
                <div className="space-y-4">
                  {lowStockItems?.map(item => (
                    <div key={item.id} className="flex justify-between items-center border-b border-border pb-3 last:border-0 last:pb-0">
                      <div>
                        <p className="font-medium">{item.name}</p>
                        <p className="text-xs text-muted-foreground">Only {item.quantity} {item.unit} left</p>
                      </div>
                      <Badge variant="destructive">Reorder</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-serif">Recent Orders</CardTitle>
            </CardHeader>
            <CardContent>
              {recentOrders?.length === 0 ? (
                <p className="text-muted-foreground text-sm">No recent orders yet.</p>
              ) : (
                <div className="space-y-4">
                  {recentOrders?.slice(0, 5).map(order => (
                    <div key={order.id} className="flex justify-between items-center border-b border-border pb-3 last:border-0 last:pb-0">
                      <div>
                        <p className="font-medium">{order.customerName}</p>
                        <p className="text-xs text-muted-foreground">{formatDate(order.createdAt)}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-primary">{formatCurrency(order.totalAmount)}</p>
                        <Badge variant="outline" className="text-[10px] uppercase">{order.status}</Badge>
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

function SummaryCard({ title, value, icon: Icon, trend, alert }: { title: string, value: string | number, icon: any, trend: string, alert?: boolean }) {
  return (
    <Card className={`overflow-hidden ${alert ? 'border-destructive/50 shadow-sm shadow-destructive/10' : ''}`}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between space-y-0 pb-2">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <Icon className={`h-4 w-4 ${alert ? 'text-destructive' : 'text-muted-foreground'}`} />
        </div>
        <div className="flex flex-col">
          <p className={`text-2xl font-bold font-serif ${alert ? 'text-destructive' : ''}`}>{value}</p>
          <p className="text-xs text-muted-foreground mt-1">{trend}</p>
        </div>
      </CardContent>
    </Card>
  );
}
