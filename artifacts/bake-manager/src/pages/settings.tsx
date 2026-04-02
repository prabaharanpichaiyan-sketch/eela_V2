import { useState } from "react";
import { useTheme } from "@/hooks/use-theme";
import { useAuth } from "@workspace/replit-auth-web";
import { useListCategories, useCreateCategory, useUpdateCategory, useDeleteCategory, getListCategoriesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Sun, Moon, Monitor, LogOut, Palette, User, Shield, Tag, Plus, Pencil, Trash2, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useConfirmDialog } from "@/hooks/use-confirm-dialog";

export default function Settings() {
  const { theme, setTheme } = useTheme();
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const { confirm, ConfirmDialog } = useConfirmDialog();
  const queryClient = useQueryClient();
  const { data: categories, isLoading: isLoadingCategories } = useListCategories();
  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();
  const deleteMutation = useDeleteCategory();

  const [newCategoryName, setNewCategoryName] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState("");

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey() });

  const handleAdd = () => {
    if (!newCategoryName.trim()) return;
    createMutation.mutate({ data: { name: newCategoryName.trim() } }, {
      onSuccess: () => {
        toast({ title: "Category added" });
        setNewCategoryName("");
        invalidate();
      }
    });
  };

  const handleUpdate = (id: number) => {
    if (!editingName.trim()) return;
    updateMutation.mutate({ id, data: { name: editingName.trim() } }, {
      onSuccess: () => {
        toast({ title: "Category updated" });
        setEditingId(null);
        setEditingName("");
        invalidate();
      }
    });
  };

  const handleDelete = async (id: number) => {
    const ok = await confirm({ title: "Delete Category", description: "Delete this category? Existing expenses using it will keep their category label.", confirmLabel: "Delete", destructive: true });
    if (!ok) return;
    deleteMutation.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Category deleted" });
        invalidate();
      }
    });
  };

  const themeOptions = [
    { value: "light" as const, label: "Light", icon: Sun, description: "Classic bright appearance" },
    { value: "dark" as const, label: "Dark", icon: Moon, description: "Easy on the eyes" },
    { value: "system" as const, label: "System", icon: Monitor, description: "Follow device settings" },
  ];

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-foreground">Settings</h1>
        <p className="text-muted-foreground text-sm mt-0.5 hidden sm:block">Manage your preferences and account.</p>
      </div>

      {user && (
        <div className="bg-card rounded-lg shadow-sm p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <User className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">{user.username || "Chef"}</p>
              <p className="text-xs text-muted-foreground">Logged in</p>
            </div>
          </div>
        </div>
      )}

      <div className="bg-card rounded-lg shadow-sm overflow-hidden">
        <div className="px-4 pt-4 pb-2 flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <Tag className="h-4 w-4 text-primary" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-foreground">Expense Categories</h2>
            <p className="text-[11px] text-muted-foreground">Manage your expense categories</p>
          </div>
        </div>
        <div className="p-3 space-y-2">
          {isLoadingCategories ? (
            <div className="space-y-2">
              {[...Array(3)].map((_, i) => <div key={i} className="animate-pulse bg-muted/50 rounded-lg h-10" />)}
            </div>
          ) : (
            <>
              {categories?.map((cat) => (
                <div key={cat.id} className="flex items-center gap-2">
                  {editingId === cat.id ? (
                    <>
                      <Input
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        className="flex-1 h-10 rounded-lg"
                        autoFocus
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 rounded-lg text-green-600 hover:bg-green-50"
                        onClick={() => handleUpdate(cat.id)}
                        disabled={updateMutation.isPending}
                      >
                        <Check className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 rounded-lg"
                        onClick={() => { setEditingId(null); setEditingName(""); }}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </>
                  ) : (
                    <>
                      <div className="flex-1 h-10 px-3 rounded-lg bg-muted/50 flex items-center">
                        <span className="text-sm font-medium">{cat.name}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 rounded-lg"
                        onClick={() => { setEditingId(cat.id); setEditingName(cat.name); }}
                      >
                        <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 rounded-lg text-red-500 hover:bg-red-50"
                        onClick={() => handleDelete(cat.id)}
                        disabled={deleteMutation.isPending}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </>
                  )}
                </div>
              ))}
              <div className="flex items-center gap-2 pt-1">
                <Input
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="New category name..."
                  className="flex-1 h-10 rounded-lg"
                />
                <Button
                  size="sm"
                  className="h-10 px-4 rounded-lg gap-1.5"
                  onClick={handleAdd}
                  disabled={createMutation.isPending || !newCategoryName.trim()}
                >
                  <Plus className="h-4 w-4" /> Add
                </Button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="bg-card rounded-lg shadow-sm overflow-hidden">
        <div className="px-4 pt-4 pb-2 flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <Palette className="h-4 w-4 text-primary" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-foreground">Appearance</h2>
            <p className="text-[11px] text-muted-foreground">Choose your preferred theme</p>
          </div>
        </div>
        <div className="p-3 grid grid-cols-3 gap-2">
          {themeOptions.map((opt) => {
            const isActive = theme === opt.value;
            return (
              <button
                key={opt.value}
                onClick={() => setTheme(opt.value)}
                className={`flex flex-col items-center gap-2 p-3 rounded-lg transition-all text-center ${
                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm shadow-primary/25"
                    : "bg-muted/50 text-muted-foreground hover:bg-muted"
                }`}
              >
                <opt.icon className="h-5 w-5" />
                <span className="text-xs font-semibold">{opt.label}</span>
                <span className={`text-[10px] leading-tight ${isActive ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                  {opt.description}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-card rounded-lg shadow-sm overflow-hidden">
        <div className="px-4 pt-4 pb-2 flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <Shield className="h-4 w-4 text-primary" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-foreground">Account</h2>
            <p className="text-[11px] text-muted-foreground">Manage your account</p>
          </div>
        </div>
        <div className="p-3">
          <Button
            variant="outline"
            className="w-full justify-start gap-3 rounded-lg h-11 border-destructive/20 text-destructive hover:bg-destructive/5 hover:text-destructive"
            onClick={() => logout()}
          >
            <LogOut className="h-4 w-4" />
            Log out
          </Button>
        </div>
      </div>
      <ConfirmDialog />
    </div>
  );
}
