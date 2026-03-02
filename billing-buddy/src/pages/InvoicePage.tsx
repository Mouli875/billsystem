import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Receipt, Download } from "lucide-react";
import { fetchBillDetails, type BillResult } from "@/lib/billing";
import { format } from "date-fns";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { useRef } from "react";

export default function InvoicePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [bill, setBill] = useState<BillResult | null>(null);
  const [error, setError] = useState("");
  const invoiceRef = useRef<HTMLDivElement>(null);

  const handleDownloadPDF = async () => {
    if (!invoiceRef.current) return;
    const canvas = await html2canvas(invoiceRef.current, { scale: 2, useCORS: true });
    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF("p", "mm", "a4");
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
    pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
    pdf.save(`invoice-${bill?.id?.slice(0, 8)}.pdf`);
  };

  useEffect(() => {
    if (!id) return;
    fetchBillDetails(id).then(setBill).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <div className="flex min-h-screen items-center justify-center text-destructive">{error}</div>;
  if (!bill) return <div className="flex min-h-screen items-center justify-center text-muted-foreground">Loading…</div>;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto flex items-center gap-3 px-6 py-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <Receipt className="h-6 w-6 text-primary" />
          <h1 className="text-xl font-bold text-foreground">Invoice</h1>
          <div className="ml-auto">
            <Button variant="outline" onClick={handleDownloadPDF}>
              <Download className="mr-2 h-4 w-4" /> Download PDF
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto max-w-2xl px-6 py-8">
        <Card ref={invoiceRef}>
          <CardHeader className="flex flex-row items-start justify-between">
            <div>
              <CardTitle className="text-lg">Invoice</CardTitle>
              <p className="mt-1 font-mono text-xs text-muted-foreground">{bill.id}</p>
            </div>
            <p className="text-sm text-muted-foreground">{format(new Date(bill.created_at), "dd MMM yyyy, hh:mm a")}</p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <p className="text-sm text-muted-foreground">Customer</p>
              <p className="font-medium">{bill.customer_email}</p>
            </div>

            {/* Items table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="pb-2 font-medium">Product</th>
                    <th className="pb-2 text-right font-medium">Qty</th>
                    <th className="pb-2 text-right font-medium">Price</th>
                    <th className="pb-2 text-right font-medium">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {bill.items.map((item, i) => (
                    <tr key={i} className="border-b last:border-0">
                      <td className="py-2">
                        <span className="font-medium">{item.name}</span>
                        <span className="ml-2 font-mono text-xs text-muted-foreground">{item.product_id}</span>
                      </td>
                      <td className="py-2 text-right font-mono">{item.quantity}</td>
                      <td className="py-2 text-right font-mono">₹{item.price_per_unit.toFixed(2)}</td>
                      <td className="py-2 text-right font-mono font-medium">₹{item.total.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Separator />

            {/* Totals */}
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Amount</span>
                <span className="font-mono font-semibold">₹{bill.total_amount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Paid Amount</span>
                <span className="font-mono font-semibold text-accent">₹{bill.paid_amount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-base">
                <span className="font-semibold">Balance (Change)</span>
                <span className="font-mono font-bold text-primary">₹{bill.balance_amount.toFixed(2)}</span>
              </div>
            </div>

            {/* Balance denominations */}
            {bill.balance_denominations.length > 0 && (
              <>
                <Separator />
                <div>
                  <p className="mb-2 text-sm font-semibold text-muted-foreground">Change Denominations</p>
                  <div className="flex flex-wrap gap-2">
                    {bill.balance_denominations.map((d, i) => (
                      <div key={i} className="rounded-md border bg-secondary px-3 py-1.5 font-mono text-sm">
                        ₹{d.value} × {d.count}
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
