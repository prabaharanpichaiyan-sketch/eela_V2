import { useState } from "react";
import { 
  useListOrders,
  useUpdateOrderStatus,
  useCreateOrder,
  useCreatePayment,
  useListCustomers,
  useListProducts,
  getListOrdersQueryKey,
  getListPaymentsQueryKey,
  getGetDashboardSummaryQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatCurrency, formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Plus, Search, ShoppingCart, Check, XCircle, Truck, RefreshCw, Trash2, CalendarDays, IndianRupee } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { useToast } from "@/hooks/use-toast";
import { useConfirmDialog } from "@/hooks/use-confirm-dialog";
import { DatePicker } from "@/components/ui/date-picker";

const statusStyles: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700",
  confirmed: "bg-rose-50 text-rose-700",
  completed: "bg-emerald-50 text-emerald-700",
  cancelled: "bg-red-50 text-red-600",
};

export default function Orders() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { confirm, ConfirmDialog } = useConfirmDialog();
  const { data: orders, isLoading } = useListOrders();
  const { data: customers } = useListCustomers();
  const { data: products } = useListProducts();
  
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newOrderCustomerId, setNewOrderCustomerId] = useState<string>("");
  const [newOrderItems, setNewOrderItems] = useState<Array<{productId: number, quantity: number}>>([]);
  const [newOrderNotes, setNewOrderNotes] = useState("");
  const [newOrderDeliveryDate, setNewOrderDeliveryDate] = useState("");

  const updateStatusMutation = useUpdateOrderStatus();
  const createOrderMutation = useCreateOrder();
  const createPaymentMutation = useCreatePayment();

  const [payingOrderId, setPayingOrderId] = useState<number | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("cash");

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

  const handleRecordPayment = (orderId: number) => {
    const amount = parseFloat(payAmount);
    if (!amount || amount <= 0) return toast({ title: "Enter a valid amount", variant: "destructive" });
    createPaymentMutation.mutate({
      data: {
        orderId,
        amount,
        paymentDate: new Date().toISOString().split('T')[0],
        paymentMethod: payMethod as any,
      }
    }, {
      onSuccess: () => {
        toast({ title: "Payment recorded" });
        setPayingOrderId(null);
        setPayAmount("");
        setPayMethod("cash");
        invalidateQueries();
        queryClient.invalidateQueries({ queryKey: getListPaymentsQueryKey() });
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
        notes: newOrderNotes,
        deliveryDate: newOrderDeliveryDate || undefined,
      }
    }, {
      onSuccess: () => {
        toast({ title: "Order created successfully" });
        setIsAddOpen(false);
        setNewOrderCustomerId("");
        setNewOrderItems([]);
        setNewOrderNotes("");
        setNewOrderDeliveryDate("");
        invalidateQueries();
      }
    });
  };

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Orders</h1>
          <p className="text-muted-foreground text-sm mt-0.5 hidden sm:block">Manage incoming requests and fulfillments.</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1.5 rounded-lg h-9 shadow-sm shadow-primary/20">
              <Plus className="h-4 w-4" /> <span className="hidden sm:inline">New Order</span><span className="sm:hidden">New</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px] max-h-[90dvh] overflow-y-auto rounded-lg">
            <DialogHeader>
              <DialogTitle>Create New Order</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <label className="text-sm font-medium">Customer</label>
                <SearchableSelect
                  options={customers?.map(c => ({ value: c.id.toString(), label: c.name })) || []}
                  value={newOrderCustomerId}
                  onValueChange={setNewOrderCustomerId}
                  placeholder="Select customer"
                  searchPlaceholder="Search customers..."
                />
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium">Products</label>
                  <Button variant="outline" size="sm" className="rounded-lg" onClick={() => setNewOrderItems([...newOrderItems, { productId: 0, quantity: 1 }])}>
                    Add Item
                  </Button>
                </div>
                {newOrderItems.length === 0 && <p className="text-sm text-muted-foreground p-3 bg-muted/50 rounded-lg text-center">No items added</p>}
                {newOrderItems.map((item, idx) => (
                  <div key={idx} className="flex gap-2 items-center bg-muted/30 p-2.5 rounded-lg">
                    <div className="flex-1">
                      <SearchableSelect
                        options={products?.map(p => ({ value: p.id.toString(), label: `${p.name} - ${formatCurrency(p.sellingPrice)}` })) || []}
                        value={item.productId ? item.productId.toString() : ""}
                        onValueChange={(val) => {
                          const newItems = [...newOrderItems];
                          newItems[idx].productId = parseInt(val);
                          setNewOrderItems(newItems);
                        }}
                        placeholder="Select product"
                        searchPlaceholder="Search products..."
                      />
                    </div>
                    <Input type="number" min="1" className="w-16 rounded-lg" value={item.quantity} onChange={(e) => {
                      const newItems = [...newOrderItems];
                      newItems[idx].quantity = parseInt(e.target.value) || 1;
                      setNewOrderItems(newItems);
                    }} />
                    <Button variant="ghost" size="icon" className="text-destructive h-8 w-8 rounded-lg" onClick={() => setNewOrderItems(newOrderItems.filter((_, i) => i !== idx))}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                ))}
                {newOrderItems.length > 0 && (() => {
                  const total = newOrderItems.reduce((sum, item) => {
                    const product = products?.find(p => p.id === item.productId);
                    return sum + (product ? product.sellingPrice * item.quantity : 0);
                  }, 0);
                  return (
                    <div className="flex justify-between items-center px-2.5 pt-1.5 border-t border-border/50 text-sm font-bold">
                      <span>Total</span>
                      <span className="text-primary">{formatCurrency(total)}</span>
                    </div>
                  );
                })()}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Delivery Date (Optional)</label>
                <DatePicker value={newOrderDeliveryDate} onChange={setNewOrderDeliveryDate} placeholder="Pick delivery date" />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Notes (Optional)</label>
                <Input value={newOrderNotes} onChange={e => setNewOrderNotes(e.target.value)} placeholder="e.g. Special instructions" className="rounded-lg" />
              </div>

              <Button className="w-full h-11 rounded-lg mt-2" onClick={handleCreateOrder} disabled={createOrderMutation.isPending}>
                Place Order
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input 
          placeholder="Search by customer or order #..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 h-11 rounded-lg bg-card border-0 shadow-sm"
        />
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => <div key={i} className="animate-pulse bg-card rounded-lg h-28 shadow-sm" />)}
        </div>
      ) : filteredOrders?.length === 0 ? (
        <div className="bg-card rounded-lg shadow-sm py-12 text-center text-muted-foreground">
          <ShoppingCart className="h-8 w-8 mx-auto mb-2 opacity-20"/>
          <p>No orders found.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredOrders?.map((order) => (
            <div key={order.id} className="bg-card rounded-lg shadow-sm p-3.5 md:p-4">
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <h3 className="font-semibold text-sm md:text-[15px]">{order.customerName}</h3>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${statusStyles[order.status] || ''}`}>
                      {order.status}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    #{order.id} · {formatDate(order.createdAt)}
                    {order.deliveryDate && (
                      <span className="inline-flex items-center gap-0.5 ml-1.5 text-primary font-medium">
                        <CalendarDays className="h-3 w-3" /> {(() => { const [y,m,d] = order.deliveryDate.split("-").map(Number); return new Date(y, m-1, d).toLocaleDateString("en-US", { month: "short", day: "numeric" }); })()}
                      </span>
                    )}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="font-bold text-sm">{formatCurrency(order.totalAmount)}</p>
                  <p className="text-[10px] text-muted-foreground">{formatCurrency(order.profit)} profit</p>
                </div>
              </div>

              <div className="text-xs text-muted-foreground mb-2">
                {order.items.map((item, i) => (
                  <span key={i}>{i > 0 && ", "}{item.quantity}x {item.productName}</span>
                ))}
              </div>

              {order.status !== "cancelled" && (
                <div className="flex items-center gap-2 mb-2.5 text-xs">
                  {(order.pendingAmount ?? 0) > 0 ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-medium">
                      <IndianRupee className="h-3 w-3" />
                      {formatCurrency(order.pendingAmount ?? 0)} due
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium">
                      <Check className="h-3 w-3" /> Fully Paid
                    </span>
                  )}
                  {(order.paidAmount ?? 0) > 0 && (order.pendingAmount ?? 0) > 0 && (
                    <span className="text-muted-foreground">Paid: {formatCurrency(order.paidAmount ?? 0)}</span>
                  )}
                </div>
              )}

              {payingOrderId === order.id && (
                <div className="flex flex-col gap-2 p-3 mb-2.5 rounded-lg bg-muted/50 border border-border">
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Amount (₹)"
                      value={payAmount}
                      onChange={(e) => setPayAmount(e.target.value)}
                      className="h-9 flex-1 text-sm"
                    />
                    <Select value={payMethod} onValueChange={setPayMethod}>
                      <SelectTrigger className="h-9 w-[110px] text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cash">Cash</SelectItem>
                        <SelectItem value="upi">UPI</SelectItem>
                        <SelectItem value="bank_transfer">Bank</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" className="h-8 text-xs rounded-lg flex-1" onClick={() => handleRecordPayment(order.id)} disabled={createPaymentMutation.isPending}>
                      {createPaymentMutation.isPending ? "Saving..." : "Save Payment"}
                    </Button>
                    <Button size="sm" variant="ghost" className="h-8 text-xs rounded-lg" onClick={() => { setPayingOrderId(null); setPayAmount(""); setPayMethod("cash"); }}>
                      Cancel
                    </Button>
                  </div>
                </div>
              )}

              <div className="flex gap-2 flex-wrap">
                {order.status === "pending" && (
                  <Button size="sm" variant="outline" className="h-8 text-xs rounded-lg border-0 bg-rose-50 text-rose-700 hover:bg-rose-100" onClick={() => handleUpdateStatus(order.id, "confirmed")}>
                    <Check className="h-3.5 w-3.5 mr-1" /> Confirm
                  </Button>
                )}
                {order.status === "confirmed" && (
                  <Button size="sm" variant="outline" className="h-8 text-xs rounded-lg border-0 bg-emerald-50 text-emerald-700 hover:bg-emerald-100" onClick={() => handleUpdateStatus(order.id, "completed")}>
                    <Truck className="h-3.5 w-3.5 mr-1" /> Complete
                  </Button>
                )}
                {order.status !== "cancelled" && (order.pendingAmount ?? 0) > 0 && payingOrderId !== order.id && (
                  <Button size="sm" variant="outline" className="h-8 text-xs rounded-lg border-0 bg-violet-50 text-violet-700 hover:bg-violet-100" onClick={() => { setPayingOrderId(order.id); setPayAmount(String(order.pendingAmount ?? 0)); }}>
                    <IndianRupee className="h-3.5 w-3.5 mr-1" /> Record Payment
                  </Button>
                )}
                {(order.status === "pending" || order.status === "confirmed") && (
                  <Button size="sm" variant="ghost" className="h-8 text-xs rounded-lg text-red-500 hover:bg-red-50" onClick={async () => {
                    const ok = await confirm({ title: "Cancel Order", description: "Are you sure you want to cancel this order?", confirmLabel: "Cancel Order", destructive: true });
                    if(ok) handleUpdateStatus(order.id, "cancelled");
                  }}>
                    <XCircle className="h-3.5 w-3.5 mr-1" /> Cancel
                  </Button>
                )}
                {(order.status === "completed" || order.status === "cancelled") && (
                  <Button size="sm" variant="ghost" className="h-8 text-xs rounded-lg" onClick={async () => {
                    const ok = await confirm({ title: "Reopen Order", description: "Reopen this order to pending?", confirmLabel: "Reopen" });
                    if(ok) handleUpdateStatus(order.id, "pending");
                  }}>
                    <RefreshCw className="h-3.5 w-3.5 mr-1" /> Reopen
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      <ConfirmDialog />
    </div>
  );
}
