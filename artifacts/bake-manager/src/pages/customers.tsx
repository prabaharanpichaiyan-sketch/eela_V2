import { useState } from "react";
import { 
  useListCustomers,
  useCreateCustomer,
  useUpdateCustomer,
  useDeleteCustomer,
  getListCustomersQueryKey,
  useGetCustomerOrders
} from "@workspace/api-client-react";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Pencil, Trash2, Search, Phone, MapPin, ShoppingBag, Users } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";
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

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this customer?")) {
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

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Customers</h1>
          <p className="text-muted-foreground mt-1">Your community of regulars and newcomers.</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={(open) => {
          setIsAddOpen(open);
          if (!open) { setEditingItem(null); form.reset(); }
        }}>
          <DialogTrigger asChild>
            <Button className="gap-2"><Plus className="h-4 w-4" /> Add Customer</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingItem ? "Edit Customer" : "Add Customer"}</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem><FormLabel>Full Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="phone" render={({ field }) => (
                  <FormItem><FormLabel>Phone Number</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="address" render={({ field }) => (
                  <FormItem><FormLabel>Delivery Address (Optional)</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <Button type="submit" className="w-full" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingItem ? "Save Changes" : "Add Customer"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 flex flex-col gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search customers..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-9" />
          </div>
          <div className="space-y-2 overflow-y-auto max-h-[600px] pr-2">
            {isLoading ? (
              <p className="text-muted-foreground text-sm text-center py-4">Loading...</p>
            ) : filteredCustomers?.length === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-4">No customers found.</p>
            ) : (
              filteredCustomers?.map(customer => (
                <Card 
                  key={customer.id} 
                  className={`cursor-pointer transition-colors hover:border-primary/50 ${selectedCustomer === customer.id ? 'border-primary bg-primary/5' : ''}`}
                  onClick={() => setSelectedCustomer(customer.id)}
                >
                  <CardContent className="p-4 flex justify-between items-center">
                    <div>
                      <h3 className="font-medium text-foreground font-serif">{customer.name}</h3>
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1"><Phone className="h-3 w-3"/> {customer.phone}</p>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-2">
          {selectedCustomer ? (
            <CustomerDetails 
              customerId={selectedCustomer} 
              onEdit={() => openEdit(customers?.find(c => c.id === selectedCustomer))}
              onDelete={() => handleDelete(selectedCustomer)} 
            />
          ) : (
            <Card className="h-full min-h-[400px] flex items-center justify-center bg-muted/30 border-dashed">
              <div className="text-center text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-3 opacity-20" />
                <p>Select a customer to view details and order history.</p>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function CustomerDetails({ customerId, onEdit, onDelete }: { customerId: number, onEdit: () => void, onDelete: () => void }) {
  const { data: customers } = useListCustomers();
  const customer = customers?.find(c => c.id === customerId);
  const { data: orders, isLoading: isLoadingOrders } = useGetCustomerOrders(customerId, { query: { enabled: !!customerId, queryKey: ['customerOrders', customerId] } });

  if (!customer) return null;

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex flex-row justify-between items-start pb-4 border-b">
        <div>
          <CardTitle className="text-2xl font-serif">{customer.name}</CardTitle>
          <div className="mt-2 space-y-1 text-sm text-muted-foreground">
            <p className="flex items-center gap-2"><Phone className="h-4 w-4" /> {customer.phone}</p>
            {customer.address && <p className="flex items-center gap-2"><MapPin className="h-4 w-4" /> {customer.address}</p>}
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={onEdit}><Pencil className="h-4 w-4 mr-2" /> Edit</Button>
          <Button variant="outline" size="sm" className="text-destructive hover:bg-destructive/10" onClick={onDelete}><Trash2 className="h-4 w-4" /></Button>
        </div>
      </CardHeader>
      <CardContent className="flex-1 p-0 overflow-y-auto">
        <div className="p-6">
          <h3 className="text-lg font-serif font-bold mb-4 flex items-center gap-2"><ShoppingBag className="h-5 w-5" /> Order History</h3>
          {isLoadingOrders ? (
            <p className="text-muted-foreground text-sm">Loading orders...</p>
          ) : orders?.length === 0 ? (
            <p className="text-muted-foreground text-sm">No orders from this customer yet.</p>
          ) : (
            <div className="space-y-4">
              {orders?.map(order => (
                <div key={order.id} className="border border-border rounded-lg p-4 bg-background">
                  <div className="flex justify-between items-center mb-3">
                    <p className="font-medium text-sm text-muted-foreground">Order #{order.id} • {formatDate(order.createdAt)}</p>
                    <span className="text-xs uppercase px-2 py-1 bg-muted rounded font-bold tracking-wider">{order.status}</span>
                  </div>
                  <div className="space-y-2 mb-3">
                    {order.items.map((item, i) => (
                      <div key={i} className="flex justify-between text-sm">
                        <span>{item.quantity}x {item.productName}</span>
                        <span>{formatCurrency(item.totalPrice)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between border-t pt-3 font-medium">
                    <span>Total</span>
                    <span>{formatCurrency(order.totalAmount)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
