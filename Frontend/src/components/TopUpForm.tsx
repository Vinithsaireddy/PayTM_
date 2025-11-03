import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { AlertTriangle } from "lucide-react";

interface TopUpFormProps {
  onSuccess: () => void;
  currentBalance: number;
}

const TopUpForm = ({ onSuccess, currentBalance }: TopUpFormProps) => {
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [showWarning, setShowWarning] = useState(false);
  const [pendingAmount, setPendingAmount] = useState(0);
  const [topUpCount, setTopUpCount] = useState(0);
  const [remainingChances, setRemainingChances] = useState(3);
  const { toast } = useToast();

  const quickAmounts = [100, 500, 1000];
  const MAX_TOPUP_AMOUNT = 1000;
  const MAX_TOPUP_TIMES = 3;

  useEffect(() => {
    const userEmail = JSON.parse(localStorage.getItem("user") || "{}").email;
    const key = `topup_count_${userEmail}`;
    const count = parseInt(localStorage.getItem(key) || "0");
    setTopUpCount(count);
    setRemainingChances(MAX_TOPUP_TIMES - count);
  }, []);

  const confirmTopUp = (topUpAmount: number) => {
    if (topUpAmount > MAX_TOPUP_AMOUNT) {
      toast({ 
        title: "Amount exceeds limit", 
        description: `Maximum top-up amount is ₹${MAX_TOPUP_AMOUNT}`, 
        variant: "destructive" 
      });
      return;
    }

    if (topUpCount >= MAX_TOPUP_TIMES) {
      toast({ 
        title: "Top-up limit reached", 
        description: "You have used all your top-up chances", 
        variant: "destructive" 
      });
      return;
    }

    setPendingAmount(topUpAmount);
    setShowWarning(true);
  };

  const handleTopUp = async () => {
    setLoading(true);
    setShowWarning(false);
    const token = localStorage.getItem("token");

    try {
      const response = await fetch("https://paytm-backend-oewh.onrender.com/api/transactions/topup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ amount: pendingAmount }),
      });

      const data = await response.json();

      if (response.ok && data.ok) {
        const userEmail = JSON.parse(localStorage.getItem("user") || "{}").email;
        const key = `topup_count_${userEmail}`;
        const newCount = topUpCount + 1;
        localStorage.setItem(key, newCount.toString());
        setTopUpCount(newCount);
        setRemainingChances(MAX_TOPUP_TIMES - newCount);

        toast({ title: "Success!", description: `Added ₹${pendingAmount} to your wallet` });
        setAmount("");
        onSuccess();
      } else {
        toast({ title: "Top-up failed", description: data.message || "Please try again", variant: "destructive" });
      }
    } catch (error) {
      toast({ title: "Error", description: "Could not process top-up", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amount) {
      confirmTopUp(Number(amount));
    }
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Top Up Wallet</CardTitle>
          <CardDescription>
            Add money to your wallet (Max ₹{MAX_TOPUP_AMOUNT} per top-up)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3 flex items-start gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-500 mt-0.5 flex-shrink-0" />
            <div className="text-sm">
              <p className="font-medium text-amber-900 dark:text-amber-100">
                Limited Top-ups Available
              </p>
              <p className="text-amber-700 dark:text-amber-300 mt-1">
                You have <span className="font-bold">{remainingChances}</span> top-up chance{remainingChances !== 1 ? 's' : ''} remaining. 
                Top-ups are only available when your balance is zero or on first signup.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {quickAmounts.map((amt) => (
              <Button
                key={amt}
                variant="outline"
                onClick={() => confirmTopUp(amt)}
                disabled={loading}
                className="h-16"
              >
                ₹{amt}
              </Button>
            ))}
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              type="number"
              placeholder={`Enter amount (max ₹${MAX_TOPUP_AMOUNT})`}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              min="1"
              max={MAX_TOPUP_AMOUNT}
            />
            <Button type="submit" className="w-full" disabled={loading || !amount}>
              {loading ? "Processing..." : "Add Money"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <AlertDialog open={showWarning} onOpenChange={setShowWarning}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Confirm Top-up
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-3 pt-2">
              <p>You are about to add <span className="font-bold text-foreground">₹{pendingAmount}</span> to your wallet.</p>
              <div className="bg-muted p-3 rounded-md space-y-1 text-sm">
                <p><strong>Remaining chances:</strong> {remainingChances} of {MAX_TOPUP_TIMES}</p>
                <p><strong>After this top-up:</strong> {remainingChances - 1} chance{remainingChances - 1 !== 1 ? 's' : ''} left</p>
              </div>
              <p className="text-xs text-muted-foreground">
                ⚠️ Top-ups are limited and only available when your balance reaches zero or on first signup.
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleTopUp} disabled={loading}>
              {loading ? "Processing..." : "Confirm Top-up"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default TopUpForm;
