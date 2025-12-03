import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { 
  Search, 
  Plus, 
  Minus, 
  Trash2, 
  User, 
  Tag, 
  Gift, 
  CreditCard,
  Banknote,
  Smartphone,
  Star,
  X,
  ShoppingCart,
  Package,
  AlertCircle,
  Check
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { LoadingSpinner, LoadingPage } from "@/components/loading-spinner";
import { useToast } from "@/hooks/use-toast";
import { useTelegram } from "@/hooks/use-telegram";
import { cn } from "@/lib/utils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { 
  Product, 
  Category, 
  Customer, 
  PaymentMethod, 
  Promotion,
  CartItem,
  RegisterSession
} from "@shared/schema";

const LOYALTY_POINTS_PER_PLN = 5; // 20 PLN = 100 points, so 5 points per PLN
const LOYALTY_PLN_PER_100_POINTS = 2.5; // 100 points = 2.50 PLN

export default function PosPage() {
  const { toast } = useToast();
  const { hapticFeedback } = useTelegram();
  
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [discountPercent, setDiscountPercent] = useState(0);
  const [loyaltyPointsToUse, setLoyaltyPointsToUse] = useState(0);
  const [promoCode, setPromoCode] = useState("");
  const [appliedPromotion, setAppliedPromotion] = useState<Promotion | null>(null);
  const [showCheckout, setShowCheckout] = useState(false);
  const [showCustomerSelect, setShowCustomerSelect] = useState(false);
  const [showPromoDialog, setShowPromoDialog] = useState(false);
  const [showCartSheet, setShowCartSheet] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<number | null>(null);
  const [customerSearch, setCustomerSearch] = useState("");

  // Queries
  const { data: products = [], isLoading: loadingProducts } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const { data: customers = [] } = useQuery<Customer[]>({
    queryKey: ["/api/customers"],
  });

  const { data: paymentMethods = [] } = useQuery<PaymentMethod[]>({
    queryKey: ["/api/payment-methods"],
  });

  const { data: registerSession } = useQuery<RegisterSession | null>({
    queryKey: ["/api/register/current"],
  });

  // Mutations
  const createOrderMutation = useMutation({
    mutationFn: async (orderData: any) => {
      return apiRequest("POST", "/api/orders", orderData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/register/current"] });
      setCart([]);
      setSelectedCustomer(null);
      setDiscountPercent(0);
      setLoyaltyPointsToUse(0);
      setAppliedPromotion(null);
      setShowCheckout(false);
      hapticFeedback("success");
      toast({
        title: "Zamowienie zrealizowane",
        description: "Transakcja zostala zapisana pomyslnie",
      });
    },
    onError: () => {
      hapticFeedback("error");
      toast({
        title: "Blad",
        description: "Nie udalo sie zrealizowac zamowienia",
        variant: "destructive",
      });
    },
  });

  // Filtered products
  const filteredProducts = useMemo(() => {
    let filtered = products.filter((p) => p.isActive);
    
    if (selectedCategory) {
      filtered = filtered.filter((p) => p.categoryId === selectedCategory);
    }
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.name.toLowerCase().includes(query) ||
          p.sku?.toLowerCase().includes(query)
      );
    }
    
    return filtered;
  }, [products, selectedCategory, searchQuery]);

  // Filtered customers for search
  const filteredCustomers = useMemo(() => {
    if (!customerSearch) return customers;
    const query = customerSearch.toLowerCase();
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(query) ||
        c.phone?.toLowerCase().includes(query) ||
        c.email?.toLowerCase().includes(query)
    );
  }, [customers, customerSearch]);

  // Cart calculations
  const cartCalculations = useMemo(() => {
    const subtotal = cart.reduce(
      (sum, item) => sum + Number(item.product.price) * item.quantity,
      0
    );
    
    let discount = 0;
    
    // Promotion discount
    if (appliedPromotion) {
      if (appliedPromotion.type === "percentage") {
        discount = subtotal * (Number(appliedPromotion.value) / 100);
      } else if (appliedPromotion.type === "fixed") {
        discount = Number(appliedPromotion.value);
      }
    }
    
    // Manual discount
    if (discountPercent > 0) {
      discount += (subtotal - discount) * (discountPercent / 100);
    }
    
    // Loyalty points discount
    const maxLoyaltyDiscount = selectedCustomer
      ? (selectedCustomer.loyaltyPoints || 0) / 100 * LOYALTY_PLN_PER_100_POINTS
      : 0;
    const loyaltyDiscount = Math.min(
      loyaltyPointsToUse / 100 * LOYALTY_PLN_PER_100_POINTS,
      maxLoyaltyDiscount,
      subtotal - discount
    );
    
    const total = Math.max(0, subtotal - discount - loyaltyDiscount);
    const earnedPoints = Math.floor(total * LOYALTY_POINTS_PER_PLN);
    
    // Calculate profit
    const costTotal = cart.reduce(
      (sum, item) => sum + Number(item.product.costPrice || 0) * item.quantity,
      0
    );
    const profit = total - costTotal;
    
    return {
      subtotal,
      discount,
      loyaltyDiscount,
      total,
      earnedPoints,
      profit,
      itemCount: cart.reduce((sum, item) => sum + item.quantity, 0),
    };
  }, [cart, appliedPromotion, discountPercent, loyaltyPointsToUse, selectedCustomer]);

  // Cart functions
  const addToCart = (product: Product) => {
    hapticFeedback("light");
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQuantity = (productId: number, delta: number) => {
    hapticFeedback("selection");
    setCart((prev) => {
      return prev
        .map((item) => {
          if (item.product.id === productId) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[];
    });
  };

  const removeFromCart = (productId: number) => {
    hapticFeedback("medium");
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const clearCart = () => {
    hapticFeedback("medium");
    setCart([]);
    setSelectedCustomer(null);
    setDiscountPercent(0);
    setLoyaltyPointsToUse(0);
    setAppliedPromotion(null);
  };

  // Apply promo code
  const applyPromoCode = async () => {
    try {
      const response = await fetch(`/api/promotions/code/${promoCode}`);
      if (response.ok) {
        const promo = await response.json();
        if (promo.minPurchase && cartCalculations.subtotal < Number(promo.minPurchase)) {
          toast({
            title: "Blad",
            description: `Minimalna wartosc zamowienia to ${Number(promo.minPurchase).toFixed(2)} zl`,
            variant: "destructive",
          });
          return;
        }
        setAppliedPromotion(promo);
        setShowPromoDialog(false);
        setPromoCode("");
        hapticFeedback("success");
        toast({
          title: "Kod aktywowany",
          description: `Promocja "${promo.name}" zostala zastosowana`,
        });
      } else {
        hapticFeedback("error");
        toast({
          title: "Blad",
          description: "Nieprawidlowy kod promocyjny",
          variant: "destructive",
        });
      }
    } catch {
      hapticFeedback("error");
      toast({
        title: "Blad",
        description: "Nie udalo sie zweryfikowac kodu",
        variant: "destructive",
      });
    }
  };

  // Complete order
  const completeOrder = () => {
    if (!selectedPaymentMethod) {
      toast({
        title: "Wybierz metode platnosci",
        variant: "destructive",
      });
      return;
    }

    const orderData = {
      customerId: selectedCustomer?.id,
      items: cart.map((item) => ({
        productId: item.product.id,
        productName: item.product.name,
        quantity: item.quantity,
        unitPrice: item.product.price,
        costPrice: item.product.costPrice || "0",
        total: (Number(item.product.price) * item.quantity).toFixed(2),
      })),
      subtotal: cartCalculations.subtotal.toFixed(2),
      discount: cartCalculations.discount.toFixed(2),
      loyaltyPointsUsed: loyaltyPointsToUse,
      loyaltyDiscount: cartCalculations.loyaltyDiscount.toFixed(2),
      total: cartCalculations.total.toFixed(2),
      profit: cartCalculations.profit.toFixed(2),
      paymentMethodId: selectedPaymentMethod,
      promotionId: appliedPromotion?.id,
      earnedPoints: cartCalculations.earnedPoints,
    };

    createOrderMutation.mutate(orderData);
  };

  if (loadingProducts) {
    return <LoadingPage message="Ladowanie produktow..." />;
  }

  const isRegisterClosed = !registerSession || registerSession.status === "closed";

  return (
    <div className="flex flex-col h-full">
      <PageHeader 
        title="Kasa" 
        showSettings
        rightContent={
          <Badge 
            variant={isRegisterClosed ? "destructive" : "default"}
            className="font-medium"
            data-testid="badge-register-status"
          >
            {isRegisterClosed ? "Zamknieta" : "Otwarta"}
          </Badge>
        }
      />

      {isRegisterClosed ? (
        <div className="flex-1 flex items-center justify-center p-4">
          <Card className="p-6 text-center max-w-sm">
            <AlertCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-lg font-semibold mb-2">Kasa zamknieta</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Aby rozpoczac sprzedaz, otworz kase w ustawieniach.
            </p>
            <Button onClick={() => window.location.href = "/settings"} data-testid="button-open-register">
              Otworz kase
            </Button>
          </Card>
        </div>
      ) : (
        <>
          {/* Search and categories */}
          <div className="sticky top-14 z-30 bg-background p-4 border-b border-border">
            <div className="relative mb-3">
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
            
            <ScrollArea className="w-full whitespace-nowrap">
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant={selectedCategory === null ? "default" : "outline"}
                  onClick={() => setSelectedCategory(null)}
                  data-testid="button-category-all"
                >
                  Wszystkie
                </Button>
                {categories.map((cat) => (
                  <Button
                    key={cat.id}
                    size="sm"
                    variant={selectedCategory === cat.id ? "default" : "outline"}
                    onClick={() => setSelectedCategory(cat.id)}
                    data-testid={`button-category-${cat.id}`}
                  >
                    {cat.name}
                  </Button>
                ))}
              </div>
            </ScrollArea>
          </div>

          {/* Products grid */}
          <ScrollArea className="flex-1 p-4">
            {filteredProducts.length === 0 ? (
              <EmptyState
                icon={Package}
                title="Brak produktow"
                description={searchQuery ? "Zmien kryteria wyszukiwania" : "Dodaj produkty w zakladce Produkty"}
              />
            ) : (
              <div className="pos-grid pb-32">
                {filteredProducts.map((product) => {
                  const inCart = cart.find((item) => item.product.id === product.id);
                  const isLowStock = Number(product.stock) <= Number(product.minStock);
                  
                  return (
                    <div
                      key={product.id}
                      className={cn(
                        "product-card",
                        inCart && "selected"
                      )}
                      onClick={() => addToCart(product)}
                      data-testid={`product-card-${product.id}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-medium text-sm line-clamp-2 flex-1">
                          {product.name}
                        </h3>
                        {inCart && (
                          <Badge variant="default" className="shrink-0">
                            {inCart.quantity}
                          </Badge>
                        )}
                      </div>
                      
                      <div className="flex items-end justify-between gap-2 mt-auto">
                        <span className="price-display text-lg font-semibold text-primary">
                          {Number(product.price).toFixed(2)} zl
                        </span>
                        <span className={cn(
                          "text-xs",
                          isLowStock ? "text-destructive" : "text-muted-foreground"
                        )}>
                          {Number(product.stock).toFixed(1)} {product.unit}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </ScrollArea>

          {/* Cart summary bar */}
          {cart.length > 0 && (
            <Sheet open={showCartSheet} onOpenChange={setShowCartSheet}>
              <SheetTrigger asChild>
                <div 
                  className="fixed bottom-16 left-0 right-0 bg-primary text-primary-foreground p-4 cursor-pointer hover-elevate"
                  data-testid="cart-summary-bar"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <ShoppingCart className="h-6 w-6" />
                        <span className="absolute -top-2 -right-2 bg-background text-foreground text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                          {cartCalculations.itemCount}
                        </span>
                      </div>
                      <span className="font-medium">Zobacz koszyk</span>
                    </div>
                    <span className="price-display text-xl font-bold">
                      {cartCalculations.total.toFixed(2)} zl
                    </span>
                  </div>
                </div>
              </SheetTrigger>

              <SheetContent side="bottom" className="h-[85vh] p-0">
                <SheetHeader className="p-4 border-b border-border">
                  <SheetTitle className="flex items-center justify-between">
                    <span>Koszyk ({cartCalculations.itemCount})</span>
                    <Button 
                      size="sm" 
                      variant="ghost"
                      onClick={clearCart}
                      data-testid="button-clear-cart"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Wyczysc
                    </Button>
                  </SheetTitle>
                </SheetHeader>

                <ScrollArea className="flex-1 h-[calc(85vh-180px)]">
                  <div className="p-4 space-y-4">
                    {/* Customer selection */}
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        className="flex-1 justify-start h-12"
                        onClick={() => setShowCustomerSelect(true)}
                        data-testid="button-select-customer"
                      >
                        <User className="h-4 w-4 mr-2" />
                        {selectedCustomer ? selectedCustomer.name : "Wybierz klienta"}
                      </Button>
                      {selectedCustomer && (
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => {
                            setSelectedCustomer(null);
                            setLoyaltyPointsToUse(0);
                          }}
                          data-testid="button-clear-customer"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>

                    {/* Loyalty points display */}
                    {selectedCustomer && (selectedCustomer.loyaltyPoints || 0) > 0 && (
                      <Card className="p-3 bg-primary/5 border-primary/20">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Star className="h-4 w-4 text-primary" />
                            <span className="text-sm font-medium">
                              {selectedCustomer.loyaltyPoints} pkt
                            </span>
                            <span className="text-xs text-muted-foreground">
                              ({((selectedCustomer.loyaltyPoints || 0) / 100 * LOYALTY_PLN_PER_100_POINTS).toFixed(2)} zl)
                            </span>
                          </div>
                          <Select
                            value={loyaltyPointsToUse.toString()}
                            onValueChange={(v) => setLoyaltyPointsToUse(Number(v))}
                          >
                            <SelectTrigger className="w-32 h-9" data-testid="select-loyalty-points">
                              <SelectValue placeholder="Wykorzystaj" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="0">Nie uzywaj</SelectItem>
                              {[100, 200, 500, 1000].filter(p => p <= (selectedCustomer.loyaltyPoints || 0)).map(pts => (
                                <SelectItem key={pts} value={pts.toString()}>
                                  {pts} pkt ({(pts / 100 * LOYALTY_PLN_PER_100_POINTS).toFixed(2)} zl)
                                </SelectItem>
                              ))}
                              <SelectItem value={(selectedCustomer.loyaltyPoints || 0).toString()}>
                                Wszystkie ({((selectedCustomer.loyaltyPoints || 0) / 100 * LOYALTY_PLN_PER_100_POINTS).toFixed(2)} zl)
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </Card>
                    )}

                    {/* Cart items */}
                    <div className="space-y-1">
                      {cart.map((item) => (
                        <div key={item.product.id} className="cart-item">
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">{item.product.name}</p>
                            <p className="text-xs text-muted-foreground price-display">
                              {Number(item.product.price).toFixed(2)} zl x {item.quantity}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="price-display font-semibold">
                              {(Number(item.product.price) * item.quantity).toFixed(2)} zl
                            </span>
                            <div className="qty-control">
                              <button
                                className="qty-btn"
                                onClick={() => updateQuantity(item.product.id, -1)}
                                data-testid={`button-qty-minus-${item.product.id}`}
                              >
                                <Minus className="h-4 w-4" />
                              </button>
                              <span className="w-8 text-center font-medium">
                                {item.quantity}
                              </span>
                              <button
                                className="qty-btn"
                                onClick={() => updateQuantity(item.product.id, 1)}
                                data-testid={`button-qty-plus-${item.product.id}`}
                              >
                                <Plus className="h-4 w-4" />
                              </button>
                            </div>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => removeFromCart(item.product.id)}
                              data-testid={`button-remove-${item.product.id}`}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Promotions */}
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={() => setShowPromoDialog(true)}
                        data-testid="button-add-promo"
                      >
                        <Tag className="h-4 w-4 mr-2" />
                        {appliedPromotion ? appliedPromotion.name : "Kod rabatowy"}
                      </Button>
                      <Select
                        value={discountPercent.toString()}
                        onValueChange={(v) => setDiscountPercent(Number(v))}
                      >
                        <SelectTrigger className="w-32" data-testid="select-discount">
                          <SelectValue placeholder="Rabat %" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="0">Brak rabatu</SelectItem>
                          <SelectItem value="5">5%</SelectItem>
                          <SelectItem value="10">10%</SelectItem>
                          <SelectItem value="15">15%</SelectItem>
                          <SelectItem value="20">20%</SelectItem>
                          <SelectItem value="25">25%</SelectItem>
                          <SelectItem value="50">50%</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Summary */}
                    <div className="space-y-2 pt-4 border-t border-border">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Suma czesciowa</span>
                        <span className="price-display">{cartCalculations.subtotal.toFixed(2)} zl</span>
                      </div>
                      {cartCalculations.discount > 0 && (
                        <div className="flex justify-between text-sm text-green-600 dark:text-green-400">
                          <span>Rabat</span>
                          <span className="price-display">-{cartCalculations.discount.toFixed(2)} zl</span>
                        </div>
                      )}
                      {cartCalculations.loyaltyDiscount > 0 && (
                        <div className="flex justify-between text-sm text-primary">
                          <span>Punkty lojalnosciowe</span>
                          <span className="price-display">-{cartCalculations.loyaltyDiscount.toFixed(2)} zl</span>
                        </div>
                      )}
                      <div className="flex justify-between text-lg font-bold pt-2 border-t border-border">
                        <span>Do zaplaty</span>
                        <span className="price-display">{cartCalculations.total.toFixed(2)} zl</span>
                      </div>
                      {selectedCustomer && cartCalculations.earnedPoints > 0 && (
                        <div className="flex justify-between text-sm text-primary">
                          <span>Zdobyte punkty</span>
                          <span>+{cartCalculations.earnedPoints} pkt</span>
                        </div>
                      )}
                    </div>
                  </div>
                </ScrollArea>

                {/* Checkout button */}
                <div className="p-4 border-t border-border bg-card">
                  <Button 
                    className="w-full h-14 text-lg font-semibold"
                    onClick={() => {
                      setShowCartSheet(false);
                      setShowCheckout(true);
                    }}
                    data-testid="button-checkout"
                  >
                    Przejdz do platnosci
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
          )}

          {/* Customer selection dialog */}
          <Dialog open={showCustomerSelect} onOpenChange={setShowCustomerSelect}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Wybierz klienta</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <Input
                  placeholder="Szukaj klienta..."
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  data-testid="input-search-customer"
                />
                <ScrollArea className="h-64">
                  <div className="space-y-2">
                    {filteredCustomers.map((customer) => (
                      <div
                        key={customer.id}
                        className="flex items-center justify-between p-3 rounded-md bg-muted/50 hover-elevate cursor-pointer"
                        onClick={() => {
                          setSelectedCustomer(customer);
                          setShowCustomerSelect(false);
                          setCustomerSearch("");
                          hapticFeedback("selection");
                        }}
                        data-testid={`customer-option-${customer.id}`}
                      >
                        <div>
                          <p className="font-medium">{customer.name}</p>
                          <p className="text-xs text-muted-foreground">{customer.phone}</p>
                        </div>
                        <Badge variant="outline">
                          <Star className="h-3 w-3 mr-1" />
                          {customer.loyaltyPoints || 0} pkt
                        </Badge>
                      </div>
                    ))}
                    {filteredCustomers.length === 0 && (
                      <p className="text-center text-muted-foreground py-4">
                        Brak klientow
                      </p>
                    )}
                  </div>
                </ScrollArea>
              </div>
            </DialogContent>
          </Dialog>

          {/* Promo code dialog */}
          <Dialog open={showPromoDialog} onOpenChange={setShowPromoDialog}>
            <DialogContent className="max-w-sm">
              <DialogHeader>
                <DialogTitle>Kod promocyjny</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <Input
                  placeholder="Wpisz kod..."
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  data-testid="input-promo-code"
                />
                <Button 
                  className="w-full" 
                  onClick={applyPromoCode}
                  disabled={!promoCode}
                  data-testid="button-apply-promo"
                >
                  Zastosuj
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          {/* Checkout dialog */}
          <Dialog open={showCheckout} onOpenChange={setShowCheckout}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Wybierz metode platnosci</DialogTitle>
              </DialogHeader>
              <div className="grid grid-cols-2 gap-3">
                {paymentMethods.filter(pm => pm.isActive).map((method) => {
                  const IconComponent = method.icon === "Banknote" ? Banknote : 
                                       method.icon === "CreditCard" ? CreditCard :
                                       method.icon === "Smartphone" ? Smartphone :
                                       method.icon === "Star" ? Star : CreditCard;
                  return (
                    <Card
                      key={method.id}
                      className={cn(
                        "p-4 cursor-pointer hover-elevate active-elevate-2 transition-smooth",
                        selectedPaymentMethod === method.id && "ring-2 ring-primary"
                      )}
                      onClick={() => setSelectedPaymentMethod(method.id)}
                      data-testid={`payment-method-${method.id}`}
                    >
                      <div className="flex flex-col items-center gap-2 text-center">
                        <IconComponent className="h-8 w-8" />
                        <span className="font-medium text-sm">{method.name}</span>
                      </div>
                    </Card>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-border mt-4">
                <div className="flex justify-between text-xl font-bold mb-4">
                  <span>Do zaplaty</span>
                  <span className="price-display">{cartCalculations.total.toFixed(2)} zl</span>
                </div>
                <Button
                  className="w-full h-14 text-lg font-semibold"
                  onClick={completeOrder}
                  disabled={!selectedPaymentMethod || createOrderMutation.isPending}
                  data-testid="button-complete-order"
                >
                  {createOrderMutation.isPending ? (
                    <LoadingSpinner size="sm" className="mr-2" />
                  ) : (
                    <Check className="h-5 w-5 mr-2" />
                  )}
                  Finalizuj transakcje
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
}
