import { useAuth } from "@workspace/replit-auth-web";
import { Button } from "@/components/ui/button";
import { CakeSlice } from "lucide-react";

export default function Login() {
  const { login } = useAuth();

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="max-w-sm w-full text-center space-y-8">
        <div className="w-20 h-20 rounded-3xl bg-primary/10 flex items-center justify-center mx-auto">
          <CakeSlice className="h-10 w-10 text-primary" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Bake Manager</h1>
          <p className="text-muted-foreground text-[15px] leading-relaxed">Your personal kitchen companion for managing your home bakery business.</p>
        </div>
        <Button onClick={() => login()} size="lg" className="w-full text-[15px] h-12 rounded-2xl shadow-md shadow-primary/20">
          Log in to continue
        </Button>
      </div>
    </div>
  );
}
