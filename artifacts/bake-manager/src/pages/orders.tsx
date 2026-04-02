import { useState } from "react";
import { 
  useListOrders,
  useUpdateOrderStatus,
  useCreateOrder,
  useListCustomers,
  useListProducts,
  getListOrdersQueryKey,
  getGetDashboardSummaryQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatCurrency, formatDate } from "@/lib/format";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, ShoppingCart, Check, XCircle, Truck, RefreshCw, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-500",
  confirmed: "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-500",
  completed: "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-500",
  cancelled: "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-500",
};

export default function Orders() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: orders, isLoading } = useListOrders();
  const { data: customers } = useListCustomers();
  const { data: products } = useListProducts();
  
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newOrderCustomerId, setNewOrderCustomerId] = useState<string>("");
  const [newOrderItems, setNewOrderItems] = useState<Array<{productId: number, quantity: number}>>([]);
  const [newOrderNotes, setNewOrderNotes] = useState("");

  const updateStatusMutation = useUpdateOrderStatus();
  const createOrderMutation = useCreateOrder();

  const filteredOrders = orders?.filter(o => 
    o.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    o.id.toString().includes(searchTerm)
  );

  const invalidateQueries = () => {
    queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
  };

  const handleUpdateStatus = (id: number, status: "pending" | "confirmed" | "completed" | "cancelled") => {
    updateStatusMutation.mutate({ id, data: { status } }, {
      onSuccess: () => {
        toast({ title: `Order marked as ${status}` });
        invalidateQueries();
      }
    });
  };

  const handleCreateOrder = () => {
    if (!newOrderCustomerId) return toast({ title: "Select a customer", variant: "destructive" });
    if (newOrderItems.length === 0) return toast({ title: "Add at least one product", variant: "destructive" });

    createOrderMutation.mutate({
      data: {
        customerId: parseInt(newOrderCustomerId),
        items: newOrderItems,
        notes: newOrderNotes
      }
    }, {
      onSuccess: () => {
        toast({ title: "Order created successfully" });
        setIsAddOpen(false);
        setNewOrderCustomerId("");
        setNewOrderItems([]);
        setNewOrderNotes("");
        invalidateQueries();
      }
    });
  };

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-serif font-bold text-foreground">Orders</h1>
          <p className="text-muted-foreground text-sm mt-0.5 hidden sm:block">Manage incoming requests and fulfillments.</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1.5">
              <Plus className="h-4 w-4" /> <span className="hidden sm:inline">New Order</span><span className="sm:hidden">New</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px] max-h-[90dvh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Order</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <label className="text-sm font-medium">Customer</label>
                <Select value={newOrderCustomerId} onValueChange={setNewOrderCustomerId}>
                  <SelectTrigger><SelectValue placeholder="Select customer" /></SelectTrigger>
                  <SelectContent>
                    {customers?.map(c => <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium">Products</label>
                  <Button variant="outline" size="sm" onClick={() => setNewOrderItems([...newOrderItems, { productId: 0, quantity: 1 }])}>
                    Add Item
                  </Button>
                </div>
                {newOrderItems.length === 0 && <p className="text-sm text-muted-foreground p-3 bg-muted rounded text-center">No items added</p>}
                {newOrderItems.map((item, idx) => (
                  <div key={idx} className="flex gap-2 items-center bg-muted/30 p-2 rounded">
                    <Select value={item.productId ? item.productId.toString() : ""} onValueChange={(val) => {
                      const newItems = [...newOrderItems];
                      newItems[idx].productId = parseInt(val);
                      setNewOrderItems(newItems);
                    }}>
                      <SelectTrigger className="flex-1"><SelectValue placeholder="Select product" /></SelectTrigger>
                      <SelectContent>
                        {products?.map(p => <SelectItem key={p.id} value={p.id.toString()}>{p.name} - {formatCurrency(p.sellingPrice)}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Input type="number" min="1" className="w-16" value={item.quantity} onChange={(e) => {
                      const newItems = [...newOrderItems];
                      newItems[idx].quantity = parseInt(e.target.value) || 1;
                      setNewOrderItems(newItems);
                    }} />
                    <Button variant="ghost" size="icon" className="text-destructive h-8 w-8" onClick={() => setNewOrderItems(newOrderItems.filter((_, i) => i !== idx))}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Notes (Optional)</label>
                <Input value={newOrderNotes} onChange={e => setNewOrderNotes(e.target.value)} placeholder="e.g. Delivery on Saturday morning" />
              </div>

              <Button className="w-full h-11 mt-2" onClick={handleCreateOrder} disabled={createOrderMutation.isPending}>
                Place Order
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input 
          placeholder="Search by customer or order #..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-9 h-10"
        />
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => <Card key={i} className="animate-pulse bg-muted h-28" />)}
        </div>
      ) : filteredOrders?.length === 0 ? (
        <Card className="py-12">
          <CardContent className="text-center text-muted-foreground">
            <ShoppingCart className="h-8 w-8 mx-auto mb-2 opacity-20"/>
            <p>No orders found.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filteredOrders?.map((order) => (
            <Card key={order.id}>
              <CardContent className="p-3 md:p-4">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <h3 className="font-medium text-sm md:text-base">{order.customerName}</h3>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border ${statusColors[order.status] || ''}`}>
                        {order.status}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">#{order.id} · {formatDate(order.createdAt)}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-semibold text-sm">{formatCurrency(order.totalAmount)}</p>
                    <p className="text-[10px] text-muted-foreground">{formatCurrency(order.profit)} profit</p>
                  </div>
                </div>

                <div className="text-xs text-muted-foreground mb-2">
                  {order.items.map((item, i) => (
                    <span key={i}>{i > 0 && ", "}{item.quantity}x {item.productName}</span>
                  ))}
                </div>

                <div className="flex gap-2 flex-wrap">
                  {order.status === "pending" && (
                    <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => handleUpdateStatus(order.id, "confirmed")}>
                      <Check className="h-3.5 w-3.5 mr-1 text-primary" /> Confirm
                    </Button>
                  )}
                  {order.status === "confirmed" && (
                    <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => handleUpdateStatus(order.id, "completed")}>
                      <Truck className="h-3.5 w-3.5 mr-1 text-green-600" /> Complete
                    </Button>
                  )}
                  {(order.status === "pending" || order.status === "confirmed") && (
                    <Button size="sm" variant="ghost" className="h-8 text-xs text-destructive" onClick={() => {
                      if(confirm("Cancel this order?")) handleUpdateStatus(order.id, "cancelled");
                    }}>
                      <XCircle className="h-3.5 w-3.5 mr-1" /> Cancel
                    </Button>
                  )}
                  {(order.status === "completed" || order.status === "cancelled") && (
                    <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => {
                      if(confirm("Reopen this order to pending?")) handleUpdateStatus(order.id, "pending");
                    }}>
                      <RefreshCw className="h-3.5 w-3.5 mr-1" /> Reopen
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
