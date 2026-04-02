import { useTheme } from "@/hooks/use-theme";
import { useAuth } from "@workspace/replit-auth-web";
import { Sun, Moon, Monitor, LogOut, Palette, User, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Settings() {
  const { theme, setTheme } = useTheme();
  const { user, logout } = useAuth();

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
        <div className="bg-card rounded-2xl shadow-xs p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <User className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">{user.username || "Chef"}</p>
              <p className="text-xs text-muted-foreground">Logged in</p>
            </div>
          </div>
        </div>
      )}

      <div className="bg-card rounded-2xl shadow-xs overflow-hidden">
        <div className="px-4 pt-4 pb-2 flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center">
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
                className={`flex flex-col items-center gap-2 p-3 rounded-xl transition-all text-center ${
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

      <div className="bg-card rounded-2xl shadow-xs overflow-hidden">
        <div className="px-4 pt-4 pb-2 flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center">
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
            className="w-full justify-start gap-3 rounded-xl h-11 border-destructive/20 text-destructive hover:bg-destructive/5 hover:text-destructive"
            onClick={() => logout()}
          >
            <LogOut className="h-4 w-4" />
            Log out
          </Button>
        </div>
      </div>
    </div>
  );
}
