import { ArrowLeft, Settings, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { useTheme } from "@/hooks/use-telegram";

interface PageHeaderProps {
  title: string;
  showBack?: boolean;
  showSettings?: boolean;
  rightContent?: React.ReactNode;
}

export function PageHeader({ 
  title, 
  showBack = false, 
  showSettings = false,
  rightContent 
}: PageHeaderProps) {
  const [, setLocation] = useLocation();
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-40 bg-card border-b border-border" data-testid="page-header">
      <div className="flex items-center justify-between gap-4 h-14 px-4">
        <div className="flex items-center gap-3">
          {showBack && (
            <Button
              size="icon"
              variant="ghost"
              onClick={() => window.history.back()}
              data-testid="button-back"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
          )}
          <h1 className="text-lg font-semibold truncate" data-testid="text-page-title">
            {title}
          </h1>
        </div>
        
        <div className="flex items-center gap-2">
          {rightContent}
          <Button
            size="icon"
            variant="ghost"
            onClick={toggleTheme}
            data-testid="button-theme-toggle"
          >
            {theme === "dark" ? (
              <Sun className="h-5 w-5" />
            ) : (
              <Moon className="h-5 w-5" />
            )}
          </Button>
          {showSettings && (
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setLocation("/settings")}
              data-testid="button-settings"
            >
              <Settings className="h-5 w-5" />
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
