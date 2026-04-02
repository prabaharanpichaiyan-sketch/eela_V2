import { useState, useRef } from "react";
import { 
  useListProducts,
  useCreateProduct,
  useUpdateProduct,
  useDeleteProduct,
  useListStockItems,
  getListProductsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatCurrency } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Plus, Pencil, Trash2, Image as ImageIcon, Upload, X, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";
import { useConfirmDialog } from "@/hooks/use-confirm-dialog";
import { useUpload } from "@/hooks/use-upload";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const productIngredientSchema = z.object({
  stockItemId: z.coerce.number().min(1, "Ingredient is required"),
  quantityNeeded: z.coerce.number().min(0.01, "Quantity must be greater than 0"),
});

const productSchema = z.object({
  name: z.string().min(1, "Name is required"),
  sellingPrice: z.coerce.number().min(0, "Price must be positive"),
  imageUrl: z.string().optional(),
  ingredients: z.array(productIngredientSchema)
});

type ProductFormValues = z.infer<typeof productSchema>;

export default function Products() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { confirm, ConfirmDialog } = useConfirmDialog();
  const { data: products, isLoading } = useListProducts();
  const { data: stockItems } = useListStockItems();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const { uploadFile, isUploading } = useUpload();
  
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);

  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();
  const deleteMutation = useDeleteProduct();

  const invalidateQueries = () => {
    queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
  };

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      sellingPrice: 0,
      imageUrl: "",
      ingredients: [],
    }
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "ingredients"
  });

  const onSubmit = (data: ProductFormValues) => {
    if (editingItem) {
      updateMutation.mutate({ id: editingItem.id, data }, {
        onSuccess: () => {
          toast({ title: "Recipe updated" });
          setIsAddOpen(false);
          setEditingItem(null);
          invalidateQueries();
          form.reset();
        }
      });
    } else {
      createMutation.mutate({ data }, {
        onSuccess: () => {
          toast({ title: "Recipe added to catalog" });
          setIsAddOpen(false);
          invalidateQueries();
          form.reset();
        }
      });
    }
  };

  const handleDelete = async (id: number) => {
    const ok = await confirm({ title: "Delete Recipe", description: "Are you sure you want to remove this recipe? This action cannot be undone.", confirmLabel: "Delete", destructive: true });
    if (ok) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          toast({ title: "Recipe deleted" });
          invalidateQueries();
        }
      });
    }
  };

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({ title: "Please select an image file", variant: "destructive" });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "Image must be under 5MB", variant: "destructive" });
      return;
    }
    const localPreview = URL.createObjectURL(file);
    setImagePreview(localPreview);
    const result = await uploadFile(file);
    if (result) {
      form.setValue("imageUrl", `/api/storage${result.objectPath}`);
      toast({ title: "Image uploaded" });
    } else {
      setImagePreview(null);
      toast({ title: "Upload failed", variant: "destructive" });
    }
  };

  const clearImage = () => {
    form.setValue("imageUrl", "");
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const openEdit = (item: any) => {
    setEditingItem(item);
    form.reset({
      name: item.name,
      sellingPrice: item.sellingPrice,
      imageUrl: item.imageUrl || "",
      ingredients: item.ingredients.map((ing: any) => ({
        stockItemId: ing.stockItemId,
        quantityNeeded: ing.quantityNeeded,
      })),
    });
    setImagePreview(item.imageUrl || null);
    setIsAddOpen(true);
  };

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Recipes</h1>
          <p className="text-muted-foreground text-sm mt-0.5 hidden sm:block">Manage your offerings and track ingredient costs.</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={(open) => {
          setIsAddOpen(open);
          if (!open) {
            setEditingItem(null);
            form.reset();
            setImagePreview(null);
            if (fileInputRef.current) fileInputRef.current.value = "";
          }
        }}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1.5 rounded-lg h-9 shadow-sm shadow-primary/20">
              <Plus className="h-4 w-4" /> <span className="hidden sm:inline">Add Recipe</span><span className="sm:hidden">Add</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px] max-h-[90dvh] overflow-y-auto rounded-lg">
            <DialogHeader>
              <DialogTitle>{editingItem ? "Edit Recipe" : "Add New Recipe"}</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Product Name</FormLabel>
                      <FormControl><Input {...field} placeholder="e.g. Sourdough Loaf" className="rounded-lg" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="sellingPrice"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Selling Price (₹)</FormLabel>
                      <FormControl><Input type="number" step="0.01" min="0" {...field} className="rounded-lg" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {(() => {
                  const ingredientFields = form.watch("ingredients") || [];
                  const totalCost = ingredientFields.reduce((sum: number, ing: any) => {
                    const si = stockItems?.find(s => s.id === ing.stockItemId);
                    return sum + (si ? si.pricePerUnit * (ing.quantityNeeded || 0) : 0);
                  }, 0);
                  const sellingPrice = Number(form.watch("sellingPrice")) || 0;
                  const profit = sellingPrice - totalCost;
                  if (totalCost <= 0) return null;
                  return (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex justify-between items-center bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2 text-sm font-bold text-red-600">
                        <span>Expense</span>
                        <span>{formatCurrency(totalCost)}</span>
                      </div>
                      {sellingPrice > 0 && (
                        <div className={`flex justify-between items-center rounded-lg px-3 py-2 text-sm font-bold ${profit >= 0 ? "bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-900 text-green-600" : "bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-600"}`}>
                          <span>Profit</span>
                          <span>{formatCurrency(profit)}</span>
                        </div>
                      )}
                    </div>
                  );
                })()}
                <div>
                  <label className="text-sm font-medium mb-2 block">Product Image (Optional)</label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageSelect}
                  />
                  {imagePreview || form.watch("imageUrl") ? (
                    <div className="relative rounded-lg overflow-hidden border border-border bg-muted">
                      <img
                        src={imagePreview || form.watch("imageUrl") || ""}
                        alt="Preview"
                        className="w-full h-36 object-cover"
                      />
                      <div className="absolute top-2 right-2 flex gap-1.5">
                        <Button
                          type="button"
                          variant="secondary"
                          size="icon"
                          className="h-7 w-7 rounded-full bg-black/50 hover:bg-black/70 text-white border-0"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={isUploading}
                        >
                          <Upload className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          size="icon"
                          className="h-7 w-7 rounded-full bg-black/50 hover:bg-black/70 text-white border-0"
                          onClick={clearImage}
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                      {isUploading && (
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                          <Loader2 className="h-6 w-6 text-white animate-spin" />
                        </div>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploading}
                      className="w-full h-28 rounded-lg border-2 border-dashed border-border hover:border-primary/50 bg-muted/30 hover:bg-muted/50 transition-colors flex flex-col items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isUploading ? (
                        <Loader2 className="h-6 w-6 text-muted-foreground animate-spin" />
                      ) : (
                        <Upload className="h-6 w-6 text-muted-foreground" />
                      )}
                      <span className="text-xs text-muted-foreground">
                        {isUploading ? "Uploading..." : "Click to upload image"}
                      </span>
                    </button>
                  )}
                </div>
                
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Ingredients</span>
                    <Button type="button" variant="outline" size="sm" className="h-8 text-xs rounded-lg" onClick={() => append({ stockItemId: 0, quantityNeeded: 0 })}>
                      <Plus className="h-3 w-3 mr-1" /> Add
                    </Button>
                  </div>
                  
                  {fields.length === 0 && (
                    <div className="text-sm text-muted-foreground p-3 bg-muted/50 rounded-lg text-center">
                      No ingredients added yet.
                    </div>
                  )}

                  {fields.length > 0 && (
                    <div className="flex gap-2 px-2.5 text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                      <span className="flex-1">Ingredient</span>
                      <span className="w-20 text-center">Qty</span>
                      <span className="w-16 text-right">Price</span>
                      <span className="w-9" />
                    </div>
                  )}

                  {fields.map((field, index) => {
                    const watchedStockId = form.watch(`ingredients.${index}.stockItemId`);
                    const watchedQty = form.watch(`ingredients.${index}.quantityNeeded`);
                    const stockItem = stockItems?.find(s => s.id === watchedStockId);
                    const linePrice = stockItem ? stockItem.pricePerUnit * (watchedQty || 0) : 0;
                    return (
                      <div key={field.id} className="flex gap-2 items-center bg-muted/30 p-2.5 rounded-lg">
                        <FormField
                          control={form.control}
                          name={`ingredients.${index}.stockItemId`}
                          render={({ field }) => (
                            <FormItem className="flex-1 space-y-0">
                              <FormLabel className="sr-only">Ingredient</FormLabel>
                              <Select onValueChange={(val) => field.onChange(Number(val))} value={field.value ? field.value.toString() : ""}>
                                <FormControl>
                                  <SelectTrigger className="h-9 rounded-lg"><SelectValue placeholder="Select ingredient" /></SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {stockItems?.map(item => (
                                    <SelectItem key={item.id} value={item.id.toString()}>{item.name} ({item.unit})</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`ingredients.${index}.quantityNeeded`}
                          render={({ field }) => (
                            <FormItem className="w-20 space-y-0">
                              <FormLabel className="sr-only">Quantity</FormLabel>
                              <FormControl><Input type="number" step="0.01" min="0" className="h-9 rounded-lg" {...field} /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <span className="w-16 text-right text-xs font-medium text-muted-foreground tabular-nums">
                          {formatCurrency(linePrice)}
                        </span>
                        <Button type="button" variant="ghost" size="icon" className="h-9 w-9 flex-shrink-0 rounded-lg" onClick={() => remove(index)}>
                          <Trash2 className="h-3.5 w-3.5 text-red-500" />
                        </Button>
                      </div>
                    );
                  })}

                  {fields.length > 0 && (() => {
                    const totalCost = fields.reduce((sum, _, index) => {
                      const sid = form.watch(`ingredients.${index}.stockItemId`);
                      const qty = form.watch(`ingredients.${index}.quantityNeeded`);
                      const si = stockItems?.find(s => s.id === sid);
                      return sum + (si ? si.pricePerUnit * (qty || 0) : 0);
                    }, 0);
                    return (
                      <div className="flex justify-between items-center px-2.5 pt-1.5 border-t border-border/50 text-sm font-semibold">
                        <span>Total Cost</span>
                        <span>{formatCurrency(totalCost)}</span>
                      </div>
                    );
                  })()}
                </div>

                <Button type="submit" className="w-full h-11 rounded-lg" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingItem ? "Save Changes" : "Save Recipe"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-4">
        {isLoading ? (
          [...Array(4)].map((_, i) => <div key={i} className="animate-pulse bg-card rounded-lg h-48 md:h-64 shadow-sm" />)
        ) : products?.length === 0 ? (
          <div className="col-span-full bg-card rounded-lg shadow-sm py-12 text-center text-muted-foreground">
            <ImageIcon className="h-10 w-10 mx-auto mb-3 opacity-20" />
            <p>Your menu is empty.</p>
            <p className="text-sm">Add your first recipe to get started.</p>
          </div>
        ) : (
          products?.map(product => (
            <div key={product.id} className="bg-card rounded-lg shadow-sm overflow-hidden flex flex-col">
              {product.imageUrl ? (
                <div className="h-28 md:h-40 w-full overflow-hidden bg-muted">
                  <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover object-center" />
                </div>
              ) : (
                <div className="h-28 md:h-40 w-full bg-gradient-to-br from-rose-50 to-pink-50 flex items-center justify-center">
                  <ImageIcon className="h-8 w-8 md:h-10 md:w-10 text-rose-200" />
                </div>
              )}
              <div className="p-3 md:p-4 flex-1 flex flex-col">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-bold text-sm md:text-[15px] leading-tight">{product.name}</h3>
                  <div className="flex gap-0.5">
                    <Button variant="ghost" size="icon" className="h-7 w-7 rounded-lg" onClick={() => openEdit(product)}>
                      <Pencil className="h-3 w-3" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 rounded-lg hover:text-red-500" onClick={() => handleDelete(product.id)}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
                
                <div className="mt-auto space-y-1.5 pt-2 border-t border-border/50">
                  <div className="flex justify-between text-xs md:text-sm">
                    <span className="text-muted-foreground">Cost</span>
                    <span className="font-medium">{formatCurrency(product.costPrice)}</span>
                  </div>
                  <div className="flex justify-between text-xs md:text-sm">
                    <span className="text-muted-foreground">Price</span>
                    <span className="font-bold text-primary">{formatCurrency(product.sellingPrice)}</span>
                  </div>
                  <div className="flex justify-between text-xs md:text-sm bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-lg font-semibold">
                    <span>Margin</span>
                    <span>{formatCurrency(product.sellingPrice - product.costPrice)}</span>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
      <ConfirmDialog />
    </div>
  );
}
