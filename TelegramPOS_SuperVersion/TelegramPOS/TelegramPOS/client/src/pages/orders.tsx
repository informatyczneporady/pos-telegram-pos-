import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { 
  Plus, 
  Search, 
  ClipboardList, 
  Phone,
  Calendar,
  Clock,
  Check,
  X,
  MoreVertical,
  FileText,
  User,
  Package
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
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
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
import type { Order, OrderItem, Customer, Product, PaymentMethod } from "@shared/schema";

interface OrderWithItems extends Order {
  items: OrderItem[];
  customer?: Customer | null;
  paymentMethod?: PaymentMethod | null;
}

const orderFormSchema = z.object({
  customerId: z.number().optional().nullable(),
  items: z.array(z.object({
    productId: z.number(),
    quantity: z.number().min(0.001),
  })).min(1, "Dodaj przynajmniej jeden produkt"),
  paymentMethodId: z.number().optional().nullable(),
  pickupDate: z.string().optional(),
  notes: z.string().optional(),
});

type OrderFormValues = z.infer<typeof orderFormSchema>;

export default function OrdersPage() {
  const { toast } = useToast();
  const { hapticFeedback } = useTelegram();
  
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("pending");
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [showOrderDetails, setShowOrderDetails] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<OrderWithItems | null>(null);
  const [orderItems, setOrderItems] = useState<{ productId: number; quantity: number }[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<number | null>(null);
  const [productQuantity, setProductQuantity] = useState("1");

  // Queries
  const { data: orders = [], isLoading } = useQuery<OrderWithItems[]>({
    queryKey: ["/api/orders"],
  });

  const { data: customers = [] } = useQuery<Customer[]>({
    queryKey: ["/api/customers"],
  });

  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const { data: paymentMethods = [] } = useQuery<PaymentMethod[]>({
    queryKey: ["/api/payment-methods"],
  });

  // Form
  const form = useForm<OrderFormValues>({
    resolver: zodResolver(orderFormSchema),
    defaultValues: {
      customerId: null,
      items: [],
      paymentMethodId: null,
      pickupDate: "",
      notes: "",
    },
  });

  // Mutations
  const createOrderMutation = useMutation({
    mutationFn: async (data: OrderFormValues) => {
      const items = data.items.map((item) => {
        const product = products.find((p) => p.id === item.productId);
        return {
          productId: item.productId,
          productName: product?.name || "",
          quantity: item.quantity,
          unitPrice: product?.price || "0",
          costPrice: product?.costPrice || "0",
          total: (Number(product?.price || 0) * item.quantity).toFixed(2),
        };
      });

      const subtotal = items.reduce((sum, item) => sum + Number(item.total), 0);

      return apiRequest("POST", "/api/orders", {
        ...data,
        items,
        subtotal: subtotal.toFixed(2),
        total: subtotal.toFixed(2),
        type: "order",
        status: "pending",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      setShowOrderForm(false);
      setOrderItems([]);
      form.reset();
      hapticFeedback("success");
      toast({
        title: "Zamowienie utworzone",
        description: "Zamowienie zostalo zapisane",
      });
    },
    onError: () => {
      hapticFeedback("error");
      toast({
        title: "Blad",
        description: "Nie udalo sie utworzyc zamowienia",
        variant: "destructive",
      });
    },
  });

  const updateOrderStatus = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      return apiRequest("PATCH", `/api/orders/${id}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      hapticFeedback("success");
      toast({
        title: "Status zaktualizowany",
      });
    },
    onError: () => {
      hapticFeedback("error");
      toast({
        title: "Blad",
        description: "Nie udalo sie zmienic statusu",
        variant: "destructive",
      });
    },
  });

  // Filter orders
  const filteredOrders = orders.filter((o) => {
    if (o.type !== "order") return false;
    if (activeTab !== "all" && o.status !== activeTab) return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        o.orderNumber.toLowerCase().includes(query) ||
        o.customer?.name.toLowerCase().includes(query) ||
        o.customer?.phone?.toLowerCase().includes(query)
      );
    }
    return true;
  });

  // Group orders by date
  const groupedOrders = filteredOrders.reduce((groups, order) => {
    const date = new Date(order.createdAt).toLocaleDateString("pl-PL");
    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date].push(order);
    return groups;
  }, {} as Record<string, OrderWithItems[]>);

  // Add product to order
  const addProductToOrder = () => {
    if (!selectedProduct) return;
    const qty = parseFloat(productQuantity);
    if (isNaN(qty) || qty <= 0) return;

    const existing = orderItems.find((item) => item.productId === selectedProduct);
    if (existing) {
      setOrderItems((prev) =>
        prev.map((item) =>
          item.productId === selectedProduct
            ? { ...item, quantity: item.quantity + qty }
            : item
        )
      );
    } else {
      setOrderItems((prev) => [...prev, { productId: selectedProduct, quantity: qty }]);
    }
    setSelectedProduct(null);
    setProductQuantity("1");
    hapticFeedback("light");
  };

  // Calculate order total
  const orderTotal = orderItems.reduce((sum, item) => {
    const product = products.find((p) => p.id === item.productId);
    return sum + Number(product?.price || 0) * item.quantity;
  }, 0);

  // Open order details
  const openOrderDetails = (order: OrderWithItems) => {
    setSelectedOrder(order);
    setShowOrderDetails(true);
  };

  if (isLoading) {
    return <LoadingPage message="Ladowanie zamowien..." />;
  }

  const pendingCount = orders.filter((o) => o.type === "order" && o.status === "pending").length;

  return (
    <div className="flex flex-col h-full">
      <PageHeader 
        title="Zamowienia" 
        showSettings
        rightContent={
          pendingCount > 0 && (
            <Badge variant="destructive">{pendingCount}</Badge>
          )
        }
      />

      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
        <div className="px-4 pt-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="pending" data-testid="tab-pending">
              Oczekujace
            </TabsTrigger>
            <TabsTrigger value="completed" data-testid="tab-completed">
              Zrealizowane
            </TabsTrigger>
            <TabsTrigger value="all" data-testid="tab-all">
              Wszystkie
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Search */}
        <div className="p-4 border-b border-border">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Szukaj zamowienia..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-12"
              data-testid="input-search-orders"
            />
          </div>
        </div>

        <TabsContent value={activeTab} className="flex-1 mt-0">
          <ScrollArea className="flex-1 h-[calc(100vh-280px)] p-4 pb-safe">
            {filteredOrders.length === 0 ? (
              <EmptyState
                icon={ClipboardList}
                title="Brak zamowien"
                description={activeTab === "pending" ? "Nie ma oczekujacych zamowien" : "Brak zamowien do wyswietlenia"}
                actionLabel="Nowe zamowienie"
                onAction={() => {
                  form.reset();
                  setOrderItems([]);
                  setShowOrderForm(true);
                }}
              />
            ) : (
              <div className="space-y-6">
                {Object.entries(groupedOrders).map(([date, dateOrders]) => (
                  <div key={date}>
                    <h3 className="text-sm font-medium text-muted-foreground mb-2 sticky top-0 bg-background py-2">
                      {date}
                    </h3>
                    <div className="space-y-2">
                      {dateOrders.map((order) => (
                        <Card 
                          key={order.id} 
                          className={cn(
                            "p-4 hover-elevate cursor-pointer",
                            order.status === "pending" && "border-l-4 border-l-warning"
                          )}
                          onClick={() => openOrderDetails(order)}
                          data-testid={`order-item-${order.id}`}
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="font-mono font-medium">#{order.orderNumber}</span>
                                <Badge 
                                  variant="outline" 
                                  className={cn(
                                    order.status === "completed" && "status-completed",
                                    order.status === "pending" && "status-pending",
                                    order.status === "cancelled" && "status-cancelled"
                                  )}
                                >
                                  {order.status === "completed" ? "Zrealizowane" :
                                   order.status === "pending" ? "Oczekujace" : "Anulowane"}
                                </Badge>
                              </div>
                              
                              {order.customer && (
                                <p className="text-sm text-muted-foreground flex items-center gap-1">
                                  <User className="h-3 w-3" />
                                  {order.customer.name}
                                  {order.customer.phone && (
                                    <span className="ml-2 flex items-center gap-1">
                                      <Phone className="h-3 w-3" />
                                      {order.customer.phone}
                                    </span>
                                  )}
                                </p>
                              )}
                              
                              {order.pickupDate && (
                                <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                                  <Calendar className="h-3 w-3" />
                                  Odbior: {new Date(order.pickupDate).toLocaleDateString("pl-PL")}
                                </p>
                              )}
                            </div>
                            
                            <div className="text-right">
                              <p className="font-semibold price-display text-lg">
                                {Number(order.total).toFixed(2)} zl
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {order.items?.length || 0} pozycji
                              </p>
                            </div>

                            {order.status === "pending" && (
                              <div className="flex gap-1">
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="text-green-600 hover:text-green-700 hover:bg-green-50"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updateOrderStatus.mutate({ id: order.id, status: "completed" });
                                  }}
                                  data-testid={`button-complete-${order.id}`}
                                >
                                  <Check className="h-5 w-5" />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updateOrderStatus.mutate({ id: order.id, status: "cancelled" });
                                  }}
                                  data-testid={`button-cancel-${order.id}`}
                                >
                                  <X className="h-5 w-5" />
                                </Button>
                              </div>
                            )}
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </TabsContent>
      </Tabs>

      {/* Add order button */}
      <div className="fixed bottom-20 right-4">
        <Button
          size="lg"
          className="h-14 w-14 rounded-full shadow-lg"
          onClick={() => {
            form.reset();
            setOrderItems([]);
            setShowOrderForm(true);
          }}
          data-testid="button-add-order"
        >
          <Plus className="h-6 w-6" />
        </Button>
      </div>

      {/* New order form sheet */}
      <Sheet open={showOrderForm} onOpenChange={setShowOrderForm}>
        <SheetContent side="bottom" className="h-[90vh]">
          <SheetHeader>
            <SheetTitle>Nowe zamowienie</SheetTitle>
          </SheetHeader>
          
          <ScrollArea className="h-[calc(90vh-120px)] mt-4">
            <Form {...form}>
              <form 
                onSubmit={form.handleSubmit((data) => {
                  data.items = orderItems;
                  createOrderMutation.mutate(data);
                })}
                className="space-y-4 px-1"
              >
                <FormField
                  control={form.control}
                  name="customerId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Klient</FormLabel>
                      <Select 
                        value={field.value?.toString() || ""} 
                        onValueChange={(v) => field.onChange(v ? Number(v) : null)}
                      >
                        <FormControl>
                          <SelectTrigger className="h-12" data-testid="select-order-customer">
                            <SelectValue placeholder="Wybierz klienta" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {customers.map((customer) => (
                            <SelectItem key={customer.id} value={customer.id.toString()}>
                              {customer.name} {customer.phone && `(${customer.phone})`}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Add products */}
                <div className="space-y-3">
                  <Label>Produkty</Label>
                  <div className="flex gap-2">
                    <Select 
                      value={selectedProduct?.toString() || ""} 
                      onValueChange={(v) => setSelectedProduct(Number(v))}
                    >
                      <SelectTrigger className="flex-1 h-12" data-testid="select-order-product">
                        <SelectValue placeholder="Wybierz produkt" />
                      </SelectTrigger>
                      <SelectContent>
                        {products.filter((p) => p.isActive).map((product) => (
                          <SelectItem key={product.id} value={product.id.toString()}>
                            {product.name} - {Number(product.price).toFixed(2)} zl
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      type="number"
                      value={productQuantity}
                      onChange={(e) => setProductQuantity(e.target.value)}
                      className="w-20 h-12"
                      step="0.001"
                      min="0.001"
                      data-testid="input-order-quantity"
                    />
                    <Button 
                      type="button" 
                      onClick={addProductToOrder}
                      className="h-12"
                      disabled={!selectedProduct}
                      data-testid="button-add-order-item"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>

                  {/* Order items list */}
                  {orderItems.length > 0 && (
                    <div className="space-y-2 mt-4">
                      {orderItems.map((item, index) => {
                        const product = products.find((p) => p.id === item.productId);
                        return (
                          <Card key={index} className="p-3">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-medium text-sm">{product?.name}</p>
                                <p className="text-xs text-muted-foreground">
                                  {item.quantity} x {Number(product?.price || 0).toFixed(2)} zl
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-semibold price-display">
                                  {(Number(product?.price || 0) * item.quantity).toFixed(2)} zl
                                </span>
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => {
                                    setOrderItems((prev) => prev.filter((_, i) => i !== index));
                                  }}
                                >
                                  <X className="h-4 w-4 text-destructive" />
                                </Button>
                              </div>
                            </div>
                          </Card>
                        );
                      })}
                      
                      <div className="flex justify-between items-center pt-2 border-t border-border">
                        <span className="font-medium">Suma</span>
                        <span className="text-xl font-bold price-display">
                          {orderTotal.toFixed(2)} zl
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <FormField
                  control={form.control}
                  name="paymentMethodId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Metoda platnosci</FormLabel>
                      <Select 
                        value={field.value?.toString() || ""} 
                        onValueChange={(v) => field.onChange(v ? Number(v) : null)}
                      >
                        <FormControl>
                          <SelectTrigger className="h-12" data-testid="select-order-payment">
                            <SelectValue placeholder="Przy odbiorze" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="">Przy odbiorze</SelectItem>
                          {paymentMethods.filter((pm) => pm.isActive).map((method) => (
                            <SelectItem key={method.id} value={method.id.toString()}>
                              {method.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="pickupDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Data odbioru</FormLabel>
                      <FormControl>
                        <Input 
                          {...field} 
                          type="datetime-local" 
                          className="h-12"
                          data-testid="input-order-pickup-date"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notatki</FormLabel>
                      <FormControl>
                        <Textarea {...field} className="min-h-[80px]" data-testid="input-order-notes" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="pt-4">
                  <Button 
                    type="submit" 
                    className="w-full h-12"
                    disabled={orderItems.length === 0 || createOrderMutation.isPending}
                    data-testid="button-create-order"
                  >
                    {createOrderMutation.isPending ? (
                      <LoadingSpinner size="sm" className="mr-2" />
                    ) : null}
                    Utworz zamowienie
                  </Button>
                </div>
              </form>
            </Form>
          </ScrollArea>
        </SheetContent>
      </Sheet>

      {/* Order details sheet */}
      <Sheet open={showOrderDetails} onOpenChange={setShowOrderDetails}>
        <SheetContent side="bottom" className="h-[90vh]">
          <SheetHeader>
            <SheetTitle className="flex items-center justify-between">
              <span>Zamowienie #{selectedOrder?.orderNumber}</span>
              <Badge 
                variant="outline" 
                className={cn(
                  selectedOrder?.status === "completed" && "status-completed",
                  selectedOrder?.status === "pending" && "status-pending",
                  selectedOrder?.status === "cancelled" && "status-cancelled"
                )}
              >
                {selectedOrder?.status === "completed" ? "Zrealizowane" :
                 selectedOrder?.status === "pending" ? "Oczekujace" : "Anulowane"}
              </Badge>
            </SheetTitle>
          </SheetHeader>
          
          {selectedOrder && (
            <ScrollArea className="h-[calc(90vh-80px)] mt-4">
              <div className="space-y-6 px-1">
                {/* Customer info */}
                {selectedOrder.customer && (
                  <Card className="p-4">
                    <h4 className="font-medium mb-2 flex items-center gap-2">
                      <User className="h-4 w-4" />
                      Klient
                    </h4>
                    <p className="font-medium">{selectedOrder.customer.name}</p>
                    {selectedOrder.customer.phone && (
                      <a 
                        href={`tel:${selectedOrder.customer.phone}`}
                        className="text-sm text-primary flex items-center gap-1 mt-1"
                      >
                        <Phone className="h-3 w-3" />
                        {selectedOrder.customer.phone}
                      </a>
                    )}
                  </Card>
                )}

                {/* Pickup date */}
                {selectedOrder.pickupDate && (
                  <Card className="p-4">
                    <h4 className="font-medium mb-2 flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      Data odbioru
                    </h4>
                    <p className="text-lg">
                      {new Date(selectedOrder.pickupDate).toLocaleString("pl-PL")}
                    </p>
                  </Card>
                )}

                {/* Order items */}
                <div className="space-y-2">
                  <h4 className="font-medium flex items-center gap-2">
                    <Package className="h-4 w-4" />
                    Produkty
                  </h4>
                  {selectedOrder.items?.map((item, index) => (
                    <Card key={index} className="p-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{item.productName}</p>
                          <p className="text-sm text-muted-foreground">
                            {Number(item.quantity)} x {Number(item.unitPrice).toFixed(2)} zl
                          </p>
                        </div>
                        <span className="font-semibold price-display">
                          {Number(item.total).toFixed(2)} zl
                        </span>
                      </div>
                    </Card>
                  ))}
                </div>

                {/* Total */}
                <Card className="p-4">
                  <div className="flex justify-between items-center text-xl font-bold">
                    <span>Suma</span>
                    <span className="price-display">{Number(selectedOrder.total).toFixed(2)} zl</span>
                  </div>
                  {selectedOrder.paymentMethod && (
                    <p className="text-sm text-muted-foreground mt-2">
                      Platnosc: {selectedOrder.paymentMethod.name}
                    </p>
                  )}
                </Card>

                {/* Notes */}
                {selectedOrder.notes && (
                  <Card className="p-4">
                    <h4 className="font-medium mb-2">Notatki</h4>
                    <p className="text-sm text-muted-foreground">{selectedOrder.notes}</p>
                  </Card>
                )}

                {/* Actions */}
                {selectedOrder.status === "pending" && (
                  <div className="flex gap-2 pt-4">
                    <Button
                      className="flex-1 h-12"
                      onClick={() => {
                        updateOrderStatus.mutate({ id: selectedOrder.id, status: "completed" });
                        setShowOrderDetails(false);
                      }}
                      data-testid="button-complete-order"
                    >
                      <Check className="h-4 w-4 mr-2" />
                      Zrealizuj
                    </Button>
                    <Button
                      variant="destructive"
                      className="flex-1 h-12"
                      onClick={() => {
                        updateOrderStatus.mutate({ id: selectedOrder.id, status: "cancelled" });
                        setShowOrderDetails(false);
                      }}
                      data-testid="button-cancel-order"
                    >
                      <X className="h-4 w-4 mr-2" />
                      Anuluj
                    </Button>
                  </div>
                )}
              </div>
            </ScrollArea>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
