import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const box = { padding: 8, margin: 4, border: "1px solid #cbd5e1", borderRadius: 6 };

export default function Billing() {
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [cart, setCart] = useState([]);
  const [customerId, setCustomerId] = useState("");
  const [discount, setDiscount] = useState("");
  const [payment, setPayment] = useState("Cash");
  const [search, setSearch] = useState("");
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    const p = await supabase.from("products").select("*").order("name");
    const c = await supabase.from("customers").select("id,name").order("name");
    if (p.error) setMsg("Products load error: " + p.error.message);
    else setProducts(p.data || []);
    if (!c.error) setCustomers(c.data || []);
  }

  useEffect(() => { load(); }, []);

  function addToCart(p) {
    const found = cart.find((i) => i.id === p.id);
    if (found) {
      if (found.qty + 1 > (p.stock || 0)) return setMsg("Stock kam hai: " + p.name);
      setCart(cart.map((i) => (i.id === p.id ? { ...i, qty: i.qty + 1 } : i)));
    } else {
      if ((p.stock || 0) < 1) return setMsg("Stock nahi hai: " + p.name);
      setCart([...cart, { id: p.id, name: p.name, price: Number(p.selling_price) || 0, qty: 1, stock: p.stock || 0 }]);
    }
    setMsg("");
  }

  function setQty(id, v) {
    const q = parseInt(v, 10) || 0;
    setCart(cart.map((i) => (i.id === id ? { ...i, qty: Math.max(1, Math.min(q, i.stock)) } : i)));
  }

  function setPrice(id, v) {
    setCart(cart.map((i) => (i.id === id ? { ...i, price: Number(v) || 0 } : i)));
  }

  const removeItem = (id) => setCart(cart.filter((i) => i.id !== id));
  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const disc = Math.min(Number(discount) || 0, subtotal);
  const total = subtotal - disc;

  async function saveBill() {
    if (cart.length === 0) return setMsg("Pehle product chunein.");
    setSaving(true);
    setMsg("");
    const { data: u } = await supabase.auth.getUser();
    const invoice = "INV-" + Date.now();
    const { data: sale, error } = await supabase
      .from("sales")
      .insert({
        user_id: u.user.id,
        customer_id: customerId || null,
        invoice_number: invoice,
        total,
        discount: disc,
        payment_method: payment,
        status: "paid",
      })
      .select()
      .single();
    if (error) { setSaving(false); return setMsg("Bill save error: " + error.message); }

    const items = cart.map((i) => ({
      sale_id: sale.id,
      product_id: i.id,
      quantity: i.qty,
      price: i.price,
      subtotal: i.price * i.qty,
    }));
    const r1 = await supabase.from("sale_items").insert(items);
    if (r1.error) { setSaving(false); return setMsg("Items save error: " + r1.error.message); }

    for (const i of cart) {
      const { data: cur } = await supabase.from("products").select("stock").eq("id", i.id).single();
      const newStock = Math.max(0, (cur?.stock || 0) - i.qty);
      await supabase.from("products").update({ stock: newStock }).eq("id", i.id);
    }

    setCart([]); setDiscount(""); setCustomerId("");
    setSaving(false);
    setMsg("Bill ban gaya ✅ " + invoice + " | Total ₹" + total);
    load();
  }

  const shown = products.filter((p) =>
    (p.name || "").toLowerCase().includes(search.toLowerCase()) ||
    (p.sku || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ padding: 16 }}>
      <h2>Billing</h2>
      <input style={{ ...box, width: "100%", maxWidth: 360 }} placeholder="Product ya SKU dhoondhein" value={search} onChange={(e) => setSearch(e.target.value)} />
      <div style={{ overflowX: "auto", maxHeight: 220, overflowY: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr><th>Naam</th><th>Daam</th><th>Stock</th><th></th></tr></thead>
          <tbody>
            {shown.map((p) => (
              <tr key={p.id}>
                <td>{p.name}</td><td>₹{p.selling_price}</td><td>{p.stock}</td>
                <td><button onClick={() => addToCart(p)}>Add</button></td>
              </tr>
            ))}
            {shown.length === 0 && <tr><td colSpan="4">Koi product nahi mila.</td></tr>}
          </tbody>
        </table>
      </div>

      <h3 style={{ marginTop: 16 }}>Bill</h3>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr><th>Product</th><th>Daam</th><th>Qty</th><th>Total</th><th></th></tr></thead>
          <tbody>
            {cart.map((i) => (
              <tr key={i.id}>
                <td>{i.name}</td>
                <td><input style={{ ...box, width: 80 }} type="number" value={i.price} onChange={(e) => setPrice(i.id, e.target.value)} /></td>
                <td><input style={{ ...box, width: 60 }} type="number" value={i.qty} onChange={(e) => setQty(i.id, e.target.value)} /></td>
                <td>₹{i.price * i.qty}</td>
                <td><button onClick={() => removeItem(i.id)}>X</button></td>
              </tr>
            ))}
            {cart.length === 0 && <tr><td colSpan="5">Bill khali hai.</td></tr>}
          </tbody>
        </table>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", marginTop: 8 }}>
        <select style={box} value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
          <option value="">Walk-in customer</option>
          {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select style={box} value={payment} onChange={(e) => setPayment(e.target.value)}>
          <option>Cash</option><option>UPI</option><option>Card</option><option>Udhaar</option>
        </select>
        <input style={{ ...box, width: 120 }} type="number" placeholder="Discount ₹" value={discount} onChange={(e) => setDiscount(e.target.value)} />
      </div>

      <p>Subtotal: ₹{subtotal} | Discount: ₹{disc}</p>
      <h3>Total: ₹{total}</h3>
      <button style={box} onClick={saveBill} disabled={saving}>{saving ? "Save ho raha hai..." : "Bill save karein"}</button>
      {msg && <p>{msg}</p>}
    </div>
  );
}
