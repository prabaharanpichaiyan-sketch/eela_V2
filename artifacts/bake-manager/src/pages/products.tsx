import { useState } from "react";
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
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Pencil, Trash2, Image as ImageIcon } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";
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
  const { data: products, isLoading } = useListProducts();
  const { data: stockItems } = useListStockItems();
  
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

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to remove this recipe?")) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          toast({ title: "Recipe deleted" });
          invalidateQueries();
        }
      });
    }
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
    setIsAddOpen(true);
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Menu & Recipes</h1>
          <p className="text-muted-foreground mt-1">Manage your offerings and track ingredient costs.</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={(open) => {
          setIsAddOpen(open);
          if (!open) {
            setEditingItem(null);
            form.reset();
          }
        }}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" /> Add Recipe
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingItem ? "Edit Recipe" : "Add New Recipe"}</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Product Name</FormLabel>
                      <FormControl><Input {...field} placeholder="e.g. Sourdough Loaf" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="sellingPrice"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Selling Price ($)</FormLabel>
                        <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="imageUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Image URL (Optional)</FormLabel>
                        <FormControl><Input {...field} placeholder="https://..." value={field.value || ''} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <FormLabel className="text-base font-serif">Recipe Ingredients</FormLabel>
                    <Button type="button" variant="outline" size="sm" onClick={() => append({ stockItemId: 0, quantityNeeded: 0 })}>
                      <Plus className="h-3 w-3 mr-1" /> Add Ingredient
                    </Button>
                  </div>
                  
                  {fields.length === 0 && (
                    <div className="text-sm text-muted-foreground p-4 bg-muted/50 rounded-md text-center">
                      No ingredients added yet. Add ingredients to track costs automatically.
                    </div>
                  )}

                  {fields.map((field, index) => (
                    <div key={field.id} className="flex gap-2 items-end bg-muted/30 p-3 rounded-md">
                      <FormField
                        control={form.control}
                        name={`ingredients.${index}.stockItemId`}
                        render={({ field }) => (
                          <FormItem className="flex-1">
                            <FormLabel className="text-xs">Ingredient</FormLabel>
                            <Select onValueChange={(val) => field.onChange(Number(val))} value={field.value ? field.value.toString() : ""}>
                              <FormControl>
                                <SelectTrigger><SelectValue placeholder="Select ingredient" /></SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {stockItems?.map(item => (
                                  <SelectItem key={item.id} value={item.id.toString()}>{item.name} (per {item.unit})</SelectItem>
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
                          <FormItem className="w-24">
                            <FormLabel className="text-xs">Qty</FormLabel>
                            <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button type="button" variant="ghost" size="icon" className="mb-0.5" onClick={() => remove(index)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>

                <Button type="submit" className="w-full" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingItem ? "Save Changes" : "Save Recipe"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {isLoading ? (
          [...Array(4)].map((_, i) => <Card key={i} className="animate-pulse bg-muted h-64" />)
        ) : products?.length === 0 ? (
          <div className="col-span-full py-12 text-center text-muted-foreground bg-card border border-border rounded-xl">
            <ImageIcon className="h-12 w-12 mx-auto mb-3 opacity-20" />
            <p>Your menu is empty.</p>
            <p className="text-sm">Add your first recipe to get started.</p>
          </div>
        ) : (
          products?.map(product => (
            <Card key={product.id} className="overflow-hidden flex flex-col">
              {product.imageUrl ? (
                <div className="h-40 w-full overflow-hidden bg-muted">
                  <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover object-center" />
                </div>
              ) : (
                <div className="h-40 w-full bg-muted flex items-center justify-center">
                  <ImageIcon className="h-10 w-10 text-muted-foreground/30" />
                </div>
              )}
              <CardContent className="p-5 flex-1 flex flex-col">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-serif font-bold text-lg leading-tight">{product.name}</h3>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(product)}>
                      <Pencil className="h-3 w-3" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 hover:text-destructive" onClick={() => handleDelete(product.id)}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
                
                <div className="mt-auto space-y-3 pt-4 border-t border-border">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Cost to make:</span>
                    <span className="font-medium">{formatCurrency(product.costPrice)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Selling price:</span>
                    <span className="font-bold text-primary">{formatCurrency(product.sellingPrice)}</span>
                  </div>
                  <div className="flex justify-between text-sm text-accent-foreground bg-accent/30 px-2 py-1 rounded">
                    <span>Margin:</span>
                    <span className="font-medium">{formatCurrency(product.sellingPrice - product.costPrice)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
