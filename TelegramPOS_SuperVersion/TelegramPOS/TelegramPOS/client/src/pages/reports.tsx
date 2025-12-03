import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { 
  BarChart3, 
  TrendingUp,
  TrendingDown,
  DollarSign,
  Package,
  ShoppingCart,
  Users,
  Calendar,
  ArrowUpRight,
  ArrowDownRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/page-header";
import { LoadingPage } from "@/components/loading-spinner";
import { cn } from "@/lib/utils";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend
} from "recharts";
import type { Order, Product, Customer, OrderItem } from "@shared/schema";

interface OrderWithItems extends Order {
  items: OrderItem[];
}

const CHART_COLORS = [
  "hsl(220, 90%, 50%)",
  "hsl(142, 70%, 45%)",
  "hsl(38, 92%, 50%)",
  "hsl(280, 65%, 55%)",
  "hsl(0, 72%, 50%)",
];

export default function ReportsPage() {
  const [dateRange, setDateRange] = useState("today");
  const [activeTab, setActiveTab] = useState("overview");

  // Queries
  const { data: orders = [], isLoading: loadingOrders } = useQuery<OrderWithItems[]>({
    queryKey: ["/api/orders"],
  });

  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const { data: customers = [] } = useQuery<Customer[]>({
    queryKey: ["/api/customers"],
  });

  // Filter orders by date range
  const filteredOrders = useMemo(() => {
    const now = new Date();
    const startOfDay = new Date(now.setHours(0, 0, 0, 0));
    
    return orders.filter((order) => {
      if (order.status === "cancelled" || order.type === "order") return false;
      const orderDate = new Date(order.createdAt);
      
      switch (dateRange) {
        case "today":
          return orderDate >= startOfDay;
        case "week":
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          return orderDate >= weekAgo;
        case "month":
          const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          return orderDate >= monthAgo;
        case "year":
          const yearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
          return orderDate >= yearAgo;
        default:
          return true;
      }
    });
  }, [orders, dateRange]);

  // Calculate statistics
  const stats = useMemo(() => {
    const totalSales = filteredOrders.reduce((sum, o) => sum + Number(o.total), 0);
    const totalProfit = filteredOrders.reduce((sum, o) => sum + Number(o.profit || 0), 0);
    const totalCost = totalSales - totalProfit;
    const avgOrderValue = filteredOrders.length > 0 ? totalSales / filteredOrders.length : 0;
    const totalTransactions = filteredOrders.length;

    // Product sales
    const productSales: Record<number, { name: string; quantity: number; revenue: number; profit: number }> = {};
    filteredOrders.forEach((order) => {
      order.items?.forEach((item) => {
        if (!productSales[item.productId]) {
          productSales[item.productId] = { 
            name: item.productName, 
            quantity: 0, 
            revenue: 0,
            profit: 0
          };
        }
        productSales[item.productId].quantity += Number(item.quantity);
        productSales[item.productId].revenue += Number(item.total);
        productSales[item.productId].profit += Number(item.total) - (Number(item.costPrice) * Number(item.quantity));
      });
    });

    const topProducts = Object.values(productSales)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    // Daily sales for chart
    const dailySales: Record<string, { date: string; sales: number; profit: number; orders: number }> = {};
    filteredOrders.forEach((order) => {
      const date = new Date(order.createdAt).toLocaleDateString("pl-PL");
      if (!dailySales[date]) {
        dailySales[date] = { date, sales: 0, profit: 0, orders: 0 };
      }
      dailySales[date].sales += Number(order.total);
      dailySales[date].profit += Number(order.profit || 0);
      dailySales[date].orders += 1;
    });

    const salesChartData = Object.values(dailySales).sort((a, b) => 
      new Date(a.date.split('.').reverse().join('-')).getTime() - 
      new Date(b.date.split('.').reverse().join('-')).getTime()
    );

    // Payment methods breakdown
    const paymentBreakdown: Record<string, number> = {};
    filteredOrders.forEach((order) => {
      const method = order.paymentMethodId?.toString() || "cash";
      paymentBreakdown[method] = (paymentBreakdown[method] || 0) + Number(order.total);
    });

    // Low stock products
    const lowStockProducts = products.filter(
      (p) => p.isActive && Number(p.stock) <= Number(p.minStock)
    );

    return {
      totalSales,
      totalProfit,
      totalCost,
      avgOrderValue,
      totalTransactions,
      profitMargin: totalSales > 0 ? (totalProfit / totalSales) * 100 : 0,
      topProducts,
      salesChartData,
      paymentBreakdown,
      lowStockProducts,
    };
  }, [filteredOrders, products]);

  if (loadingOrders) {
    return <LoadingPage message="Ladowanie raportow..." />;
  }

  return (
    <div className="flex flex-col h-full">
      <PageHeader 
        title="Raporty" 
        showSettings
        rightContent={
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-28 h-9" data-testid="select-date-range">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="today">Dzis</SelectItem>
              <SelectItem value="week">Tydzien</SelectItem>
              <SelectItem value="month">Miesiac</SelectItem>
              <SelectItem value="year">Rok</SelectItem>
            </SelectContent>
          </Select>
        }
      />

      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
        <div className="px-4 pt-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview" data-testid="tab-overview">
              Ogolne
            </TabsTrigger>
            <TabsTrigger value="products" data-testid="tab-products-report">
              Produkty
            </TabsTrigger>
            <TabsTrigger value="profit" data-testid="tab-profit">
              Zysk
            </TabsTrigger>
          </TabsList>
        </div>

        <ScrollArea className="flex-1 pb-safe">
          <TabsContent value="overview" className="mt-0 p-4 space-y-4">
            {/* Summary cards */}
            <div className="grid grid-cols-2 gap-3">
              <Card className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Sprzedaz</p>
                    <p className="text-2xl font-bold price-display mt-1">
                      {stats.totalSales.toFixed(2)} zl
                    </p>
                  </div>
                  <div className="p-2 bg-primary/10 rounded-md">
                    <DollarSign className="h-5 w-5 text-primary" />
                  </div>
                </div>
              </Card>

              <Card className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Zysk</p>
                    <p className={cn(
                      "text-2xl font-bold price-display mt-1",
                      stats.totalProfit >= 0 ? "text-green-600 dark:text-green-400" : "text-destructive"
                    )}>
                      {stats.totalProfit.toFixed(2)} zl
                    </p>
                  </div>
                  <div className={cn(
                    "p-2 rounded-md",
                    stats.totalProfit >= 0 ? "bg-green-500/10" : "bg-destructive/10"
                  )}>
                    {stats.totalProfit >= 0 ? (
                      <TrendingUp className="h-5 w-5 text-green-600 dark:text-green-400" />
                    ) : (
                      <TrendingDown className="h-5 w-5 text-destructive" />
                    )}
                  </div>
                </div>
              </Card>

              <Card className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Transakcje</p>
                    <p className="text-2xl font-bold mt-1">
                      {stats.totalTransactions}
                    </p>
                  </div>
                  <div className="p-2 bg-primary/10 rounded-md">
                    <ShoppingCart className="h-5 w-5 text-primary" />
                  </div>
                </div>
              </Card>

              <Card className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Sredni koszyk</p>
                    <p className="text-2xl font-bold price-display mt-1">
                      {stats.avgOrderValue.toFixed(2)} zl
                    </p>
                  </div>
                  <div className="p-2 bg-primary/10 rounded-md">
                    <BarChart3 className="h-5 w-5 text-primary" />
                  </div>
                </div>
              </Card>
            </div>

            {/* Sales chart */}
            {stats.salesChartData.length > 0 && (
              <Card className="p-4">
                <h3 className="font-medium mb-4">Sprzedaz w czasie</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={stats.salesChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="date" 
                      tick={{ fontSize: 12 }}
                      stroke="hsl(var(--muted-foreground))"
                    />
                    <YAxis 
                      tick={{ fontSize: 12 }}
                      stroke="hsl(var(--muted-foreground))"
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "6px"
                      }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="sales" 
                      stroke="hsl(220, 90%, 50%)" 
                      strokeWidth={2}
                      dot={{ fill: "hsl(220, 90%, 50%)" }}
                      name="Sprzedaz"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </Card>
            )}

            {/* Top products */}
            {stats.topProducts.length > 0 && (
              <Card className="p-4">
                <h3 className="font-medium mb-4">Najpopularniejsze produkty</h3>
                <div className="space-y-3">
                  {stats.topProducts.map((product, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-medium text-primary">
                          {index + 1}
                        </span>
                        <div>
                          <p className="font-medium text-sm truncate max-w-[150px]">{product.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {product.quantity} sprzedanych
                          </p>
                        </div>
                      </div>
                      <span className="font-semibold price-display">
                        {product.revenue.toFixed(2)} zl
                      </span>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* Low stock warning */}
            {stats.lowStockProducts.length > 0 && (
              <Card className="p-4 border-destructive/50 bg-destructive/5">
                <h3 className="font-medium mb-3 text-destructive flex items-center gap-2">
                  <Package className="h-4 w-4" />
                  Niski stan magazynowy ({stats.lowStockProducts.length})
                </h3>
                <div className="space-y-2">
                  {stats.lowStockProducts.slice(0, 5).map((product) => (
                    <div key={product.id} className="flex items-center justify-between text-sm">
                      <span className="truncate max-w-[200px]">{product.name}</span>
                      <Badge variant="destructive">
                        {Number(product.stock).toFixed(1)} {product.unit}
                      </Badge>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="products" className="mt-0 p-4 space-y-4">
            {/* Product sales breakdown */}
            {stats.topProducts.length > 0 ? (
              <>
                <Card className="p-4">
                  <h3 className="font-medium mb-4">Udzial produktow w sprzedazy</h3>
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie
                        data={stats.topProducts}
                        dataKey="revenue"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        label={({ name, percent }) => 
                          `${name.substring(0, 10)}... ${(percent * 100).toFixed(0)}%`
                        }
                        labelLine={{ stroke: "hsl(var(--muted-foreground))" }}
                      >
                        {stats.topProducts.map((_, index) => (
                          <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(value: number) => [`${value.toFixed(2)} zl`, "Przychod"]}
                        contentStyle={{ 
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "6px"
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </Card>

                <Card className="p-4">
                  <h3 className="font-medium mb-4">Szczegoly sprzedazy produktow</h3>
                  <div className="space-y-3">
                    {stats.topProducts.map((product, index) => (
                      <div key={index} className="p-3 bg-muted/50 rounded-md">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium">{product.name}</span>
                          <span className="font-semibold price-display text-primary">
                            {product.revenue.toFixed(2)} zl
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                          <span>Ilosc: {product.quantity}</span>
                          <span className={cn(
                            "font-medium",
                            product.profit >= 0 ? "text-green-600 dark:text-green-400" : "text-destructive"
                          )}>
                            Zysk: {product.profit.toFixed(2)} zl
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              </>
            ) : (
              <Card className="p-8 text-center">
                <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">Brak danych sprzedazy produktow</p>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="profit" className="mt-0 p-4 space-y-4">
            {/* Profit summary */}
            <div className="grid grid-cols-2 gap-3">
              <Card className="p-4">
                <p className="text-sm text-muted-foreground">Przychod</p>
                <p className="text-2xl font-bold price-display mt-1 text-primary">
                  {stats.totalSales.toFixed(2)} zl
                </p>
              </Card>

              <Card className="p-4">
                <p className="text-sm text-muted-foreground">Koszt towaru</p>
                <p className="text-2xl font-bold price-display mt-1 text-muted-foreground">
                  {stats.totalCost.toFixed(2)} zl
                </p>
              </Card>
            </div>

            <Card className={cn(
              "p-6",
              stats.totalProfit >= 0 
                ? "bg-green-500/10 border-green-500/30" 
                : "bg-destructive/10 border-destructive/30"
            )}>
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium">Zysk netto</span>
                {stats.totalProfit >= 0 ? (
                  <ArrowUpRight className="h-5 w-5 text-green-600 dark:text-green-400" />
                ) : (
                  <ArrowDownRight className="h-5 w-5 text-destructive" />
                )}
              </div>
              <p className={cn(
                "text-3xl font-bold price-display",
                stats.totalProfit >= 0 ? "text-green-600 dark:text-green-400" : "text-destructive"
              )}>
                {stats.totalProfit >= 0 ? "+" : ""}{stats.totalProfit.toFixed(2)} zl
              </p>
              <p className="text-sm mt-2 text-muted-foreground">
                Marza: {stats.profitMargin.toFixed(1)}%
              </p>
            </Card>

            {/* Profit chart */}
            {stats.salesChartData.length > 0 && (
              <Card className="p-4">
                <h3 className="font-medium mb-4">Zysk w czasie</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={stats.salesChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="date" 
                      tick={{ fontSize: 12 }}
                      stroke="hsl(var(--muted-foreground))"
                    />
                    <YAxis 
                      tick={{ fontSize: 12 }}
                      stroke="hsl(var(--muted-foreground))"
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "6px"
                      }}
                    />
                    <Bar 
                      dataKey="profit" 
                      fill="hsl(142, 70%, 45%)" 
                      radius={[4, 4, 0, 0]}
                      name="Zysk"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </Card>
            )}

            {/* Profit by product */}
            {stats.topProducts.length > 0 && (
              <Card className="p-4">
                <h3 className="font-medium mb-4">Zysk wg produktow</h3>
                <div className="space-y-3">
                  {stats.topProducts
                    .sort((a, b) => b.profit - a.profit)
                    .map((product, index) => (
                      <div key={index} className="flex items-center justify-between">
                        <span className="text-sm truncate max-w-[200px]">{product.name}</span>
                        <span className={cn(
                          "font-semibold price-display",
                          product.profit >= 0 ? "text-green-600 dark:text-green-400" : "text-destructive"
                        )}>
                          {product.profit >= 0 ? "+" : ""}{product.profit.toFixed(2)} zl
                        </span>
                      </div>
                    ))}
                </div>
              </Card>
            )}
          </TabsContent>
        </ScrollArea>
      </Tabs>
    </div>
  );
}
