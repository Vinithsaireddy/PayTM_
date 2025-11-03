import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Wallet, ArrowRight, Shield, Zap, Users } from "lucide-react";

const Index = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      navigate("/dashboard");
    }
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="flex justify-center mb-8">
            <div className="p-6 bg-primary/10 rounded-full">
              <Wallet className="h-16 w-16 text-primary" />
            </div>
          </div>
          <h1 className="mb-4 text-5xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            Simple Wallet
          </h1>
          <p className="text-xl text-muted-foreground mb-8">
            Fast, secure, and simple way to manage your money. Send to friends, track transactions, and more.
          </p>
          <div className="flex gap-4 justify-center">
            <Button size="lg" onClick={() => navigate("/login")}>
              Login
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigate("/register")}>
              Register
            </Button>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          <div className="text-center p-6 rounded-lg border bg-card">
            <div className="inline-flex p-3 rounded-full bg-primary/10 mb-4">
              <Zap className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Lightning Fast</h3>
            <p className="text-muted-foreground">
              Send money instantly to anyone with just their email address
            </p>
          </div>

          <div className="text-center p-6 rounded-lg border bg-card">
            <div className="inline-flex p-3 rounded-full bg-primary/10 mb-4">
              <Shield className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Secure & Safe</h3>
            <p className="text-muted-foreground">
              PIN-protected transactions keep your money safe and secure
            </p>
          </div>

          <div className="text-center p-6 rounded-lg border bg-card">
            <div className="inline-flex p-3 rounded-full bg-primary/10 mb-4">
              <Users className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Quick Friends</h3>
            <p className="text-muted-foreground">
              Save frequent contacts and send money with a single click
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
