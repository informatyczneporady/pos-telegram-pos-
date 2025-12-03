import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { 
  Settings,
  DollarSign,
  CreditCard,
  Banknote,
  Smartphone,
  Star,
  Plus,
  Edit,
  Trash2,
  MoreVertical,
  Package,
  Truck,
  Tag,
  Lock,
  Unlock,
  AlertTriangle,
  ChevronRight,
  Percent
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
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
import { useLocation } from "wouter";
import type { PaymentMethod, Promotion, Supplier, RegisterSession, InventoryMovement, Product } from "@shared/schema";

// Form schemas
const paymentMethodSchema = z.object({
  name: z.string().min(1, "Nazwa jest wymagana"),
  icon: z.string().default("CreditCard"),
  isActive: z.boolean().default(true),
});

const promotionSchema = z.object({
  name: z.string().min(1, "Nazwa jest wymagana"),
  type: z.enum(["percentage", "fixed"]),
  value: z.string().min(1, "Wartosc jest wymagana"),
  minPurchase: z.string().optional(),
  code: z.string().optional(),
  isActive: z.boolean().default(true),
});

const supplierSchema = z.object({
  name: z.string().min(1, "Nazwa jest wymagana"),
  contactPerson: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email("Nieprawidlowy email").optional().or(z.literal("")),
  address: z.string().optional(),
  notes: z.string().optional(),
});

const inventorySchema = z.object({
  productId: z.number({ required_error: "Wybierz produkt" }),
  type: z.enum(["delivery", "loss", "adjustment"]),
  quantity: z.string().min(1, "Ilosc jest wymagana"),
  unitCost: z.string().optional(),
  supplierId: z.number().optional().nullable(),
  reason: z.string().optional(),
  notes: z.string().optional(),
});

type PaymentMethodFormValues = z.infer<typeof paymentMethodSchema>;
type PromotionFormValues = z.infer<typeof promotionSchema>;
type SupplierFormValues = z.infer<typeof supplierSchema>;
type InventoryFormValues = z.infer<typeof inventorySchema>;

export default function SettingsPage() {
  const { toast } = useToast();
  const { hapticFeedback } = useTelegram();
  const [, setLocation] = useLocation();

  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [showPromotionForm, setShowPromotionForm] = useState(false);
  const [showSupplierForm, setShowSupplierForm] = useState(false);
  const [showInventoryForm, setShowInventoryForm] = useState(false);
  const [showRegisterDialog, setShowRegisterDialog] = useState(false);
  const [showCloseRegisterDialog, setShowCloseRegisterDialog] = useState(false);
  const [openingCash, setOpeningCash] = useState("");
  const [closingCash, setClosingCash] = useState("");
  const [closingNotes, setClosingNotes] = useState("");
  
  const [editingPayment, setEditingPayment] = useState<PaymentMethod | null>(null);
  const [editingPromotion, setEditingPromotion] = useState<Promotion | null>(null);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);

  // Queries
  const { data: paymentMethods = [], isLoading: loadingPayments } = useQuery<PaymentMethod[]>({
    queryKey: ["/api/payment-methods"],
  });

  const { data: promotions = [], isLoading: loadingPromotions } = useQuery<Promotion[]>({
    queryKey: ["/api/promotions"],
  });

  const { data: suppliers = [], isLoading: loadingSuppliers } = useQuery<Supplier[]>({
    queryKey: ["/api/suppliers"],
  });

  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const { data: registerSession } = useQuery<RegisterSession | null>({
    queryKey: ["/api/register/current"],
  });

  const { data: inventoryMovements = [] } = useQuery<InventoryMovement[]>({
    queryKey: ["/api/inventory"],
  });

  // Forms
  const paymentForm = useForm<PaymentMethodFormValues>({
    resolver: zodResolver(paymentMethodSchema),
    defaultValues: { name: "", icon: "CreditCard", isActive: true },
  });

  const promotionForm = useForm<PromotionFormValues>({
    resolver: zodResolver(promotionSchema),
    defaultValues: { name: "", type: "percentage", value: "", minPurchase: "", code: "", isActive: true },
  });

  const supplierForm = useForm<SupplierFormValues>({
    resolver: zodResolver(supplierSchema),
    defaultValues: { name: "", contactPerson: "", phone: "", email: "", address: "", notes: "" },
  });

  const inventoryForm = useForm<InventoryFormValues>({
    resolver: zodResolver(inventorySchema),
    defaultValues: { productId: undefined, type: "delivery", quantity: "", unitCost: "", supplierId: null, reason: "", notes: "" },
  });

  // Mutations
  const paymentMutation = useMutation({
    mutationFn: async (data: PaymentMethodFormValues) => {
      if (editingPayment) {
        return apiRequest("PATCH", `/api/payment-methods/${editingPayment.id}`, data);
      }
      return apiRequest("POST", "/api/payment-methods", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payment-methods"] });
      setShowPaymentForm(false);
      setEditingPayment(null);
      paymentForm.reset();
      hapticFeedback("success");
      toast({ title: "Metoda platnosci zapisana" });
    },
    onError: () => {
      hapticFeedback("error");
      toast({ title: "Blad", description: "Nie udalo sie zapisac", variant: "destructive" });
    },
  });

  const promotionMutation = useMutation({
    mutationFn: async (data: PromotionFormValues) => {
      if (editingPromotion) {
        return apiRequest("PATCH", `/api/promotions/${editingPromotion.id}`, data);
      }
      return apiRequest("POST", "/api/promotions", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/promotions"] });
      setShowPromotionForm(false);
      setEditingPromotion(null);
      promotionForm.reset();
      hapticFeedback("success");
      toast({ title: "Promocja zapisana" });
    },
    onError: () => {
      hapticFeedback("error");
      toast({ title: "Blad", description: "Nie udalo sie zapisac", variant: "destructive" });
    },
  });

  const supplierMutation = useMutation({
    mutationFn: async (data: SupplierFormValues) => {
      if (editingSupplier) {
        return apiRequest("PATCH", `/api/suppliers/${editingSupplier.id}`, data);
      }
      return apiRequest("POST", "/api/suppliers", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/suppliers"] });
      setShowSupplierForm(false);
      setEditingSupplier(null);
      supplierForm.reset();
      hapticFeedback("success");
      toast({ title: "Dostawca zapisany" });
    },
    onError: () => {
      hapticFeedback("error");
      toast({ title: "Blad", description: "Nie udalo sie zapisac", variant: "destructive" });
    },
  });

  const inventoryMutation = useMutation({
    mutationFn: async (data: InventoryFormValues) => {
      const payload = {
        ...data,
        quantity: data.type === "loss" ? `-${data.quantity}` : data.quantity,
        totalCost: data.unitCost ? (Number(data.quantity) * Number(data.unitCost)).toFixed(2) : null,
      };
      return apiRequest("POST", "/api/inventory", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      setShowInventoryForm(false);
      inventoryForm.reset();
      hapticFeedback("success");
      toast({ title: "Ruch magazynowy zapisany" });
    },
    onError: () => {
      hapticFeedback("error");
      toast({ title: "Blad", description: "Nie udalo sie zapisac", variant: "destructive" });
    },
  });

  const openRegisterMutation = useMutation({
    mutationFn: async (cash: string) => {
      return apiRequest("POST", "/api/register/open", { openingCash: cash });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/register/current"] });
      setShowRegisterDialog(false);
      setOpeningCash("");
      hapticFeedback("success");
      toast({ title: "Kasa otwarta" });
    },
    onError: () => {
      hapticFeedback("error");
      toast({ title: "Blad", description: "Nie udalo sie otworzyc kasy", variant: "destructive" });
    },
  });

  const closeRegisterMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/register/close", { 
        closingCash,
        notes: closingNotes 
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/register/current"] });
      setShowCloseRegisterDialog(false);
      setClosingCash("");
      setClosingNotes("");
      hapticFeedback("success");
      toast({ title: "Kasa zamknieta" });
    },
    onError: () => {
      hapticFeedback("error");
      toast({ title: "Blad", description: "Nie udalo sie zamknac kasy", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async ({ type, id }: { type: string; id: number }) => {
      return apiRequest("DELETE", `/api/${type}/${id}`);
    },
    onSuccess: (_, { type }) => {
      queryClient.invalidateQueries({ queryKey: [`/api/${type}`] });
      hapticFeedback("success");
      toast({ title: "Usunieto" });
    },
    onError: () => {
      hapticFeedback("error");
      toast({ title: "Blad", description: "Nie udalo sie usunac", variant: "destructive" });
    },
  });

  const isRegisterOpen = registerSession && registerSession.status === "open";

  // Menu items
  const menuItems = [
    {
      id: "register",
      icon: isRegisterOpen ? Unlock : Lock,
      label: "Stan kasy",
      description: isRegisterOpen ? "Kasa otwarta" : "Kasa zamknieta",
      badge: isRegisterOpen ? "Otwarta" : "Zamknieta",
      badgeVariant: isRegisterOpen ? "default" : "destructive" as const,
      action: () => {
        if (isRegisterOpen) {
          setShowCloseRegisterDialog(true);
        } else {
          setShowRegisterDialog(true);
        }
      },
    },
    {
      id: "payments",
      icon: CreditCard,
      label: "Metody platnosci",
      description: `${paymentMethods.filter(p => p.isActive).length} aktywnych`,
      action: () => setActiveSection("payments"),
    },
    {
      id: "promotions",
      icon: Tag,
      label: "Promocje i rabaty",
      description: `${promotions.filter(p => p.isActive).length} aktywnych`,
      action: () => setActiveSection("promotions"),
    },
    {
      id: "suppliers",
      icon: Truck,
      label: "Dostawcy",
      description: `${suppliers.length} dostawcow`,
      action: () => setActiveSection("suppliers"),
    },
    {
      id: "inventory",
      icon: Package,
      label: "Ruchy magazynowe",
      description: "Dostawy, straty, korekty",
      action: () => setActiveSection("inventory"),
    },
  ];

  const getIconComponent = (iconName: string) => {
    switch (iconName) {
      case "Banknote": return Banknote;
      case "CreditCard": return CreditCard;
      case "Smartphone": return Smartphone;
      case "Star": return Star;
      default: return CreditCard;
    }
  };

  if (loadingPayments || loadingPromotions || loadingSuppliers) {
    return <LoadingPage message="Ladowanie ustawien..." />;
  }

  return (
    <div className="flex flex-col h-full">
      <PageHeader 
        title="Ustawienia" 
        showBack={!!activeSection}
      />

      {!activeSection ? (
        <ScrollArea className="flex-1 p-4 pb-safe">
          <div className="space-y-2">
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <Card 
                  key={item.id}
                  className="p-4 hover-elevate cursor-pointer"
                  onClick={item.action}
                  data-testid={`menu-${item.id}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-primary/10 rounded-md">
                        <Icon className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">{item.label}</p>
                        <p className="text-sm text-muted-foreground">{item.description}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {item.badge && (
                        <Badge variant={item.badgeVariant}>{item.badge}</Badge>
                      )}
                      <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </ScrollArea>
      ) : activeSection === "payments" ? (
        <ScrollArea className="flex-1 p-4 pb-safe">
          {paymentMethods.length === 0 ? (
            <EmptyState
              icon={CreditCard}
              title="Brak metod platnosci"
              description="Dodaj pierwsza metode platnosci"
              actionLabel="Dodaj metode"
              onAction={() => {
                paymentForm.reset();
                setEditingPayment(null);
                setShowPaymentForm(true);
              }}
            />
          ) : (
            <div className="space-y-2">
              {paymentMethods.map((method) => {
                const Icon = getIconComponent(method.icon || "CreditCard");
                return (
                  <Card 
                    key={method.id}
                    className={cn("p-4", !method.isActive && "opacity-60")}
                    data-testid={`payment-method-${method.id}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Icon className="h-5 w-5" />
                        <div>
                          <p className="font-medium">{method.name}</p>
                          {!method.isActive && (
                            <Badge variant="secondary" className="text-xs">Nieaktywna</Badge>
                          )}
                        </div>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button size="icon" variant="ghost">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => {
                            setEditingPayment(method);
                            paymentForm.reset({
                              name: method.name,
                              icon: method.icon || "CreditCard",
                              isActive: method.isActive ?? true,
                            });
                            setShowPaymentForm(true);
                          }}>
                            <Edit className="h-4 w-4 mr-2" />
                            Edytuj
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            className="text-destructive"
                            onClick={() => deleteMutation.mutate({ type: "payment-methods", id: method.id })}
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
          
          <div className="fixed bottom-20 right-4">
            <Button
              size="lg"
              className="h-14 w-14 rounded-full shadow-lg"
              onClick={() => {
                paymentForm.reset();
                setEditingPayment(null);
                setShowPaymentForm(true);
              }}
              data-testid="button-add-payment"
            >
              <Plus className="h-6 w-6" />
            </Button>
          </div>
        </ScrollArea>
      ) : activeSection === "promotions" ? (
        <ScrollArea className="flex-1 p-4 pb-safe">
          {promotions.length === 0 ? (
            <EmptyState
              icon={Tag}
              title="Brak promocji"
              description="Dodaj pierwsza promocje"
              actionLabel="Dodaj promocje"
              onAction={() => {
                promotionForm.reset();
                setEditingPromotion(null);
                setShowPromotionForm(true);
              }}
            />
          ) : (
            <div className="space-y-2">
              {promotions.map((promo) => (
                <Card 
                  key={promo.id}
                  className={cn("p-4", !promo.isActive && "opacity-60")}
                  data-testid={`promotion-${promo.id}`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium">{promo.name}</p>
                        {!promo.isActive && (
                          <Badge variant="secondary" className="text-xs">Nieaktywna</Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                        <Badge variant="outline">
                          {promo.type === "percentage" ? `${promo.value}%` : `${promo.value} zl`}
                        </Badge>
                        {promo.code && (
                          <Badge variant="outline" className="font-mono">
                            {promo.code}
                          </Badge>
                        )}
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="icon" variant="ghost">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => {
                          setEditingPromotion(promo);
                          promotionForm.reset({
                            name: promo.name,
                            type: promo.type as "percentage" | "fixed",
                            value: promo.value,
                            minPurchase: promo.minPurchase || "",
                            code: promo.code || "",
                            isActive: promo.isActive ?? true,
                          });
                          setShowPromotionForm(true);
                        }}>
                          <Edit className="h-4 w-4 mr-2" />
                          Edytuj
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          className="text-destructive"
                          onClick={() => deleteMutation.mutate({ type: "promotions", id: promo.id })}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Usun
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </Card>
              ))}
            </div>
          )}
          
          <div className="fixed bottom-20 right-4">
            <Button
              size="lg"
              className="h-14 w-14 rounded-full shadow-lg"
              onClick={() => {
                promotionForm.reset();
                setEditingPromotion(null);
                setShowPromotionForm(true);
              }}
              data-testid="button-add-promotion"
            >
              <Plus className="h-6 w-6" />
            </Button>
          </div>
        </ScrollArea>
      ) : activeSection === "suppliers" ? (
        <ScrollArea className="flex-1 p-4 pb-safe">
          {suppliers.length === 0 ? (
            <EmptyState
              icon={Truck}
              title="Brak dostawcow"
              description="Dodaj pierwszego dostawce"
              actionLabel="Dodaj dostawce"
              onAction={() => {
                supplierForm.reset();
                setEditingSupplier(null);
                setShowSupplierForm(true);
              }}
            />
          ) : (
            <div className="space-y-2">
              {suppliers.map((supplier) => (
                <Card 
                  key={supplier.id}
                  className="p-4"
                  data-testid={`supplier-${supplier.id}`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{supplier.name}</p>
                      {supplier.contactPerson && (
                        <p className="text-sm text-muted-foreground">{supplier.contactPerson}</p>
                      )}
                      {supplier.phone && (
                        <p className="text-sm text-muted-foreground">{supplier.phone}</p>
                      )}
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="icon" variant="ghost">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => {
                          setEditingSupplier(supplier);
                          supplierForm.reset({
                            name: supplier.name,
                            contactPerson: supplier.contactPerson || "",
                            phone: supplier.phone || "",
                            email: supplier.email || "",
                            address: supplier.address || "",
                            notes: supplier.notes || "",
                          });
                          setShowSupplierForm(true);
                        }}>
                          <Edit className="h-4 w-4 mr-2" />
                          Edytuj
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          className="text-destructive"
                          onClick={() => deleteMutation.mutate({ type: "suppliers", id: supplier.id })}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Usun
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </Card>
              ))}
            </div>
          )}
          
          <div className="fixed bottom-20 right-4">
            <Button
              size="lg"
              className="h-14 w-14 rounded-full shadow-lg"
              onClick={() => {
                supplierForm.reset();
                setEditingSupplier(null);
                setShowSupplierForm(true);
              }}
              data-testid="button-add-supplier"
            >
              <Plus className="h-6 w-6" />
            </Button>
          </div>
        </ScrollArea>
      ) : activeSection === "inventory" ? (
        <ScrollArea className="flex-1 p-4 pb-safe">
          {inventoryMovements.length === 0 ? (
            <EmptyState
              icon={Package}
              title="Brak ruchow magazynowych"
              description="Dodaj pierwsza operacje"
              actionLabel="Dodaj operacje"
              onAction={() => {
                inventoryForm.reset();
                setShowInventoryForm(true);
              }}
            />
          ) : (
            <div className="space-y-2">
              {inventoryMovements.slice(0, 50).map((movement) => {
                const product = products.find(p => p.id === movement.productId);
                const isPositive = Number(movement.quantity) > 0;
                return (
                  <Card key={movement.id} className="p-4" data-testid={`inventory-${movement.id}`}>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{product?.name || "Produkt"}</p>
                        <p className="text-sm text-muted-foreground">
                          {movement.type === "delivery" ? "Dostawa" :
                           movement.type === "loss" ? "Strata" : "Korekta"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(movement.createdAt).toLocaleDateString("pl-PL")}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className={cn(
                          "font-semibold",
                          isPositive ? "text-green-600 dark:text-green-400" : "text-destructive"
                        )}>
                          {isPositive ? "+" : ""}{Number(movement.quantity).toFixed(3)}
                        </p>
                        {movement.totalCost && (
                          <p className="text-sm text-muted-foreground price-display">
                            {Number(movement.totalCost).toFixed(2)} zl
                          </p>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
          
          <div className="fixed bottom-20 right-4">
            <Button
              size="lg"
              className="h-14 w-14 rounded-full shadow-lg"
              onClick={() => {
                inventoryForm.reset();
                setShowInventoryForm(true);
              }}
              data-testid="button-add-inventory"
            >
              <Plus className="h-6 w-6" />
            </Button>
          </div>
        </ScrollArea>
      ) : null}

      {/* Open Register Dialog */}
      <Dialog open={showRegisterDialog} onOpenChange={setShowRegisterDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Otworz kase</DialogTitle>
            <DialogDescription>
              Podaj kwote gotowki w kasie na poczatek zmiany
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Gotowka poczatkowa (zl)</Label>
              <Input
                type="number"
                step="0.01"
                value={openingCash}
                onChange={(e) => setOpeningCash(e.target.value)}
                className="h-12 mt-2"
                placeholder="0.00"
                data-testid="input-opening-cash"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              className="w-full h-12"
              onClick={() => openRegisterMutation.mutate(openingCash)}
              disabled={!openingCash || openRegisterMutation.isPending}
              data-testid="button-open-register"
            >
              {openRegisterMutation.isPending ? <LoadingSpinner size="sm" className="mr-2" /> : null}
              Otworz kase
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Close Register Dialog */}
      <Dialog open={showCloseRegisterDialog} onOpenChange={setShowCloseRegisterDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Zamknij kase</DialogTitle>
            <DialogDescription>
              Podaj kwote gotowki w kasie na koniec zmiany
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Card className="p-4 bg-muted/50">
              <div className="flex justify-between text-sm mb-2">
                <span>Gotowka poczatkowa</span>
                <span className="price-display">{Number(registerSession?.openingCash || 0).toFixed(2)} zl</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Oczekiwana gotowka</span>
                <span className="price-display font-medium">{Number(registerSession?.expectedCash || registerSession?.openingCash || 0).toFixed(2)} zl</span>
              </div>
            </Card>
            
            <div>
              <Label>Gotowka koncowa (zl)</Label>
              <Input
                type="number"
                step="0.01"
                value={closingCash}
                onChange={(e) => setClosingCash(e.target.value)}
                className="h-12 mt-2"
                placeholder="0.00"
                data-testid="input-closing-cash"
              />
            </div>
            
            <div>
              <Label>Notatki (opcjonalnie)</Label>
              <Textarea
                value={closingNotes}
                onChange={(e) => setClosingNotes(e.target.value)}
                className="mt-2"
                placeholder="Uwagi do zmiany..."
                data-testid="input-closing-notes"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              className="w-full h-12"
              onClick={() => closeRegisterMutation.mutate()}
              disabled={!closingCash || closeRegisterMutation.isPending}
              data-testid="button-close-register"
            >
              {closeRegisterMutation.isPending ? <LoadingSpinner size="sm" className="mr-2" /> : null}
              Zamknij kase
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Payment Method Form */}
      <Sheet open={showPaymentForm} onOpenChange={setShowPaymentForm}>
        <SheetContent side="bottom" className="h-[60vh]">
          <SheetHeader>
            <SheetTitle>{editingPayment ? "Edytuj metode" : "Nowa metoda"}</SheetTitle>
          </SheetHeader>
          <Form {...paymentForm}>
            <form onSubmit={paymentForm.handleSubmit((data) => paymentMutation.mutate(data))} className="space-y-4 mt-4">
              <FormField
                control={paymentForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nazwa</FormLabel>
                    <FormControl>
                      <Input {...field} className="h-12" data-testid="input-payment-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={paymentForm.control}
                name="icon"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Ikona</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger className="h-12">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Banknote">Gotowka</SelectItem>
                        <SelectItem value="CreditCard">Karta</SelectItem>
                        <SelectItem value="Smartphone">BLIK / Telefon</SelectItem>
                        <SelectItem value="Star">Punkty</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={paymentForm.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between p-4 bg-muted/50 rounded-md">
                    <FormLabel className="!mt-0">Aktywna</FormLabel>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full h-12" disabled={paymentMutation.isPending}>
                {paymentMutation.isPending ? <LoadingSpinner size="sm" className="mr-2" /> : null}
                Zapisz
              </Button>
            </form>
          </Form>
        </SheetContent>
      </Sheet>

      {/* Promotion Form */}
      <Sheet open={showPromotionForm} onOpenChange={setShowPromotionForm}>
        <SheetContent side="bottom" className="h-[85vh]">
          <SheetHeader>
            <SheetTitle>{editingPromotion ? "Edytuj promocje" : "Nowa promocja"}</SheetTitle>
          </SheetHeader>
          <ScrollArea className="h-[calc(85vh-100px)] mt-4">
            <Form {...promotionForm}>
              <form onSubmit={promotionForm.handleSubmit((data) => promotionMutation.mutate(data))} className="space-y-4 px-1">
                <FormField
                  control={promotionForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nazwa promocji</FormLabel>
                      <FormControl>
                        <Input {...field} className="h-12" data-testid="input-promo-name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={promotionForm.control}
                    name="type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Typ rabatu</FormLabel>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger className="h-12">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="percentage">Procentowy</SelectItem>
                            <SelectItem value="fixed">Kwotowy</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={promotionForm.control}
                    name="value"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Wartosc</FormLabel>
                        <FormControl>
                          <Input {...field} type="number" step="0.01" className="h-12" data-testid="input-promo-value" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={promotionForm.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Kod promocyjny (opcjonalnie)</FormLabel>
                      <FormControl>
                        <Input {...field} className="h-12 font-mono uppercase" data-testid="input-promo-code" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={promotionForm.control}
                  name="minPurchase"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Minimalna wartosc zamowienia (zl)</FormLabel>
                      <FormControl>
                        <Input {...field} type="number" step="0.01" className="h-12" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={promotionForm.control}
                  name="isActive"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between p-4 bg-muted/50 rounded-md">
                      <FormLabel className="!mt-0">Aktywna</FormLabel>
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <div className="pt-4">
                  <Button type="submit" className="w-full h-12" disabled={promotionMutation.isPending}>
                    {promotionMutation.isPending ? <LoadingSpinner size="sm" className="mr-2" /> : null}
                    Zapisz
                  </Button>
                </div>
              </form>
            </Form>
          </ScrollArea>
        </SheetContent>
      </Sheet>

      {/* Supplier Form */}
      <Sheet open={showSupplierForm} onOpenChange={setShowSupplierForm}>
        <SheetContent side="bottom" className="h-[90vh]">
          <SheetHeader>
            <SheetTitle>{editingSupplier ? "Edytuj dostawce" : "Nowy dostawca"}</SheetTitle>
          </SheetHeader>
          <ScrollArea className="h-[calc(90vh-100px)] mt-4">
            <Form {...supplierForm}>
              <form onSubmit={supplierForm.handleSubmit((data) => supplierMutation.mutate(data))} className="space-y-4 px-1">
                <FormField
                  control={supplierForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nazwa firmy</FormLabel>
                      <FormControl>
                        <Input {...field} className="h-12" data-testid="input-supplier-name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={supplierForm.control}
                  name="contactPerson"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Osoba kontaktowa</FormLabel>
                      <FormControl>
                        <Input {...field} className="h-12" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={supplierForm.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Telefon</FormLabel>
                      <FormControl>
                        <Input {...field} type="tel" className="h-12" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={supplierForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input {...field} type="email" className="h-12" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={supplierForm.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Adres</FormLabel>
                      <FormControl>
                        <Textarea {...field} className="min-h-[80px]" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={supplierForm.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notatki</FormLabel>
                      <FormControl>
                        <Textarea {...field} className="min-h-[80px]" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="pt-4">
                  <Button type="submit" className="w-full h-12" disabled={supplierMutation.isPending}>
                    {supplierMutation.isPending ? <LoadingSpinner size="sm" className="mr-2" /> : null}
                    Zapisz
                  </Button>
                </div>
              </form>
            </Form>
          </ScrollArea>
        </SheetContent>
      </Sheet>

      {/* Inventory Form */}
      <Sheet open={showInventoryForm} onOpenChange={setShowInventoryForm}>
        <SheetContent side="bottom" className="h-[85vh]">
          <SheetHeader>
            <SheetTitle>Nowy ruch magazynowy</SheetTitle>
          </SheetHeader>
          <ScrollArea className="h-[calc(85vh-100px)] mt-4">
            <Form {...inventoryForm}>
              <form onSubmit={inventoryForm.handleSubmit((data) => inventoryMutation.mutate(data))} className="space-y-4 px-1">
                <FormField
                  control={inventoryForm.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Typ operacji</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="h-12" data-testid="select-inventory-type">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="delivery">Dostawa (przyjecie)</SelectItem>
                          <SelectItem value="loss">Strata / Uszkodzenie</SelectItem>
                          <SelectItem value="adjustment">Korekta inwentaryzacyjna</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={inventoryForm.control}
                  name="productId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Produkt</FormLabel>
                      <Select 
                        value={field.value?.toString() || ""} 
                        onValueChange={(v) => field.onChange(Number(v))}
                      >
                        <FormControl>
                          <SelectTrigger className="h-12" data-testid="select-inventory-product">
                            <SelectValue placeholder="Wybierz produkt" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {products.map((product) => (
                            <SelectItem key={product.id} value={product.id.toString()}>
                              {product.name} ({Number(product.stock).toFixed(1)} {product.unit})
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
                    control={inventoryForm.control}
                    name="quantity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Ilosc</FormLabel>
                        <FormControl>
                          <Input {...field} type="number" step="0.001" className="h-12" data-testid="input-inventory-qty" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={inventoryForm.control}
                    name="unitCost"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Koszt jednostkowy</FormLabel>
                        <FormControl>
                          <Input {...field} type="number" step="0.01" className="h-12" data-testid="input-inventory-cost" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={inventoryForm.control}
                  name="supplierId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Dostawca (opcjonalnie)</FormLabel>
                      <Select 
                        value={field.value?.toString() || ""} 
                        onValueChange={(v) => field.onChange(v ? Number(v) : null)}
                      >
                        <FormControl>
                          <SelectTrigger className="h-12">
                            <SelectValue placeholder="Wybierz dostawce" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="">Brak</SelectItem>
                          {suppliers.map((supplier) => (
                            <SelectItem key={supplier.id} value={supplier.id.toString()}>
                              {supplier.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={inventoryForm.control}
                  name="reason"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Powod (dla strat)</FormLabel>
                      <FormControl>
                        <Input {...field} className="h-12" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={inventoryForm.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notatki</FormLabel>
                      <FormControl>
                        <Textarea {...field} className="min-h-[80px]" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="pt-4">
                  <Button type="submit" className="w-full h-12" disabled={inventoryMutation.isPending}>
                    {inventoryMutation.isPending ? <LoadingSpinner size="sm" className="mr-2" /> : null}
                    Zapisz
                  </Button>
                </div>
              </form>
            </Form>
          </ScrollArea>
        </SheetContent>
      </Sheet>
    </div>
  );
}
