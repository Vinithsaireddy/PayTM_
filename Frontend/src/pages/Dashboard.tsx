import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Wallet, ArrowUpRight, Plus, History, LogOut, Moon, Sun, Users } from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import SendMoneyForm from "@/components/SendMoneyForm";
import TopUpForm from "@/components/TopUpForm";
import TransactionHistory from "@/components/TransactionHistory";
import FriendsSection from "@/components/FriendsSection";

interface UserData {
  balance: number;
  name: string;
  email: string;
}

const Dashboard = () => {
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showSend, setShowSend] = useState(false);
  const [showTopUp, setShowTopUp] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showFriends, setShowFriends] = useState(false);
  const [canTopUp, setCanTopUp] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();

  const checkTopUpEligibility = (balance: number) => {
    const userEmail = JSON.parse(localStorage.getItem("user") || "{}").email;
    const key = `topup_count_${userEmail}`;
    const topUpCount = parseInt(localStorage.getItem(key) || "0");
    
    // Can top-up if: balance is 0 AND haven't used all 3 chances
    const isEligible = balance === 0 && topUpCount < 3;
    setCanTopUp(isEligible);
  };

  const fetchUserData = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    try {
      const response = await fetch("https://paytm-backend-oewh.onrender.com/api/transactions/", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setUserData(data);
        checkTopUpEligibility(data.balance);
      } else {
        toast({ title: "Session expired", description: "Please login again", variant: "destructive" });
        localStorage.removeItem("token");
        navigate("/login");
      }
    } catch (error) {
      toast({ title: "Error", description: "Could not fetch data", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUserData();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const refreshBalance = () => {
    fetchUserData();
    setShowSend(false);
    setShowTopUp(false);
    setShowFriends(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-card border-b sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Wallet className="h-6 w-6 text-primary" />
            <span className="font-bold text-xl">Wallet</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="space-y-6">
          <Card className="bg-gradient-to-br from-primary to-primary/80 text-primary-foreground">
            <CardContent className="pt-6">
              <p className="text-sm opacity-90 mb-2">Total Balance</p>
              <h2 className="text-4xl font-bold mb-4">₹{userData?.balance || 0}</h2>
              <p className="text-sm opacity-90">{userData?.name}</p>
            </CardContent>
          </Card>

          <div className="grid grid-cols-4 gap-4">
            <Button
              variant="outline"
              className="h-24 flex flex-col gap-2"
              onClick={() => {
                if (canTopUp) {
                  setShowTopUp(true);
                  setShowSend(false);
                  setShowHistory(false);
                  setShowFriends(false);
                } else {
                  toast({
                    title: "Top-up unavailable",
                    description: "Top-up is only available when your balance is ₹0",
                    variant: "destructive"
                  });
                }
              }}
              disabled={!canTopUp}
            >
              <Plus className="h-6 w-6" />
              <span className="text-sm">Top Up</span>
            </Button>
            <Button
              variant="outline"
              className="h-24 flex flex-col gap-2"
              onClick={() => {
                setShowSend(true);
                setShowTopUp(false);
                setShowHistory(false);
                setShowFriends(false);
              }}
            >
              <ArrowUpRight className="h-6 w-6" />
              <span className="text-sm">Send</span>
            </Button>
            <Button
              variant="outline"
              className="h-24 flex flex-col gap-2"
              onClick={() => {
                setShowFriends(true);
                setShowSend(false);
                setShowTopUp(false);
                setShowHistory(false);
              }}
            >
              <Users className="h-6 w-6" />
              <span className="text-sm">Friends</span>
            </Button>
            <Button
              variant="outline"
              className="h-24 flex flex-col gap-2"
              onClick={() => {
                setShowHistory(true);
                setShowSend(false);
                setShowTopUp(false);
                setShowFriends(false);
              }}
            >
              <History className="h-6 w-6" />
              <span className="text-sm">History</span>
            </Button>
          </div>

          {showTopUp && <TopUpForm onSuccess={refreshBalance} currentBalance={userData?.balance || 0} />}
          {showSend && <SendMoneyForm onSuccess={refreshBalance} />}
          {showFriends && <FriendsSection onSuccess={refreshBalance} />}
          {showHistory && <TransactionHistory />}
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
