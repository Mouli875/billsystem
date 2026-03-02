import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Plus, Trash2, Receipt, History } from "lucide-react";
import { toast } from "sonner";
import { fetchProducts, fetchDenominations, generateBill, type ProductItem } from "@/lib/billing";

export default function BillingPage() {
  const navigate = useNavigate();
  const [customerEmail, setCustomerEmail] = useState("");
  const [items, setItems] = useState<ProductItem[]>([{ product_id: "", quantity: 1 }]);
  const [denomCounts, setDenomCounts] = useState<Record<string, number>>({});
  const [paidAmount, setPaidAmount] = useState<number>(0);
  const [products, setProducts] = useState<any[]>([]);
  const [denominations, setDenominations] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchProducts().then(setProducts).catch(() => toast.error("Failed to load products"));
    fetchDenominations().then((d) => {
      setDenominations(d);
      const counts: Record<string, number> = {};
      d.forEach((den: any) => (counts[den.denomination_value] = 0));
      setDenomCounts(counts);
    }).catch(() => toast.error("Failed to load denominations"));
  }, []);

  const addItem = () => setItems([...items, { product_id: "", quantity: 1 }]);
  const removeItem = (i: number) => setItems(items.filter((_, idx) => idx !== i));
  const updateItem = (i: number, field: keyof ProductItem, value: string | number) =>
    setItems(items.map((item, idx) => (idx === i ? { ...item, [field]: value } : item)));

  const updateDenomCount = (value: string, count: number) => {
    setDenomCounts((prev) => ({ ...prev, [value]: count }));
    const total = Object.entries({ ...denomCounts, [value]: count }).reduce(
      (sum, [v, c]) => sum + Number(v) * c, 0
    );
    setPaidAmount(total);
  };

  const handleGenerateBill = async () => {
    if (!customerEmail) return toast.error("Enter customer email");
    const validItems = items.filter((i) => i.product_id && i.quantity > 0);
    if (validItems.length === 0) return toast.error("Add at least one product");
    if (paidAmount <= 0) return toast.error("Enter payment denominations");

    setLoading(true);
    try {
      const bill = await generateBill(customerEmail, validItems, paidAmount);
      toast.success("Bill generated successfully!");
      navigate(`/invoice/${bill.id}`);
    } catch (err: any) {
      toast.error(err.message || "Failed to generate bill");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <Receipt className="h-6 w-6 text-primary" />
            <h1 className="text-xl font-bold text-foreground">Billing System</h1>
          </div>
          <Button variant="outline" onClick={() => navigate("/history")}>
            <History className="mr-2 h-4 w-4" />
            Purchase History
          </Button>
        </div>
      </header>

      <main className="container mx-auto max-w-3xl px-6 py-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">New Bill</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Customer Email */}
            <div className="space-y-2">
              <Label htmlFor="email">Customer Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="customer@example.com"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
              />
            </div>

            {/* Products */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-base font-semibold">Products</Label>
                <Button variant="outline" size="sm" onClick={addItem}>
                  <Plus className="mr-1 h-4 w-4" /> Add Product
                </Button>
              </div>
              {items.map((item, i) => (
                <div key={i} className="flex items-end gap-3">
                  <div className="flex-1 space-y-1">
                    <Label className="text-xs text-muted-foreground">Product ID</Label>
                    <select
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      value={item.product_id}
                      onChange={(e) => updateItem(i, "product_id", e.target.value)}
                    >
                      <option value="">Select product</option>
                      {products.map((p) => (
                        <option key={p.product_id} value={p.product_id}>
                          {p.product_id} — {p.name} (₹{p.price_per_unit}, stock: {p.available_stock})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="w-24 space-y-1">
                    <Label className="text-xs text-muted-foreground">Qty</Label>
                    <Input
                      type="number"
                      min={1}
                      value={item.quantity}
                      onChange={(e) => updateItem(i, "quantity", parseInt(e.target.value) || 1)}
                    />
                  </div>
                  {items.length > 1 && (
                    <Button variant="ghost" size="icon" onClick={() => removeItem(i)} className="text-destructive">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>

            <Separator />

            {/* Denominations */}
            <div className="space-y-3">
              <Label className="text-base font-semibold">Payment Denominations</Label>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                {denominations.map((d) => (
                  <div key={d.id} className="space-y-1">
                    <Label className="font-mono text-xs text-muted-foreground">₹{d.denomination_value}</Label>
                    <Input
                      type="number"
                      min={0}
                      value={denomCounts[d.denomination_value] || 0}
                      onChange={(e) => updateDenomCount(d.denomination_value, parseInt(e.target.value) || 0)}
                    />
                  </div>
                ))}
              </div>
              <p className="font-mono text-sm text-muted-foreground">
                Paid Amount: <span className="font-semibold text-foreground">₹{paidAmount.toFixed(2)}</span>
              </p>
            </div>

            <Button onClick={handleGenerateBill} disabled={loading} className="w-full" size="lg">
              {loading ? "Generating…" : "Generate Bill"}
            </Button>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
