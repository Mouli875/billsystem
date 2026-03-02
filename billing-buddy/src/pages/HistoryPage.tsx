import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Search, Receipt } from "lucide-react";
import { fetchBillsByEmail } from "@/lib/billing";
import { format } from "date-fns";
import { toast } from "sonner";

export default function HistoryPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [bills, setBills] = useState<any[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSearch = async () => {
    if (!email) return toast.error("Enter an email to search");
    setLoading(true);
    try {
      const data = await fetchBillsByEmail(email);
      setBills(data || []);
      setSearched(true);
    } catch {
      toast.error("Search failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto flex items-center gap-3 px-6 py-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <Receipt className="h-6 w-6 text-primary" />
          <h1 className="text-xl font-bold text-foreground">Purchase History</h1>
        </div>
      </header>

      <main className="container mx-auto max-w-2xl px-6 py-8 space-y-6">
        <div className="flex gap-3">
          <Input
            placeholder="Search by customer email…"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="flex-1"
          />
          <Button onClick={handleSearch} disabled={loading}>
            <Search className="mr-2 h-4 w-4" />
            Search
          </Button>
        </div>

        {searched && bills.length === 0 && (
          <p className="text-center text-muted-foreground">No purchases found for this email.</p>
        )}

        <div className="space-y-3">
          {bills.map((bill) => (
            <Card
              key={bill.id}
              className="cursor-pointer transition-colors hover:bg-secondary/50"
              onClick={() => navigate(`/invoice/${bill.id}`)}
            >
              <CardContent className="flex items-center justify-between px-5 py-4">
                <div>
                  <p className="font-medium">{bill.customer_email}</p>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(bill.created_at), "dd MMM yyyy, hh:mm a")}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono font-semibold">₹{Number(bill.total_amount).toFixed(2)}</p>
                  <p className="text-xs text-muted-foreground">Paid: ₹{Number(bill.paid_amount).toFixed(2)}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    </div>
  );
}
