import { useGetLowStockItems, useListOrders } from "@workspace/api-client-react";
import { formatDate } from "@/lib/format";
import { AlertCircle, ShoppingCart, Package } from "lucide-react";
import { Link } from "wouter";

export default function Notifications() {
  const { data: lowStock } = useGetLowStockItems();
  const { data: orders } = useListOrders();
  const pendingOrders = orders?.filter(o => o.status === "pending") || [];

  const notifications: { id: string; icon: React.ReactNode; title: string; description: string; time?: string; link: string; type: "warning" | "info" }[] = [];

  pendingOrders.forEach(order => {
    notifications.push({
      id: `order-${order.id}`,
      icon: <ShoppingCart className="h-4 w-4" />,
      title: "Pending Order",
      description: `Order #${order.id} from ${(order as any).customerName || "Customer"} is awaiting confirmation.`,
      time: formatDate(order.createdAt),
      link: "/orders",
      type: "info",
    });
  });

  lowStock?.forEach(item => {
    notifications.push({
      id: `stock-${item.id}`,
      icon: <Package className="h-4 w-4" />,
      title: "Low Stock Alert",
      description: `${item.name} is running low (${item.quantity} ${item.unit} remaining, threshold: ${item.minThreshold} ${item.unit}).`,
      link: "/stock",
      type: "warning",
    });
  });

  return (
    <div>
      <h1 className="text-2xl font-bold">Notifications</h1>
      <p className="text-muted-foreground text-sm mt-0.5 hidden sm:block">Stay updated on orders and stock alerts.</p>

      <div className="mt-6 space-y-2">
        {notifications.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <AlertCircle className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No notifications right now</p>
          </div>
        ) : (
          notifications.map(notif => (
            <Link key={notif.id} href={notif.link}>
              <div className={`flex gap-3 items-start p-4 rounded-lg border cursor-pointer transition-colors hover:bg-muted/50 ${
                notif.type === "warning" ? "border-amber-200 bg-amber-50/50 dark:border-amber-900 dark:bg-amber-950/20" : "border-border bg-card"
              }`}>
                <div className={`mt-0.5 p-2 rounded-full ${
                  notif.type === "warning" ? "bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-400" : "bg-primary/10 text-primary"
                }`}>
                  {notif.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold">{notif.title}</p>
                  <p className="text-sm text-muted-foreground mt-0.5">{notif.description}</p>
                  {notif.time && <p className="text-xs text-muted-foreground mt-1">{notif.time}</p>}
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
