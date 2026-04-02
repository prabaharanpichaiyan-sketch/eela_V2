import { useState } from "react";
import { 
  useListCustomers,
  useCreateCustomer,
  useUpdateCustomer,
  useDeleteCustomer,
  getListCustomersQueryKey,
  useGetCustomerOrders
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Plus, Pencil, Trash2, Search, Phone, MapPin, ShoppingBag, Users, ChevronLeft, DollarSign, TrendingUp, Clock, Package } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";
import { useConfirmDialog } from "@/hooks/use-confirm-dialog";
import { formatCurrency, formatDate } from "@/lib/format";

const customerSchema = z.object({
  name: z.string().min(1, "Name is required"),
  phone: z.string().min(1, "Phone number is required"),
  address: z.string().optional(),
});

type CustomerFormValues = z.infer<typeof customerSchema>;

export default function Customers() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: customers, isLoading } = useListCustomers();
  const [searchTerm, setSearchTerm] = useState("");
  
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<number | null>(null);

  const { confirm, ConfirmDialog } = useConfirmDialog();
  const createMutation = useCreateCustomer();
  const updateMutation = useUpdateCustomer();
  const deleteMutation = useDeleteCustomer();

  const filteredCustomers = customers?.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.phone.includes(searchTerm)
  );

  const invalidateQueries = () => {
    queryClient.invalidateQueries({ queryKey: getListCustomersQueryKey() });
  };

  const form = useForm<CustomerFormValues>({
    resolver: zodResolver(customerSchema),
    defaultValues: { name: "", phone: "", address: "" }
  });

  const onSubmit = (data: CustomerFormValues) => {
    if (editingItem) {
      updateMutation.mutate({ id: editingItem.id, data }, {
        onSuccess: () => {
          toast({ title: "Customer updated" });
          setIsAddOpen(false);
          setEditingItem(null);
          invalidateQueries();
          form.reset();
        }
      });
    } else {
      createMutation.mutate({ data }, {
        onSuccess: () => {
          toast({ title: "Customer added" });
          setIsAddOpen(false);
          invalidateQueries();
          form.reset();
        }
      });
    }
  };

  const handleDelete = async (id: number) => {
    const ok = await confirm({ title: "Delete Customer", description: "Are you sure you want to delete this customer? This action cannot be undone.", confirmLabel: "Delete", destructive: true });
    if (ok) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          toast({ title: "Customer deleted" });
          if (selectedCustomer === id) setSelectedCustomer(null);
          invalidateQueries();
        }
      });
    }
  };

  const openEdit = (item: any) => {
    setEditingItem(item);
    form.reset({
      name: item.name,
      phone: item.phone,
      address: item.address || "",
    });
    setIsAddOpen(true);
  };

  const customerFormJsx = (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="name" render={({ field }) => (
          <FormItem><FormLabel>Full Name</FormLabel><FormControl><Input {...field} className="rounded-lg" /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="phone" render={({ field }) => (
          <FormItem><FormLabel>Phone Number</FormLabel><FormControl><Input {...field} className="rounded-lg" /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="address" render={({ field }) => (
          <FormItem><FormLabel>Address (Optional)</FormLabel><FormControl><Input {...field} className="rounded-lg" /></FormControl><FormMessage /></FormItem>
        )} />
        <Button type="submit" className="w-full h-11 rounded-lg" disabled={createMutation.isPending || updateMutation.isPending}>
          {editingItem ? "Save Changes" : "Add Customer"}
        </Button>
      </form>
    </Form>
  );

  if (selectedCustomer) {
    return (
      <>
        <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300 lg:hidden">
          <Button variant="ghost" size="sm" className="gap-1 -ml-2 rounded-lg" onClick={() => setSelectedCustomer(null)}>
            <ChevronLeft className="h-4 w-4" /> Back
          </Button>
          <CustomerDetails 
            customerId={selectedCustomer} 
            onEdit={() => openEdit(customers?.find(c => c.id === selectedCustomer))}
            onDelete={() => handleDelete(selectedCustomer)} 
          />
        </div>
        <div className="hidden lg:block space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-foreground">Customers</h1>
              <p className="text-muted-foreground text-sm mt-0.5">Your community of regulars and newcomers.</p>
            </div>
            <Button size="sm" className="gap-1.5 rounded-lg h-9 shadow-sm shadow-primary/20" onClick={() => { setEditingItem(null); form.reset(); setIsAddOpen(true); }}><Plus className="h-4 w-4" /> Add Customer</Button>
          </div>
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search customers..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-10 h-11 rounded-lg bg-card border-0 shadow-sm" />
          </div>
          <div className="grid grid-cols-3 gap-6">
            <div className="col-span-1 space-y-2 overflow-y-auto max-h-[600px]">
              {isLoading ? (
                <p className="text-muted-foreground text-sm text-center py-4">Loading...</p>
              ) : filteredCustomers?.length === 0 ? (
                <p className="text-muted-foreground text-sm text-center py-4">No customers found.</p>
              ) : (
                filteredCustomers?.map(customer => (
                  <div 
                    key={customer.id} 
                    className={`rounded-lg p-4 cursor-pointer transition-all active:scale-[0.99] border-2 ${selectedCustomer === customer.id ? 'bg-primary/10 border-primary shadow-md' : 'bg-card border-transparent shadow-sm hover:shadow-sm'}`}
                    onClick={() => setSelectedCustomer(customer.id)}
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <h3 className="font-semibold text-[15px]">{customer.name}</h3>
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5"><Phone className="h-3 w-3"/> {customer.phone}</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="col-span-2">
              <CustomerDetails 
                customerId={selectedCustomer} 
                onEdit={() => openEdit(customers?.find(c => c.id === selectedCustomer))}
                onDelete={() => handleDelete(selectedCustomer)} 
              />
            </div>
          </div>
        </div>
        <Dialog open={isAddOpen} onOpenChange={(open) => {
          setIsAddOpen(open);
          if (!open) { setEditingItem(null); form.reset(); }
        }}>
          <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-lg">
            <DialogHeader>
              <DialogTitle>{editingItem ? "Edit Customer" : "Add Customer"}</DialogTitle>
            </DialogHeader>
            {customerFormJsx}
          </DialogContent>
        </Dialog>
        <ConfirmDialog />
      </>
    );
  }

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Customers</h1>
          <p className="text-muted-foreground text-sm mt-0.5 hidden sm:block">Your community of regulars and newcomers.</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={(open) => {
          setIsAddOpen(open);
          if (!open) { setEditingItem(null); form.reset(); }
        }}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1.5 rounded-lg h-9 shadow-sm shadow-primary/20"><Plus className="h-4 w-4" /> <span className="hidden sm:inline">Add Customer</span><span className="sm:hidden">Add</span></Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-lg">
            <DialogHeader>
              <DialogTitle>{editingItem ? "Edit Customer" : "Add Customer"}</DialogTitle>
            </DialogHeader>
            {customerFormJsx}
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search customers..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-10 h-11 rounded-lg bg-card border-0 shadow-sm" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        <div className="lg:col-span-1 space-y-2 overflow-y-auto max-h-[calc(100dvh-220px)] md:max-h-[600px]">
          {isLoading ? (
            <p className="text-muted-foreground text-sm text-center py-4">Loading...</p>
          ) : filteredCustomers?.length === 0 ? (
            <p className="text-muted-foreground text-sm text-center py-4">No customers found.</p>
          ) : (
            filteredCustomers?.map(customer => (
              <div 
                key={customer.id} 
                className={`rounded-lg p-3.5 md:p-4 cursor-pointer transition-all active:scale-[0.99] border-2 ${selectedCustomer === customer.id ? 'bg-primary/10 border-primary shadow-md' : 'bg-card border-transparent shadow-sm hover:shadow-sm'}`}
                onClick={() => setSelectedCustomer(customer.id)}
              >
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-semibold text-sm md:text-[15px]">{customer.name}</h3>
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5"><Phone className="h-3 w-3"/> {customer.phone}</p>
                  </div>
                  <ChevronLeft className="h-4 w-4 text-muted-foreground/50 rotate-180 lg:hidden" />
                </div>
              </div>
            ))
          )}
        </div>

        <div className="hidden lg:block lg:col-span-2">
          <div className="bg-card rounded-lg shadow-sm h-full min-h-[400px] flex items-center justify-center border border-dashed border-border">
            <div className="text-center text-muted-foreground">
              <Users className="h-12 w-12 mx-auto mb-3 opacity-20" />
              <p>Select a customer to view details and order history.</p>
            </div>
          </div>
        </div>
      </div>
      <ConfirmDialog />
    </div>
  );
}

function CustomerDetails({ customerId, onEdit, onDelete }: { customerId: number, onEdit: () => void, onDelete: () => void }) {
  const { data: customers } = useListCustomers();
  const customer = customers?.find(c => c.id === customerId);
  const { data: orders, isLoading: isLoadingOrders } = useGetCustomerOrders(customerId, { query: { enabled: !!customerId, queryKey: ['customerOrders', customerId] } });

  if (!customer) return null;

  return (
    <div className="bg-card rounded-lg shadow-sm overflow-hidden">
      <div className="p-4 md:p-6 border-b border-border/50">
        <div className="flex justify-between items-start gap-2">
          <div className="min-w-0">
            <h2 className="text-xl md:text-2xl font-bold">{customer.name}</h2>
            <div className="mt-2 space-y-1 text-sm text-muted-foreground">
              <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5" /> {customer.phone}</p>
              {customer.address && <p className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5" /> {customer.address}</p>}
            </div>
          </div>
          <div className="flex gap-1.5 flex-shrink-0">
            <Button variant="outline" size="sm" className="h-8 rounded-lg border-border/60" onClick={onEdit}><Pencil className="h-3.5 w-3.5 mr-1" /> Edit</Button>
            <Button variant="outline" size="sm" className="h-8 rounded-lg border-border/60 text-red-500 hover:bg-red-50" onClick={onDelete}><Trash2 className="h-3.5 w-3.5" /></Button>
          </div>
        </div>
      </div>
      {orders && orders.length > 0 && (() => {
        const totalSales = orders.reduce((sum, o) => sum + o.totalAmount, 0);
        const totalProfit = orders.reduce((sum, o) => sum + (o.profit ?? 0), 0);
        const totalPending = orders.reduce((sum, o) => sum + (o.pendingAmount ?? 0), 0);
        const orderCount = orders.length;
        const stats = [
          { label: "Total Sales", value: formatCurrency(totalSales), icon: DollarSign, color: "text-blue-600 bg-blue-50 dark:text-blue-400 dark:bg-blue-950" },
          { label: "Orders", value: orderCount.toString(), icon: Package, color: "text-violet-600 bg-violet-50 dark:text-violet-400 dark:bg-violet-950" },
          { label: "Profit", value: formatCurrency(totalProfit), icon: TrendingUp, color: "text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-950" },
          { label: "Pending Payment", value: formatCurrency(totalPending), icon: Clock, color: totalPending > 0 ? "text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-950" : "text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-950" },
        ];
        return (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4 md:p-6 border-b border-border/50">
            {stats.map(s => (
              <div key={s.label} className="bg-background rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1.5">
                  <div className={`h-7 w-7 rounded-md flex items-center justify-center ${s.color}`}>
                    <s.icon className="h-3.5 w-3.5" />
                  </div>
                  <span className="text-[11px] text-muted-foreground font-medium">{s.label}</span>
                </div>
                <p className="text-base md:text-lg font-bold">{s.value}</p>
              </div>
            ))}
          </div>
        );
      })()}
      <div className="p-4 md:p-6">
        <h3 className="text-[15px] font-semibold mb-3 flex items-center gap-2"><ShoppingBag className="h-4 w-4" /> Order History</h3>
        {isLoadingOrders ? (
          <p className="text-muted-foreground text-sm">Loading orders...</p>
        ) : orders?.length === 0 ? (
          <p className="text-muted-foreground text-sm">No orders from this customer yet.</p>
        ) : (
          <div className="space-y-3">
            {orders?.map(order => (
              <div key={order.id} className="bg-background rounded-lg p-3 md:p-4">
                <div className="flex justify-between items-center mb-2">
                  <p className="font-medium text-xs md:text-sm text-muted-foreground">Order #{order.id} · {formatDate(order.createdAt)}</p>
                  <span className="text-[10px] uppercase px-2.5 py-0.5 bg-muted rounded-full font-bold tracking-wider">{order.status}</span>
                </div>
                <div className="space-y-1 mb-2">
                  {order.items.map((item, i) => (
                    <div key={i} className="flex justify-between text-xs md:text-sm">
                      <span>{item.quantity}x {item.productName}</span>
                      <span>{formatCurrency(item.totalPrice)}</span>
                    </div>
                  ))}
                </div>
                <div className="flex justify-between border-t border-border/50 pt-2 font-semibold text-sm">
                  <span>Total</span>
                  <span>{formatCurrency(order.totalAmount)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
