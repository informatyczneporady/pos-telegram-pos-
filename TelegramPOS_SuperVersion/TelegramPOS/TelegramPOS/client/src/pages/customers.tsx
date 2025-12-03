import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { 
  Plus, 
  Search, 
  Users, 
  Edit, 
  Trash2,
  Phone,
  Mail,
  MapPin,
  Star,
  MoreVertical,
  History
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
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
import type { Customer, Order } from "@shared/schema";

const LOYALTY_PLN_PER_100_POINTS = 2.5;

const customerFormSchema = z.object({
  name: z.string().min(1, "Nazwa jest wymagana"),
  phone: z.string().optional(),
  email: z.string().email("Nieprawidlowy email").optional().or(z.literal("")),
  address: z.string().optional(),
  notes: z.string().optional(),
});

type CustomerFormValues = z.infer<typeof customerFormSchema>;

export default function CustomersPage() {
  const { toast } = useToast();
  const { hapticFeedback } = useTelegram();
  
  const [searchQuery, setSearchQuery] = useState("");
  const [showCustomerForm, setShowCustomerForm] = useState(false);
  const [showCustomerDetails, setShowCustomerDetails] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  // Queries
  const { data: customers = [], isLoading } = useQuery<Customer[]>({
    queryKey: ["/api/customers"],
  });

  const { data: customerOrders = [] } = useQuery<Order[]>({
    queryKey: ["/api/customers", selectedCustomer?.id, "orders"],
    enabled: !!selectedCustomer,
  });

  // Form
  const form = useForm<CustomerFormValues>({
    resolver: zodResolver(customerFormSchema),
    defaultValues: {
      name: "",
      phone: "",
      email: "",
      address: "",
      notes: "",
    },
  });

  // Mutations
  const customerMutation = useMutation({
    mutationFn: async (data: CustomerFormValues) => {
      if (editingCustomer) {
        return apiRequest("PATCH", `/api/customers/${editingCustomer.id}`, data);
      }
      return apiRequest("POST", "/api/customers", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      setShowCustomerForm(false);
      setEditingCustomer(null);
      form.reset();
      hapticFeedback("success");
      toast({
        title: editingCustomer ? "Klient zaktualizowany" : "Klient dodany",
        description: "Dane zostaly zapisane",
      });
    },
    onError: () => {
      hapticFeedback("error");
      toast({
        title: "Blad",
        description: "Nie udalo sie zapisac klienta",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/customers/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      hapticFeedback("success");
      toast({
        title: "Klient usuniety",
      });
    },
    onError: () => {
      hapticFeedback("error");
      toast({
        title: "Blad",
        description: "Nie udalo sie usunac klienta",
        variant: "destructive",
      });
    },
  });

  // Filter customers
  const filteredCustomers = customers.filter((c) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      c.name.toLowerCase().includes(query) ||
      c.phone?.toLowerCase().includes(query) ||
      c.email?.toLowerCase().includes(query)
    );
  });

  // Open edit form
  const openCustomerEdit = (customer: Customer) => {
    setEditingCustomer(customer);
    form.reset({
      name: customer.name,
      phone: customer.phone || "",
      email: customer.email || "",
      address: customer.address || "",
      notes: customer.notes || "",
    });
    setShowCustomerForm(true);
  };

  // Open customer details
  const openCustomerDetails = (customer: Customer) => {
    setSelectedCustomer(customer);
    setShowCustomerDetails(true);
  };

  if (isLoading) {
    return <LoadingPage message="Ladowanie klientow..." />;
  }

  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Klienci" showSettings />

      {/* Search */}
      <div className="p-4 border-b border-border">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Szukaj klienta..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-12"
            data-testid="input-search-customers"
          />
        </div>
      </div>

      {/* Customers list */}
      <ScrollArea className="flex-1 p-4 pb-safe">
        {filteredCustomers.length === 0 ? (
          <EmptyState
            icon={Users}
            title="Brak klientow"
            description={searchQuery ? "Zmien kryteria wyszukiwania" : "Dodaj pierwszego klienta"}
            actionLabel="Dodaj klienta"
            onAction={() => {
              form.reset();
              setEditingCustomer(null);
              setShowCustomerForm(true);
            }}
          />
        ) : (
          <div className="space-y-2">
            {filteredCustomers.map((customer) => (
              <Card 
                key={customer.id} 
                className="p-4 hover-elevate cursor-pointer"
                onClick={() => openCustomerDetails(customer)}
                data-testid={`customer-item-${customer.id}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium truncate">{customer.name}</h3>
                    <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                      {customer.phone && (
                        <span className="flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          {customer.phone}
                        </span>
                      )}
                      {customer.email && (
                        <span className="flex items-center gap-1 truncate">
                          <Mail className="h-3 w-3" />
                          {customer.email}
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="shrink-0">
                      <Star className="h-3 w-3 mr-1 text-primary" />
                      {customer.loyaltyPoints || 0} pkt
                    </Badge>
                    
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button size="icon" variant="ghost">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation();
                          openCustomerEdit(customer);
                        }}>
                          <Edit className="h-4 w-4 mr-2" />
                          Edytuj
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          className="text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteMutation.mutate(customer.id);
                          }}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Usun
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </ScrollArea>

      {/* Add customer button */}
      <div className="fixed bottom-20 right-4">
        <Button
          size="lg"
          className="h-14 w-14 rounded-full shadow-lg"
          onClick={() => {
            form.reset();
            setEditingCustomer(null);
            setShowCustomerForm(true);
          }}
          data-testid="button-add-customer"
        >
          <Plus className="h-6 w-6" />
        </Button>
      </div>

      {/* Customer form sheet */}
      <Sheet open={showCustomerForm} onOpenChange={setShowCustomerForm}>
        <SheetContent side="bottom" className="h-[90vh]">
          <SheetHeader>
            <SheetTitle>{editingCustomer ? "Edytuj klienta" : "Nowy klient"}</SheetTitle>
          </SheetHeader>
          
          <ScrollArea className="h-[calc(90vh-120px)] mt-4">
            <Form {...form}>
              <form 
                onSubmit={form.handleSubmit((data) => customerMutation.mutate(data))}
                className="space-y-4 px-1"
              >
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nazwa / Imie i nazwisko</FormLabel>
                      <FormControl>
                        <Input {...field} className="h-12" data-testid="input-customer-name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Telefon</FormLabel>
                      <FormControl>
                        <Input {...field} type="tel" className="h-12" data-testid="input-customer-phone" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input {...field} type="email" className="h-12" data-testid="input-customer-email" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Adres</FormLabel>
                      <FormControl>
                        <Textarea {...field} className="min-h-[80px]" data-testid="input-customer-address" />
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
                        <Textarea {...field} className="min-h-[80px]" data-testid="input-customer-notes" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="pt-4">
                  <Button 
                    type="submit" 
                    className="w-full h-12"
                    disabled={customerMutation.isPending}
                    data-testid="button-save-customer"
                  >
                    {customerMutation.isPending ? (
                      <LoadingSpinner size="sm" className="mr-2" />
                    ) : null}
                    {editingCustomer ? "Zapisz zmiany" : "Dodaj klienta"}
                  </Button>
                </div>
              </form>
            </Form>
          </ScrollArea>
        </SheetContent>
      </Sheet>

      {/* Customer details sheet */}
      <Sheet open={showCustomerDetails} onOpenChange={setShowCustomerDetails}>
        <SheetContent side="bottom" className="h-[90vh]">
          <SheetHeader>
            <SheetTitle className="flex items-center justify-between">
              <span>{selectedCustomer?.name}</span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setShowCustomerDetails(false);
                  if (selectedCustomer) openCustomerEdit(selectedCustomer);
                }}
              >
                <Edit className="h-4 w-4 mr-2" />
                Edytuj
              </Button>
            </SheetTitle>
          </SheetHeader>
          
          {selectedCustomer && (
            <ScrollArea className="h-[calc(90vh-80px)] mt-4">
              <div className="space-y-6 px-1">
                {/* Loyalty card */}
                <Card className="p-4 bg-primary/5 border-primary/20">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-medium flex items-center gap-2">
                      <Star className="h-4 w-4 text-primary" />
                      Program lojalnosciowy
                    </h4>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-2xl font-bold text-primary">
                        {selectedCustomer.loyaltyPoints || 0}
                      </p>
                      <p className="text-sm text-muted-foreground">punktow</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold">
                        {((selectedCustomer.loyaltyPoints || 0) / 100 * LOYALTY_PLN_PER_100_POINTS).toFixed(2)} zl
                      </p>
                      <p className="text-sm text-muted-foreground">wartosc</p>
                    </div>
                  </div>
                </Card>

                {/* Contact info */}
                <div className="space-y-3">
                  <h4 className="font-medium">Dane kontaktowe</h4>
                  
                  {selectedCustomer.phone && (
                    <a 
                      href={`tel:${selectedCustomer.phone}`}
                      className="flex items-center gap-3 p-3 bg-muted/50 rounded-md hover-elevate"
                    >
                      <Phone className="h-5 w-5 text-muted-foreground" />
                      <span>{selectedCustomer.phone}</span>
                    </a>
                  )}
                  
                  {selectedCustomer.email && (
                    <a 
                      href={`mailto:${selectedCustomer.email}`}
                      className="flex items-center gap-3 p-3 bg-muted/50 rounded-md hover-elevate"
                    >
                      <Mail className="h-5 w-5 text-muted-foreground" />
                      <span>{selectedCustomer.email}</span>
                    </a>
                  )}
                  
                  {selectedCustomer.address && (
                    <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-md">
                      <MapPin className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
                      <span className="text-sm">{selectedCustomer.address}</span>
                    </div>
                  )}
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-4">
                  <Card className="p-4">
                    <p className="text-2xl font-bold price-display">
                      {Number(selectedCustomer.totalSpent || 0).toFixed(2)} zl
                    </p>
                    <p className="text-sm text-muted-foreground">Suma zakupow</p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-2xl font-bold">
                      {customerOrders.filter(o => o.status === "completed").length}
                    </p>
                    <p className="text-sm text-muted-foreground">Transakcji</p>
                  </Card>
                </div>

                {/* Notes */}
                {selectedCustomer.notes && (
                  <div className="space-y-2">
                    <h4 className="font-medium">Notatki</h4>
                    <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-md">
                      {selectedCustomer.notes}
                    </p>
                  </div>
                )}

                {/* Recent orders */}
                <div className="space-y-3">
                  <h4 className="font-medium flex items-center gap-2">
                    <History className="h-4 w-4" />
                    Ostatnie zamowienia
                  </h4>
                  
                  {customerOrders.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      Brak historii zamowien
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {customerOrders.slice(0, 5).map((order) => (
                        <Card key={order.id} className="p-3">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="font-medium text-sm">#{order.orderNumber}</p>
                              <p className="text-xs text-muted-foreground">
                                {new Date(order.createdAt).toLocaleDateString("pl-PL")}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-semibold price-display">
                                {Number(order.total).toFixed(2)} zl
                              </p>
                              <Badge 
                                variant="outline" 
                                className={cn(
                                  "text-xs",
                                  order.status === "completed" && "status-completed",
                                  order.status === "pending" && "status-pending",
                                  order.status === "cancelled" && "status-cancelled"
                                )}
                              >
                                {order.status === "completed" ? "Zrealizowane" :
                                 order.status === "pending" ? "Oczekujace" : "Anulowane"}
                              </Badge>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </ScrollArea>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
