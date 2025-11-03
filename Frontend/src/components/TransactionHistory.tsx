import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { ArrowDownLeft, ArrowUpRight, Plus } from "lucide-react";

interface Transaction {
  _id: string;
  type: "send" | "receive" | "topup";
  amount: number;
  createdAt: string;
  from?: string;
  to?: string;
}

const TransactionHistory = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const fetchHistory = async () => {
      const token = localStorage.getItem("token");
      try {
        const response = await fetch("https://paytm-backend-oewh.onrender.com/api/transactions/history", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (response.ok) {
          const data = await response.json();
          setTransactions(data);
        }
      } catch (error) {
        toast({ title: "Error", description: "Could not fetch history", variant: "destructive" });
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  const getIcon = (type: string) => {
    if (type === "send") return <ArrowUpRight className="h-5 w-5 text-destructive" />;
    if (type === "receive") return <ArrowDownLeft className="h-5 w-5 text-success" />;
    return <Plus className="h-5 w-5 text-primary" />;
  };

  const getTypeLabel = (type: string) => {
    if (type === "send") return "Sent";
    if (type === "receive") return "Received";
    return "Top-up";
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <p className="text-muted-foreground">Loading transactions...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Transaction History</CardTitle>
        <CardDescription>Your recent transactions</CardDescription>
      </CardHeader>
      <CardContent>
        {transactions.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">No transactions yet</p>
        ) : (
          <div className="space-y-4">
            {transactions.map((txn) => (
              <div key={txn._id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-full bg-muted">{getIcon(txn.type)}</div>
                  <div>
                    <p className="font-medium">{getTypeLabel(txn.type)}</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(txn.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`font-semibold ${txn.type === "send" ? "text-destructive" : "text-success"}`}>
                    {txn.type === "send" ? "-" : "+"}₹{txn.amount}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default TransactionHistory;
