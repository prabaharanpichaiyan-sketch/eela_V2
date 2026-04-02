import { useState, useMemo } from "react";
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
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, Search, AlertCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { DatePicker } from "@/components/ui/date-picker";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";
import { useConfirmDialog } from "@/hooks/use-confirm-dialog";

const stockItemSchema = z.object({
  name: z.string().min(1, "Name is required"),
  quantity: z.coerce.number().min(0, "Quantity must be positive"),
  unit: z.enum(["kg", "g", "l", "ml", "pcs"]),
  purchasePrice: z.coerce.number().min(0, "Price must be positive"),
  purchaseDate: z.string().min(1, "Date is required"),
  packSize: z.coerce.number().optional(),
  packCount: z.coerce.number().optional(),
  minThreshold: z.coerce.number().min(0).default(0),
});

const unitConversions: Record<string, { base: string; factor: number }> = {
  kg: { base: "g", factor: 1000 },
  g: { base: "g", factor: 1 },
  l: { base: "ml", factor: 1000 },
  ml: { base: "ml", factor: 1 },
  pcs: { base: "pcs", factor: 1 },
};

type StockItemFormValues = z.infer<typeof stockItemSchema>;

export default function Stock() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { confirm, ConfirmDialog } = useConfirmDialog();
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

  const watchUnit = form.watch("unit");
  const watchPackSize = form.watch("packSize");
  const watchPackCount = form.watch("packCount");
  const watchPurchasePrice = form.watch("purchasePrice");

  const calcSummary = useMemo(() => {
    const packSize = Number(watchPackSize) || 0;
    const packCount = Number(watchPackCount) || 0;
    const price = Number(watchPurchasePrice) || 0;
    if (packSize <= 0 || packCount <= 0 || price <= 0) return null;
    const conv = unitConversions[watchUnit] || { base: watchUnit, factor: 1 };
    const totalInBase = packSize * conv.factor * packCount;
    const pricePerUnit = price / totalInBase;
    return {
      totalQty: totalInBase,
      baseUnit: conv.base,
      totalPrice: price,
      pricePerUnit,
    };
  }, [watchUnit, watchPackSize, watchPackCount, watchPurchasePrice]);

  const onSubmit = (data: StockItemFormValues) => {
    if (calcSummary) {
      data.quantity = calcSummary.totalQty;
      data.unit = calcSummary.baseUnit as any;
    }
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

  const handleDelete = async (id: number) => {
    const ok = await confirm({ title: "Delete Stock Item", description: "Are you sure you want to delete this item? This action cannot be undone.", confirmLabel: "Delete", destructive: true });
    if (ok) {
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
      unit: item.unit as "kg" | "g" | "l" | "ml" | "pcs",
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
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Inventory</h1>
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
            <Button size="sm" className="gap-1.5 rounded-lg h-9 shadow-sm shadow-primary/20">
              <Plus className="h-4 w-4" /> <span className="hidden sm:inline">Add Item</span><span className="sm:hidden">Add</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px] max-h-[90dvh] overflow-y-auto rounded-lg">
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
                      <FormControl><Input {...field} placeholder="e.g. All Purpose Flour" className="rounded-lg" /></FormControl>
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
                        <FormControl><Input type="number" step="0.01" min="0" {...field} className="rounded-lg" /></FormControl>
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
                            <SelectTrigger className="rounded-lg"><SelectValue placeholder="Select unit" /></SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="kg">Kilograms (kg)</SelectItem>
                            <SelectItem value="g">Grams (g)</SelectItem>
                            <SelectItem value="l">Liters (l)</SelectItem>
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
                        <FormLabel>Total Purchase Price (₹)</FormLabel>
                        <FormControl><Input type="number" step="0.01" min="0" {...field} className="rounded-lg" /></FormControl>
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
                        <FormControl><DatePicker value={field.value} onChange={field.onChange} /></FormControl>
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
                        <FormLabel>Pack Size ({watchUnit})</FormLabel>
                        <FormControl><Input type="number" step="0.01" min="0" {...field} value={field.value || ''} placeholder={watchUnit === "pcs" ? "e.g. 12" : "e.g. 1000"} className="rounded-lg" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="packCount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>No. of Packs</FormLabel>
                        <FormControl><Input type="number" min="0" {...field} value={field.value || ''} placeholder="e.g. 5" className="rounded-lg" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                {calcSummary && (
                  <div className="bg-primary/5 border border-primary/20 rounded-lg p-3 space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Total Stock</span>
                      <span className="font-medium">{calcSummary.totalQty.toLocaleString()} {calcSummary.baseUnit}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Total Price</span>
                      <span className="font-medium">{formatCurrency(calcSummary.totalPrice)}</span>
                    </div>
                    <div className="flex justify-between text-sm border-t border-primary/10 pt-1">
                      <span className="text-muted-foreground">Price per {calcSummary.baseUnit}</span>
                      <span className="font-semibold text-primary">{formatCurrency(calcSummary.pricePerUnit)}</span>
                    </div>
                  </div>
                )}
                <FormField
                  control={form.control}
                  name="minThreshold"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Low Stock Alert Threshold ({watchUnit})</FormLabel>
                      <FormControl><Input type="number" step="0.01" min="0" {...field} className="rounded-lg" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full h-11 rounded-lg" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingItem ? "Save Changes" : "Add to Pantry"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input 
          placeholder="Search inventory..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 h-11 rounded-lg bg-card border-0 shadow-sm"
        />
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => <div key={i} className="animate-pulse bg-card rounded-lg h-20 shadow-sm" />)}
        </div>
      ) : filteredItems?.length === 0 ? (
        <div className="bg-card rounded-lg shadow-sm py-12 text-center text-muted-foreground">
          <p>No items found. Add some ingredients to your pantry.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredItems?.map((item) => (
            <div key={item.id} className={`bg-card rounded-lg shadow-sm p-3.5 md:p-4 ${item.quantity <= item.minThreshold ? 'ring-1 ring-red-200' : ''}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1.5">
                    <h3 className="font-semibold text-sm md:text-[15px]">{item.name}</h3>
                    {item.quantity <= item.minThreshold && (
                      <AlertCircle className="h-3.5 w-3.5 text-red-500 flex-shrink-0" />
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs md:text-sm">
                    <Badge className={`text-[11px] rounded-full border-0 font-semibold ${item.quantity <= item.minThreshold ? "bg-red-50 text-red-600" : "bg-rose-50 text-rose-600"}`}>
                      {item.quantity} {item.unit}
                    </Badge>
                    <span className="text-muted-foreground">{formatCurrency(item.pricePerUnit)}/{item.unit}</span>
                    <span className="text-muted-foreground hidden sm:inline">{formatDate(item.purchaseDate)}</span>
                  </div>
                </div>
                <div className="flex gap-0.5 flex-shrink-0">
                  <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" onClick={() => openEdit(item)}>
                    <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" onClick={() => handleDelete(item.id)}>
                    <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <ConfirmDialog />
    </div>
  );
}
