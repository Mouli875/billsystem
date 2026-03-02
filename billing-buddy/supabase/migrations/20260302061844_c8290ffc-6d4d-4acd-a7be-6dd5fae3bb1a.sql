
-- Products table
CREATE TABLE public.products (
  product_id TEXT NOT NULL PRIMARY KEY,
  name TEXT NOT NULL,
  available_stock INTEGER NOT NULL DEFAULT 0,
  price_per_unit NUMERIC(10,2) NOT NULL,
  tax_percentage NUMERIC(5,2) NOT NULL DEFAULT 0
);

-- Denominations table
CREATE TABLE public.denominations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  denomination_value NUMERIC(10,2) NOT NULL UNIQUE,
  available_count INTEGER NOT NULL DEFAULT 0
);

-- Bills table
CREATE TABLE public.bills (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_email TEXT NOT NULL,
  total_amount NUMERIC(10,2) NOT NULL,
  paid_amount NUMERIC(10,2) NOT NULL,
  balance_amount NUMERIC(10,2) NOT NULL,
  balance_denominations JSONB DEFAULT '[]',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Bill items table
CREATE TABLE public.bill_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  bill_id UUID NOT NULL REFERENCES public.bills(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES public.products(product_id),
  quantity INTEGER NOT NULL,
  price_per_unit NUMERIC(10,2) NOT NULL,
  tax_percentage NUMERIC(5,2) NOT NULL,
  subtotal NUMERIC(10,2) NOT NULL,
  tax_amount NUMERIC(10,2) NOT NULL,
  total NUMERIC(10,2) NOT NULL
);

-- Enable RLS
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.denominations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bill_items ENABLE ROW LEVEL SECURITY;

-- Public read/write policies (billing system used by staff, no auth needed)
CREATE POLICY "Allow public read on products" ON public.products FOR SELECT USING (true);
CREATE POLICY "Allow public update on products" ON public.products FOR UPDATE USING (true);

CREATE POLICY "Allow public read on denominations" ON public.denominations FOR SELECT USING (true);
CREATE POLICY "Allow public update on denominations" ON public.denominations FOR UPDATE USING (true);

CREATE POLICY "Allow public read on bills" ON public.bills FOR SELECT USING (true);
CREATE POLICY "Allow public insert on bills" ON public.bills FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public read on bill_items" ON public.bill_items FOR SELECT USING (true);
CREATE POLICY "Allow public insert on bill_items" ON public.bill_items FOR INSERT WITH CHECK (true);

-- Seed products
INSERT INTO public.products (product_id, name, available_stock, price_per_unit, tax_percentage) VALUES
  ('P001', 'Notebook', 100, 45.00, 12.00),
  ('P002', 'Pen Set', 200, 15.00, 5.00),
  ('P003', 'Backpack', 50, 350.00, 18.00),
  ('P004', 'Water Bottle', 150, 120.00, 12.00),
  ('P005', 'Desk Lamp', 30, 550.00, 18.00),
  ('P006', 'USB Cable', 300, 80.00, 5.00),
  ('P007', 'Mouse Pad', 120, 60.00, 12.00),
  ('P008', 'Headphones', 40, 1200.00, 18.00);

-- Seed denominations
INSERT INTO public.denominations (denomination_value, available_count) VALUES
  (2000, 50),
  (500, 100),
  (200, 150),
  (100, 200),
  (50, 300),
  (20, 500),
  (10, 500),
  (5, 500),
  (2, 500),
  (1, 1000);
