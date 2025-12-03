import { useLocation, Link } from "wouter";
import { 
  Calculator, 
  Package, 
  Users, 
  ClipboardList, 
  BarChart3, 
  Settings 
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem {
  path: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const navItems: NavItem[] = [
  { path: "/", label: "Kasa", icon: Calculator },
  { path: "/products", label: "Magazyn", icon: Package },
  { path: "/customers", label: "Klienci", icon: Users },
  { path: "/reports", label: "Raporty", icon: BarChart3 },
  { path: "/settings", label: "Wiecej", icon: Settings },
];

export function BottomNav() {
  const [location] = useLocation();

  return (
    <nav className="bottom-nav" data-testid="bottom-nav">
      <div className="flex items-center justify-around h-14">
        {navItems.map((item) => {
          const isActive = location === item.path || 
            (item.path !== "/" && location.startsWith(item.path));
          
          return (
            <Link
              key={item.path}
              href={item.path}
              className={cn(
                "bottom-nav-item flex-1",
                isActive && "active"
              )}
              data-testid={`nav-${item.label.toLowerCase()}`}
            >
              <item.icon className={cn("h-5 w-5", isActive && "text-primary")} />
              <span className="text-xs font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
