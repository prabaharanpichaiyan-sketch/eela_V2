import { useAuth } from "@workspace/replit-auth-web";
import { Button } from "@/components/ui/button";

export default function Login() {
  const { login } = useAuth();

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="max-w-md w-full bg-card border border-card-border rounded-xl shadow-lg p-8 text-center space-y-6">
        <div>
          <h1 className="text-4xl font-serif font-bold text-primary mb-2">Bake Manager</h1>
          <p className="text-muted-foreground text-lg">Your personal kitchen companion for managing your home bakery business.</p>
        </div>
        
        <div className="pt-4">
          <Button onClick={() => login()} size="lg" className="w-full text-lg h-12">
            Log in to continue
          </Button>
        </div>
      </div>
    </div>
  );
}
