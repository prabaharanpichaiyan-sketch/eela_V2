import { useState } from "react";
import { 
  useListStockItems, 
  useCreateStockItem, 
  useUpdateStockItem, 
  useDeleteStockItem,
  getListStockItemsQueryKey,
  getGetLowStockItemsQueryKey,
  getGetDashboardSummaryQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatCurrency, formatDate } from "@/lib/format";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, Search, AlertCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";

const stockItemSchema = z.object({
  name: z.string().min(1, "Name is required"),
  quantity: z.coerce.number().min(0, "Quantity must be positive"),
  unit: z.enum(["g", "ml", "pcs"]),
  purchasePrice: z.coerce.number().min(0, "Price must be positive"),
  purchaseDate: z.string().min(1, "Date is required"),
  packSize: z.coerce.number().optional(),
  packCount: z.coerce.number().optional(),
  minThreshold: z.coerce.number().min(0).default(0),
});

type StockItemFormValues = z.infer<typeof stockItemSchema>;

export default function Stock() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: stockItems, isLoading } = useListStockItems();
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);

  const createMutation = useCreateStockItem();
  const updateMutation = useUpdateStockItem();
  const deleteMutation = useDeleteStockItem();

  const filteredItems = stockItems?.filter(item => 
    item.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const invalidateQueries = () => {
    queryClient.invalidateQueries({ queryKey: getListStockItemsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetLowStockItemsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
  };

  const form = useForm<StockItemFormValues>({
    resolver: zodResolver(stockItemSchema),
    defaultValues: {
      name: "",
      quantity: 0,
      unit: "g",
      purchasePrice: 0,
      purchaseDate: new Date().toISOString().split('T')[0],
      minThreshold: 0,
    }
  });

  const onSubmit = (data: StockItemFormValues) => {
    if (editingItem) {
      updateMutation.mutate({ id: editingItem.id, data }, {
        onSuccess: () => {
          toast({ title: "Stock item updated" });
          setIsAddOpen(false);
          setEditingItem(null);
          invalidateQueries();
          form.reset();
        }
      });
    } else {
      createMutation.mutate({ data }, {
        onSuccess: () => {
          toast({ title: "Stock item added" });
          setIsAddOpen(false);
          invalidateQueries();
          form.reset();
        }
      });
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this item?")) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          toast({ title: "Stock item deleted" });
          invalidateQueries();
        }
      });
    }
  };

  const openEdit = (item: any) => {
    setEditingItem(item);
    form.reset({
      name: item.name,
      quantity: item.quantity,
      unit: item.unit as "g" | "ml" | "pcs",
      purchasePrice: item.purchasePrice,
      purchaseDate: item.purchaseDate.split('T')[0],
      packSize: item.packSize || undefined,
      packCount: item.packCount || undefined,
      minThreshold: item.minThreshold,
    });
    setIsAddOpen(true);
  };

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-serif font-bold text-foreground">Inventory</h1>
          <p className="text-muted-foreground text-sm mt-0.5 hidden sm:block">Manage ingredients and packaging materials.</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={(open) => {
          setIsAddOpen(open);
          if (!open) {
            setEditingItem(null);
            form.reset();
          }
        }}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1.5 md:gap-2 md:size-default">
              <Plus className="h-4 w-4" /> <span className="hidden sm:inline">Add Item</span><span className="sm:hidden">Add</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px] max-h-[90dvh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingItem ? "Edit Stock Item" : "Add New Stock Item"}</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Ingredient/Item Name</FormLabel>
                      <FormControl><Input {...field} placeholder="e.g. All Purpose Flour" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-3">
                  <FormField
                    control={form.control}
                    name="quantity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Quantity</FormLabel>
                        <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="unit"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Unit</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger><SelectValue placeholder="Select unit" /></SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="g">Grams (g)</SelectItem>
                            <SelectItem value="ml">Milliliters (ml)</SelectItem>
                            <SelectItem value="pcs">Pieces (pcs)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <FormField
                    control={form.control}
                    name="purchasePrice"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Purchase Price ($)</FormLabel>
                        <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="purchaseDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Purchase Date</FormLabel>
                        <FormControl><Input type="date" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <FormField
                    control={form.control}
                    name="packSize"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Pack Size (Opt.)</FormLabel>
                        <FormControl><Input type="number" step="0.01" {...field} value={field.value || ''} placeholder="e.g. 500" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="packCount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Pack Count (Opt.)</FormLabel>
                        <FormControl><Input type="number" {...field} value={field.value || ''} placeholder="e.g. 2" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="minThreshold"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Low Stock Alert Threshold</FormLabel>
                      <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full h-11" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingItem ? "Save Changes" : "Add to Pantry"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input 
          placeholder="Search inventory..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-9 h-10"
        />
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => <Card key={i} className="animate-pulse bg-muted h-20" />)}
        </div>
      ) : filteredItems?.length === 0 ? (
        <Card className="py-12">
          <CardContent className="text-center text-muted-foreground">
            <p>No items found. Add some ingredients to your pantry.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filteredItems?.map((item) => (
            <Card key={item.id} className={`${item.quantity <= item.minThreshold ? 'border-destructive/40' : ''}`}>
              <CardContent className="p-3 md:p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-medium text-sm md:text-base truncate">{item.name}</h3>
                      {item.quantity <= item.minThreshold && (
                        <AlertCircle className="h-3.5 w-3.5 text-destructive flex-shrink-0" />
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs md:text-sm text-muted-foreground">
                      <Badge variant={item.quantity <= item.minThreshold ? "destructive" : "secondary"} className="text-xs">
                        {item.quantity} {item.unit}
                      </Badge>
                      <span>{formatCurrency(item.pricePerUnit)}/{item.unit}</span>
                      <span className="hidden sm:inline">{formatDate(item.purchaseDate)}</span>
                    </div>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(item)}>
                      <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleDelete(item.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
