import { supabase } from "@/integrations/supabase/client";

export interface ProductItem {
  product_id: string;
  quantity: number;
}

export interface DenominationInput {
  denomination_value: number;
  count: number;
}

export interface BillResult {
  id: string;
  customer_email: string;
  items: {
    product_id: string;
    name: string;
    quantity: number;
    price_per_unit: number;
    tax_percentage: number;
    subtotal: number;
    tax_amount: number;
    total: number;
  }[];
  total_amount: number;
  paid_amount: number;
  balance_amount: number;
  balance_denominations: { value: number; count: number }[];
  created_at: string;
}

export async function fetchProducts() {
  const { data, error } = await supabase.from("products").select("*").order("product_id");
  if (error) throw error;
  return data;
}

export async function fetchDenominations() {
  const { data, error } = await supabase.from("denominations").select("*").order("denomination_value", { ascending: false });
  if (error) throw error;
  return data;
}

export async function generateBill(
  customerEmail: string,
  items: ProductItem[],
  paidAmount: number
): Promise<BillResult> {
  // Fetch products
  const productIds = items.map((i) => i.product_id);
  const { data: products, error: pErr } = await supabase
    .from("products")
    .select("*")
    .in("product_id", productIds);
  if (pErr) throw pErr;

  const productMap = new Map(products!.map((p) => [p.product_id, p]));

  // Validate stock & calculate
  const billItems = items.map((item) => {
    const product = productMap.get(item.product_id);
    if (!product) throw new Error(`Product ${item.product_id} not found`);
    if (product.available_stock < item.quantity)
      throw new Error(`Insufficient stock for ${product.name}. Available: ${product.available_stock}`);

    const total = Math.round(Number(product.price_per_unit) * item.quantity * 100) / 100;

    return {
      product_id: item.product_id,
      name: product.name,
      quantity: item.quantity,
      price_per_unit: Number(product.price_per_unit),
      tax_percentage: 0,
      subtotal: total,
      tax_amount: 0,
      total,
    };
  });

  const totalAmount = Math.round(billItems.reduce((s, i) => s + i.total, 0) * 100) / 100;
  const balanceAmount = Math.round((paidAmount - totalAmount) * 100) / 100;

  if (balanceAmount < 0) throw new Error(`Insufficient payment. Total: ₹${totalAmount}, Paid: ₹${paidAmount}`);

  // Calculate balance denominations
  const { data: denoms } = await supabase
    .from("denominations")
    .select("*")
    .order("denomination_value", { ascending: false });

  let remaining = balanceAmount;
  const balanceDenominations: { value: number; count: number }[] = [];
  const denomUpdates: { id: string; new_count: number }[] = [];

  for (const d of denoms || []) {
    if (remaining <= 0) break;
    const value = Number(d.denomination_value);
    const maxNeeded = Math.floor(remaining / value);
    const used = Math.min(maxNeeded, d.available_count);
    if (used > 0) {
      balanceDenominations.push({ value, count: used });
      denomUpdates.push({ id: d.id, new_count: d.available_count - used });
      remaining = Math.round((remaining - value * used) * 100) / 100;
    }
  }

  if (remaining > 0) throw new Error(`Cannot provide exact change. Short by ₹${remaining}`);

  // Save bill
  const { data: bill, error: bErr } = await supabase
    .from("bills")
    .insert({
      customer_email: customerEmail,
      total_amount: totalAmount,
      paid_amount: paidAmount,
      balance_amount: balanceAmount,
      balance_denominations: balanceDenominations,
    })
    .select()
    .single();
  if (bErr) throw bErr;

  // Save bill items
  const { error: biErr } = await supabase.from("bill_items").insert(
    billItems.map((bi) => ({
      bill_id: bill.id,
      product_id: bi.product_id,
      quantity: bi.quantity,
      price_per_unit: bi.price_per_unit,
      tax_percentage: bi.tax_percentage,
      subtotal: bi.subtotal,
      tax_amount: bi.tax_amount,
      total: bi.total,
    }))
  );
  if (biErr) throw biErr;

  // Update product stock
  for (const item of items) {
    const product = productMap.get(item.product_id)!;
    await supabase
      .from("products")
      .update({ available_stock: product.available_stock - item.quantity })
      .eq("product_id", item.product_id);
  }

  // Update denomination counts
  for (const du of denomUpdates) {
    await supabase.from("denominations").update({ available_count: du.new_count }).eq("id", du.id);
  }

  return {
    id: bill.id,
    customer_email: customerEmail,
    items: billItems,
    total_amount: totalAmount,
    paid_amount: paidAmount,
    balance_amount: balanceAmount,
    balance_denominations: balanceDenominations,
    created_at: bill.created_at,
  };
}

export async function fetchBillsByEmail(email: string) {
  const { data, error } = await supabase
    .from("bills")
    .select("*")
    .eq("customer_email", email)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function fetchBillDetails(billId: string): Promise<BillResult> {
  const { data: bill, error: bErr } = await supabase
    .from("bills")
    .select("*")
    .eq("id", billId)
    .single();
  if (bErr) throw bErr;

  const { data: items, error: iErr } = await supabase
    .from("bill_items")
    .select("*, products(name)")
    .eq("bill_id", billId);
  if (iErr) throw iErr;

  return {
    id: bill.id,
    customer_email: bill.customer_email,
    items: items.map((i: any) => ({
      product_id: i.product_id,
      name: i.products?.name || i.product_id,
      quantity: i.quantity,
      price_per_unit: Number(i.price_per_unit),
      tax_percentage: Number(i.tax_percentage),
      subtotal: Number(i.subtotal),
      tax_amount: Number(i.tax_amount),
      total: Number(i.total),
    })),
    total_amount: Number(bill.total_amount),
    paid_amount: Number(bill.paid_amount),
    balance_amount: Number(bill.balance_amount),
    balance_denominations: (bill.balance_denominations as any) || [],
    created_at: bill.created_at,
  };
}
