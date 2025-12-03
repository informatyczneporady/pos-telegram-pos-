import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { 
  Plus, 
  Search, 
  Package, 
  Edit, 
  Trash2,
  Tag,
  MoreVertical,
  Archive,
  ArchiveRestore
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { LoadingPage, LoadingSpinner } from "@/components/loading-spinner";
import { useToast } from "@/hooks/use-toast";
import { useTelegram } from "@/hooks/use-telegram";
import { cn } from "@/lib/utils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import type { Product, Category, InsertProduct, InsertCategory } from "@shared/schema";

const productFormSchema = z.object({
  name: z.string().min(1, "Nazwa jest wymagana"),
  sku: z.string().optional(),
  categoryId: z.number().optional().nullable(),
  price: z.string().min(1, "Cena jest wymagana"),
  costPrice: z.string().optional(),
  stock: z.string().optional(),
  unit: z.string().default("szt"),
  minStock: z.string().optional(),
  isActive: z.boolean().default(true),
});

const categoryFormSchema = z.object({
  name: z.string().min(1, "Nazwa jest wymagana"),
  color: z.string().default("#3b82f6"),
});

type ProductFormValues = z.infer<typeof productFormSchema>;
type CategoryFormValues = z.infer<typeof categoryFormSchema>;

export default function ProductsPage() {
  const { toast } = useToast();
  const { hapticFeedback } = useTelegram();
  
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [showProductForm, setShowProductForm] = useState(false);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [activeTab, setActiveTab] = useState("products");
  const [showInactive, setShowInactive] = useState(false);

  // Queries
  const { data: products = [], isLoading: loadingProducts } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const { data: categories = [], isLoading: loadingCategories } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  // Product form
  const productForm = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: "",
      sku: "",
      categoryId: null,
      price: "",
      costPrice: "",
      stock: "0",
      unit: "szt",
      minStock: "0",
      isActive: true,
    },
  });

  // Category form
  const categoryForm = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: "",
      color: "#3b82f6",
    },
  });

  // Mutations
  const productMutation = useMutation({
    mutationFn: async (data: ProductFormValues) => {
      const payload = {
        ...data,
        categoryId: data.categoryId || null,
        price: data.price,
        costPrice: data.costPrice || "0",
        stock: data.stock || "0",
        minStock: data.minStock || "0",
      };
      
      if (editingProduct) {
        return apiRequest("PATCH", `/api/products/${editingProduct.id}`, payload);
      }
      return apiRequest("POST", "/api/products", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      setShowProductForm(false);
      setEditingProduct(null);
      productForm.reset();
      hapticFeedback("success");
      toast({
        title: editingProduct ? "Produkt zaktualizowany" : "Produkt dodany",
        description: "Zmiany zostaly zapisane",
      });
    },
    onError: () => {
      hapticFeedback("error");
      toast({
        title: "Blad",
        description: "Nie udalo sie zapisac produktu",
        variant: "destructive",
      });
    },
  });

  const categoryMutation = useMutation({
    mutationFn: async (data: CategoryFormValues) => {
      if (editingCategory) {
        return apiRequest("PATCH", `/api/categories/${editingCategory.id}`, data);
      }
      return apiRequest("POST", "/api/categories", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      setShowCategoryForm(false);
      setEditingCategory(null);
      categoryForm.reset();
      hapticFeedback("success");
      toast({
        title: editingCategory ? "Kategoria zaktualizowana" : "Kategoria dodana",
      });
    },
    onError: () => {
      hapticFeedback("error");
      toast({
        title: "Blad",
        description: "Nie udalo sie zapisac kategorii",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async ({ type, id }: { type: "product" | "category"; id: number }) => {
      return apiRequest("DELETE", `/api/${type === "product" ? "products" : "categories"}/${id}`);
    },
    onSuccess: (_, { type }) => {
      queryClient.invalidateQueries({ queryKey: [type === "product" ? "/api/products" : "/api/categories"] });
      hapticFeedback("success");
      toast({
        title: type === "product" ? "Produkt usuniety" : "Kategoria usunieta",
      });
    },
    onError: () => {
      hapticFeedback("error");
      toast({
        title: "Blad",
        description: "Nie udalo sie usunac",
        variant: "destructive",
      });
    },
  });

  const toggleProductActive = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) => {
      return apiRequest("PATCH", `/api/products/${id}`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      hapticFeedback("success");
    },
  });

  // Filter products
  const filteredProducts = products.filter((p) => {
    if (!showInactive && !p.isActive) return false;
    if (selectedCategory && p.categoryId !== selectedCategory) return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return p.name.toLowerCase().includes(query) || p.sku?.toLowerCase().includes(query);
    }
    return true;
  });

  // Open edit forms
  const openProductEdit = (product: Product) => {
    setEditingProduct(product);
    productForm.reset({
      name: product.name,
      sku: product.sku || "",
      categoryId: product.categoryId,
      price: product.price,
      costPrice: product.costPrice || "",
      stock: product.stock || "0",
      unit: product.unit || "szt",
      minStock: product.minStock || "0",
      isActive: product.isActive ?? true,
    });
    setShowProductForm(true);
  };

  const openCategoryEdit = (category: Category) => {
    setEditingCategory(category);
    categoryForm.reset({
      name: category.name,
      color: category.color || "#3b82f6",
    });
    setShowCategoryForm(true);
  };

  if (loadingProducts || loadingCategories) {
    return <LoadingPage message="Ladowanie produktow..." />;
  }

  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Produkty" showSettings />

      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
        <div className="px-4 pt-4">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="products" data-testid="tab-products">
              Produkty ({products.filter(p => p.isActive).length})
            </TabsTrigger>
            <TabsTrigger value="categories" data-testid="tab-categories">
              Kategorie ({categories.length})
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="products" className="flex-1 flex flex-col mt-0">
          {/* Search and filters */}
          <div className="p-4 space-y-3 border-b border-border">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Szukaj produktu..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-12"
                data-testid="input-search-products"
              />
            </div>
            
            <div className="flex items-center justify-between gap-4">
              <ScrollArea className="flex-1 whitespace-nowrap">
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant={selectedCategory === null ? "default" : "outline"}
                    onClick={() => setSelectedCategory(null)}
                  >
                    Wszystkie
                  </Button>
                  {categories.map((cat) => (
                    <Button
                      key={cat.id}
                      size="sm"
                      variant={selectedCategory === cat.id ? "default" : "outline"}
                      onClick={() => setSelectedCategory(cat.id)}
                    >
                      {cat.name}
                    </Button>
                  ))}
                </div>
              </ScrollArea>
              
              <div className="flex items-center gap-2">
                <Switch
                  checked={showInactive}
                  onCheckedChange={setShowInactive}
                  id="show-inactive"
                />
                <Label htmlFor="show-inactive" className="text-xs text-muted-foreground whitespace-nowrap">
                  Nieaktywne
                </Label>
              </div>
            </div>
          </div>

          {/* Products list */}
          <ScrollArea className="flex-1 p-4 pb-safe">
            {filteredProducts.length === 0 ? (
              <EmptyState
                icon={Package}
                title="Brak produktow"
                description={searchQuery ? "Zmien kryteria wyszukiwania" : "Dodaj pierwszy produkt"}
                actionLabel="Dodaj produkt"
                onAction={() => {
                  productForm.reset();
                  setEditingProduct(null);
                  setShowProductForm(true);
                }}
              />
            ) : (
              <div className="space-y-2">
                {filteredProducts.map((product) => {
                  const category = categories.find((c) => c.id === product.categoryId);
                  const isLowStock = Number(product.stock) <= Number(product.minStock);
                  
                  return (
                    <Card 
                      key={product.id} 
                      className={cn(
                        "p-4 hover-elevate cursor-pointer",
                        !product.isActive && "opacity-60"
                      )}
                      onClick={() => openProductEdit(product)}
                      data-testid={`product-item-${product.id}`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-medium truncate">{product.name}</h3>
                            {!product.isActive && (
                              <Badge variant="secondary" className="text-xs">
                                Nieaktywny
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            {product.sku && <span>SKU: {product.sku}</span>}
                            {category && (
                              <Badge 
                                variant="outline" 
                                style={{ borderColor: category.color, color: category.color }}
                              >
                                {category.name}
                              </Badge>
                            )}
                          </div>
                        </div>
                        
                        <div className="text-right">
                          <p className="price-display font-semibold text-lg">
                            {Number(product.price).toFixed(2)} zl
                          </p>
                          <p className={cn(
                            "text-sm",
                            isLowStock ? "text-destructive font-medium" : "text-muted-foreground"
                          )}>
                            {Number(product.stock).toFixed(1)} {product.unit}
                          </p>
                        </div>

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <Button size="icon" variant="ghost">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={(e) => {
                              e.stopPropagation();
                              openProductEdit(product);
                            }}>
                              <Edit className="h-4 w-4 mr-2" />
                              Edytuj
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={(e) => {
                              e.stopPropagation();
                              toggleProductActive.mutate({ 
                                id: product.id, 
                                isActive: !product.isActive 
                              });
                            }}>
                              {product.isActive ? (
                                <>
                                  <Archive className="h-4 w-4 mr-2" />
                                  Dezaktywuj
                                </>
                              ) : (
                                <>
                                  <ArchiveRestore className="h-4 w-4 mr-2" />
                                  Aktywuj
                                </>
                              )}
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              className="text-destructive"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteMutation.mutate({ type: "product", id: product.id });
                              }}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Usun
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </ScrollArea>

          {/* Add product button */}
          <div className="fixed bottom-20 right-4">
            <Button
              size="lg"
              className="h-14 w-14 rounded-full shadow-lg"
              onClick={() => {
                productForm.reset();
                setEditingProduct(null);
                setShowProductForm(true);
              }}
              data-testid="button-add-product"
            >
              <Plus className="h-6 w-6" />
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="categories" className="flex-1 flex flex-col mt-0">
          <ScrollArea className="flex-1 p-4 pb-safe">
            {categories.length === 0 ? (
              <EmptyState
                icon={Tag}
                title="Brak kategorii"
                description="Dodaj kategorie produktow"
                actionLabel="Dodaj kategorie"
                onAction={() => {
                  categoryForm.reset();
                  setEditingCategory(null);
                  setShowCategoryForm(true);
                }}
              />
            ) : (
              <div className="space-y-2">
                {categories.map((category) => {
                  const productCount = products.filter(p => p.categoryId === category.id).length;
                  
                  return (
                    <Card 
                      key={category.id} 
                      className="p-4 hover-elevate cursor-pointer"
                      onClick={() => openCategoryEdit(category)}
                      data-testid={`category-item-${category.id}`}
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div 
                            className="w-10 h-10 rounded-md flex items-center justify-center"
                            style={{ backgroundColor: category.color + "20", color: category.color }}
                          >
                            <Tag className="h-5 w-5" />
                          </div>
                          <div>
                            <h3 className="font-medium">{category.name}</h3>
                            <p className="text-sm text-muted-foreground">
                              {productCount} produkt{productCount === 1 ? "" : productCount < 5 ? "y" : "ow"}
                            </p>
                          </div>
                        </div>
                        
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <Button size="icon" variant="ghost">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={(e) => {
                              e.stopPropagation();
                              openCategoryEdit(category);
                            }}>
                              <Edit className="h-4 w-4 mr-2" />
                              Edytuj
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              className="text-destructive"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteMutation.mutate({ type: "category", id: category.id });
                              }}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Usun
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </ScrollArea>

          {/* Add category button */}
          <div className="fixed bottom-20 right-4">
            <Button
              size="lg"
              className="h-14 w-14 rounded-full shadow-lg"
              onClick={() => {
                categoryForm.reset();
                setEditingCategory(null);
                setShowCategoryForm(true);
              }}
              data-testid="button-add-category"
            >
              <Plus className="h-6 w-6" />
            </Button>
          </div>
        </TabsContent>
      </Tabs>

      {/* Product form sheet */}
      <Sheet open={showProductForm} onOpenChange={setShowProductForm}>
        <SheetContent side="bottom" className="h-[90vh]">
          <SheetHeader>
            <SheetTitle>{editingProduct ? "Edytuj produkt" : "Nowy produkt"}</SheetTitle>
          </SheetHeader>
          
          <ScrollArea className="h-[calc(90vh-120px)] mt-4">
            <Form {...productForm}>
              <form 
                onSubmit={productForm.handleSubmit((data) => productMutation.mutate(data))}
                className="space-y-4 px-1"
              >
                <FormField
                  control={productForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nazwa produktu</FormLabel>
                      <FormControl>
                        <Input {...field} className="h-12" data-testid="input-product-name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={productForm.control}
                  name="sku"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>SKU / Kod</FormLabel>
                      <FormControl>
                        <Input {...field} className="h-12" data-testid="input-product-sku" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={productForm.control}
                  name="categoryId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Kategoria</FormLabel>
                      <Select 
                        value={field.value?.toString() || ""} 
                        onValueChange={(v) => field.onChange(v ? Number(v) : null)}
                      >
                        <FormControl>
                          <SelectTrigger className="h-12" data-testid="select-product-category">
                            <SelectValue placeholder="Wybierz kategorie" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="">Brak kategorii</SelectItem>
                          {categories.map((cat) => (
                            <SelectItem key={cat.id} value={cat.id.toString()}>
                              {cat.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={productForm.control}
                    name="price"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Cena sprzedazy (zl)</FormLabel>
                        <FormControl>
                          <Input 
                            {...field} 
                            type="number" 
                            step="0.01" 
                            className="h-12" 
                            data-testid="input-product-price"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={productForm.control}
                    name="costPrice"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Cena zakupu (zl)</FormLabel>
                        <FormControl>
                          <Input 
                            {...field} 
                            type="number" 
                            step="0.01" 
                            className="h-12"
                            data-testid="input-product-cost"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <FormField
                    control={productForm.control}
                    name="stock"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Stan</FormLabel>
                        <FormControl>
                          <Input 
                            {...field} 
                            type="number" 
                            step="0.001" 
                            className="h-12"
                            data-testid="input-product-stock"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={productForm.control}
                    name="unit"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Jednostka</FormLabel>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger className="h-12" data-testid="select-product-unit">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="szt">szt</SelectItem>
                            <SelectItem value="g">g</SelectItem>
                            <SelectItem value="kg">kg</SelectItem>
                            <SelectItem value="ml">ml</SelectItem>
                            <SelectItem value="l">l</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={productForm.control}
                    name="minStock"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Min. stan</FormLabel>
                        <FormControl>
                          <Input 
                            {...field} 
                            type="number" 
                            step="0.001" 
                            className="h-12"
                            data-testid="input-product-min-stock"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={productForm.control}
                  name="isActive"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between p-4 bg-muted/50 rounded-md">
                      <FormLabel className="!mt-0">Produkt aktywny</FormLabel>
                      <FormControl>
                        <Switch 
                          checked={field.value} 
                          onCheckedChange={field.onChange}
                          data-testid="switch-product-active"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <div className="pt-4">
                  <Button 
                    type="submit" 
                    className="w-full h-12"
                    disabled={productMutation.isPending}
                    data-testid="button-save-product"
                  >
                    {productMutation.isPending ? (
                      <LoadingSpinner size="sm" className="mr-2" />
                    ) : null}
                    {editingProduct ? "Zapisz zmiany" : "Dodaj produkt"}
                  </Button>
                </div>
              </form>
            </Form>
          </ScrollArea>
        </SheetContent>
      </Sheet>

      {/* Category form dialog */}
      <Dialog open={showCategoryForm} onOpenChange={setShowCategoryForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingCategory ? "Edytuj kategorie" : "Nowa kategoria"}</DialogTitle>
          </DialogHeader>
          
          <Form {...categoryForm}>
            <form 
              onSubmit={categoryForm.handleSubmit((data) => categoryMutation.mutate(data))}
              className="space-y-4"
            >
              <FormField
                control={categoryForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nazwa kategorii</FormLabel>
                    <FormControl>
                      <Input {...field} className="h-12" data-testid="input-category-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={categoryForm.control}
                name="color"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Kolor</FormLabel>
                    <div className="flex gap-2">
                      {["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"].map((color) => (
                        <button
                          key={color}
                          type="button"
                          className={cn(
                            "w-10 h-10 rounded-md transition-all",
                            field.value === color && "ring-2 ring-offset-2 ring-primary"
                          )}
                          style={{ backgroundColor: color }}
                          onClick={() => field.onChange(color)}
                        />
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button 
                  type="submit" 
                  className="w-full h-12"
                  disabled={categoryMutation.isPending}
                  data-testid="button-save-category"
                >
                  {categoryMutation.isPending ? (
                    <LoadingSpinner size="sm" className="mr-2" />
                  ) : null}
                  {editingCategory ? "Zapisz zmiany" : "Dodaj kategorie"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
