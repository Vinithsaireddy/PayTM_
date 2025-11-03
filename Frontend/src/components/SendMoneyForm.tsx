import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";

interface SendMoneyFormProps {
  onSuccess: () => void;
}

const SendMoneyForm = ({ onSuccess }: SendMoneyFormProps) => {
  const [toEmail, setToEmail] = useState("");
  const [amount, setAmount] = useState("");
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showPinDialog, setShowPinDialog] = useState(false);
  const { toast } = useToast();

  const handleAmountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!toEmail || !amount || Number(amount) <= 0) {
      toast({ title: "Invalid input", description: "Please enter valid email and amount", variant: "destructive" });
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
      toast({ title: "Invalid PIN", description: "PIN must be 4 digits", variant: "destructive" });
      return;
    }

    setLoading(true);
    const token = localStorage.getItem("token");

    try {
      const response = await fetch("https://paytm-backend-oewh.onrender.com/api/transactions/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ toEmail, amount: Number(amount), pin }),
      });

      const data = await response.json();

      if (response.ok && data.ok) {
        toast({ title: "Success!", description: `Sent ₹${amount} to ${toEmail}` });
        setToEmail("");
        setAmount("");
        setPin("");
        setShowPinDialog(false);
        onSuccess();
      } else {
        toast({ title: "Transfer failed", description: data.message || "Please try again", variant: "destructive" });
      }
    } catch (error) {
      toast({ title: "Error", description: "Could not process transfer", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Send Money</CardTitle>
          <CardDescription>Transfer to another wallet user</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAmountSubmit} className="space-y-4">
            <Input
              type="email"
              placeholder="Recipient Email"
              value={toEmail}
              onChange={(e) => setToEmail(e.target.value)}
              required
            />
            <Input
              type="number"
              placeholder="Amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              min="1"
              required
            />
            <Button type="submit" className="w-full">
              Continue
            </Button>
          </form>
        </CardContent>
      </Card>

      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Transaction</AlertDialogTitle>
            <AlertDialogDescription>
              You are about to send <strong>₹{amount}</strong> to <strong>{toEmail}</strong>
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
            <AlertDialogAction onClick={handleSend} disabled={loading}>
              {loading ? "Processing..." : "Send Money"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default SendMoneyForm;
