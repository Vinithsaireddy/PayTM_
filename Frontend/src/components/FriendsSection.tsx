import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { User, Send } from "lucide-react";

interface Friend {
  email: string;
  name: string;
  transactionCount: number;
}

interface FriendsSectionProps {
  onSuccess: () => void;
}

const FriendsSection = ({ onSuccess }: FriendsSectionProps) => {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFriend, setSelectedFriend] = useState<Friend | null>(null);
  const [amount, setAmount] = useState("");
  const [pin, setPin] = useState("");
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showPinDialog, setShowPinDialog] = useState(false);
  const [sending, setSending] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchFriends();
  }, []);

  const fetchFriends = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    try {
      const response = await fetch("https://paytm-backend-oewh.onrender.com/api/transactions/history", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) throw new Error("Failed to fetch transactions");

      const transactions = await response.json();

      const friendMap = new Map<string, Friend>();

      transactions.forEach((txn: any) => {
        let otherEmail = null;
        let otherName = null;

        // Add both senders and receivers as friends
        if (txn.type === "send" && txn.toEmail) {
          otherEmail = txn.toEmail;
          otherName = txn.toName || txn.toEmail;
        } else if (txn.type === "receive" && txn.fromEmail) {
          otherEmail = txn.fromEmail;
          otherName = txn.fromName || txn.fromEmail;
        }

        if (otherEmail) {
          if (!friendMap.has(otherEmail)) {
            friendMap.set(otherEmail, {
              email: otherEmail,
              name: otherName,
              transactionCount: 1,
            });
          } else {
            const existing = friendMap.get(otherEmail)!;
            existing.transactionCount++;
            friendMap.set(otherEmail, existing);
          }
        }
      });

      setFriends(Array.from(friendMap.values()));
    } catch (error) {
      console.error("Error fetching friends:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectFriend = (friend: Friend) => {
    setSelectedFriend(friend);
    setAmount("");
    setPin("");
  };

  const handleAmountSubmit = () => {
    if (!amount || Number(amount) <= 0) {
      toast({
        title: "Invalid amount",
        description: "Please enter a valid amount",
        variant: "destructive",
      });
      return;
    }
    setShowConfirmDialog(true);
  };

  const handleConfirm = () => {
    setShowConfirmDialog(false);
    setShowPinDialog(true);
  };

  const handleSend = async () => {
    if (pin.length !== 4 || !/^\d+$/.test(pin)) {
      toast({
        title: "Invalid PIN",
        description: "PIN must be 4 digits",
        variant: "destructive",
      });
      return;
    }

    setSending(true);
    const token = localStorage.getItem("token");

    try {
      const response = await fetch("https://paytm-backend-oewh.onrender.com/api/transactions/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          toEmail: selectedFriend?.email,
          amount: Number(amount),
          pin,
        }),
      });

      const data = await response.json();

      if (response.ok && data.ok) {
        toast({
          title: "Success!",
          description: `Sent ₹${amount} to ${selectedFriend?.name}`,
        });
        setShowPinDialog(false);
        setSelectedFriend(null);
        setAmount("");
        setPin("");
        onSuccess();
        fetchFriends(); // refresh after successful transaction
      } else {
        toast({
          title: "Transfer failed",
          description: data.message || "Please try again",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Could not process transfer",
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="pt-6">Loading friends...</CardContent>
      </Card>
    );
  }

  if (friends.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Friends</CardTitle>
          <CardDescription>
            Send or receive money to start building your friend list
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            No friends yet. Send or receive money to add them here!
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Friends</CardTitle>
          <CardDescription>Quick send to your contacts</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {friends.map((friend) => (
              <div
                key={friend.email}
                className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-accent cursor-pointer transition-colors"
                onClick={() => handleSelectFriend(friend)}
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-full bg-primary/10">
                    <User className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">{friend.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {friend.email} • {friend.transactionCount} transactions
                    </p>
                  </div>
                </div>
                <Send className="h-4 w-4 text-muted-foreground" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {selectedFriend && !showConfirmDialog && !showPinDialog && (
        <Card>
          <CardHeader>
            <CardTitle>Send to {selectedFriend.name}</CardTitle>
            <CardDescription>{selectedFriend.email}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              type="number"
              placeholder="Enter amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              min="1"
            />
            <Button onClick={handleAmountSubmit} className="w-full">
              Continue
            </Button>
          </CardContent>
        </Card>
      )}

      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Transaction</AlertDialogTitle>
            <AlertDialogDescription>
              You are about to send <strong>₹{amount}</strong> to{" "}
              <strong>{selectedFriend?.name}</strong> ({selectedFriend?.email})
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirm}>Confirm</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={showPinDialog} onOpenChange={setShowPinDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Enter PIN</AlertDialogTitle>
            <AlertDialogDescription>
              Enter your 4-digit PIN to complete the transaction
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-4">
            <Input
              type="password"
              placeholder="Enter 4-Digit PIN"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              maxLength={4}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setPin("")}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleSend} disabled={sending}>
              {sending ? "Processing..." : "Send Money"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default FriendsSection;
