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
import { Plus, Search, ShoppingCart, Check, XCircle, Truck, RefreshCw } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

const statusColors = {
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
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Orders</h1>
          <p className="text-muted-foreground mt-1">Manage incoming requests and fulfillments.</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2"><Plus className="h-4 w-4" /> New Order</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Create New Order</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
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
                    <Input type="number" min="1" className="w-20" value={item.quantity} onChange={(e) => {
                      const newItems = [...newOrderItems];
                      newItems[idx].quantity = parseInt(e.target.value) || 1;
                      setNewOrderItems(newItems);
                    }} />
                    <Button variant="ghost" size="icon" onClick={() => setNewOrderItems(newOrderItems.filter((_, i) => i !== idx))} className="text-destructive"><Trash2 className="h-4 w-4" /></Button>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Notes (Optional)</label>
                <Input value={newOrderNotes} onChange={e => setNewOrderNotes(e.target.value)} placeholder="e.g. Delivery on Saturday morning" />
              </div>

              <Button className="w-full mt-4" onClick={handleCreateOrder} disabled={createOrderMutation.isPending}>
                Place Order
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <div className="p-4 border-b flex items-center gap-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search by customer or order #..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="max-w-sm border-0 focus-visible:ring-0 px-0 h-8"
          />
        </div>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order Info</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Loading orders...</TableCell></TableRow>
              ) : filteredOrders?.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center py-12 text-muted-foreground"><ShoppingCart className="h-8 w-8 mx-auto mb-2 opacity-20"/>No orders found.</TableCell></TableRow>
              ) : (
                filteredOrders?.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell>
                      <p className="font-medium">#{order.id}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(order.createdAt)}</p>
                    </TableCell>
                    <TableCell className="font-medium">{order.customerName}</TableCell>
                    <TableCell>
                      <div className="text-sm space-y-1">
                        {order.items.slice(0, 2).map((item, i) => (
                          <div key={i}>{item.quantity}x {item.productName}</div>
                        ))}
                        {order.items.length > 2 && <div className="text-muted-foreground text-xs">+{order.items.length - 2} more</div>}
                      </div>
                    </TableCell>
                    <TableCell>
                      <p className="font-medium">{formatCurrency(order.totalAmount)}</p>
                      <p className="text-xs text-muted-foreground">{formatCurrency(order.profit)} profit</p>
                    </TableCell>
                    <TableCell>
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider border ${statusColors[order.status as keyof typeof statusColors]}`}>
                        {order.status}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        {order.status === "pending" && (
                          <Button size="sm" variant="outline" onClick={() => handleUpdateStatus(order.id, "confirmed")}>
                            <Check className="h-4 w-4 mr-1 text-primary" /> Confirm
                          </Button>
                        )}
                        {order.status === "confirmed" && (
                          <Button size="sm" variant="outline" onClick={() => handleUpdateStatus(order.id, "completed")}>
                            <Truck className="h-4 w-4 mr-1 text-green-600" /> Complete
                          </Button>
                        )}
                        {(order.status === "pending" || order.status === "confirmed") && (
                          <Button size="icon" variant="ghost" className="text-destructive" onClick={() => {
                            if(confirm("Cancel this order?")) handleUpdateStatus(order.id, "cancelled");
                          }}>
                            <XCircle className="h-4 w-4" />
                          </Button>
                        )}
                        {(order.status === "completed" || order.status === "cancelled") && (
                          <Button size="icon" variant="ghost" onClick={() => {
                            if(confirm("Reopen this order to pending?")) handleUpdateStatus(order.id, "pending");
                          }}>
                            <RefreshCw className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
