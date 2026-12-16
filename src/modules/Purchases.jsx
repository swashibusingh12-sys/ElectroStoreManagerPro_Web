import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const box = { padding: 8, margin: 4, border: "1px solid #cbd5e1", borderRadius: 6 };

export default function Purchases() {
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [list, setList] = useState([]);
  const [cart, setCart] = useState([]);
  const [supplierId, setSupplierId] = useState("");
  const [invoice, setInvoice] = useState("");
  const [search, setSearch] = useState("");
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    const p = await supabase.from("products").select("*").order("name");
    const s = await supabase.from("suppliers").select("id,name").order("name");
    const l = await supabase.from("purchases").select("*").order("created_at", { ascending: false }).limit(100);
    if (p.error) setMsg("Load error: " + p.error.message);
    setProducts(p.data || []);
    setSuppliers(s.data || []);
    setList(l.data || []);
  }

  useEffect(() => { load(); }, []);

  function add(p) {
    if (cart.find((i) => i.id === p.id)) return;
    setCart([...cart, { id: p.id, name: p.name, price: Number(p.purchase_price) || 0, qty: 1 }]);
  }
  const upd = (id, k, v) => setCart(cart.map((i) => (i.id === id ? { ...i, [k]: Number(v) || 0 } : i)));
  const remove = (id) => setCart(cart.filter((i) => i.id !== id));
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const supName = (id) => suppliers.find((s) => s.id === id)?.name || "-";

  async function save() {
    if (cart.length === 0) return setMsg("Pehle product chunein.");
    if (cart.some((i) => i.qty < 1)) return setMsg("Quantity kam se kam 1 rakhein.");
    setSaving(true); setMsg("");
    const { data: u } = await supabase.auth.getUser();
    const { data: pur, error } = await supabase.from("purchases").insert({
      user_id: u.user.id,
      supplier_id: supplierId || null,
      invoice_number: invoice.trim() || null,
      total,
    }).select().single();
    if (error) { setSaving(false); return setMsg("Save error: " + error.message); }

    const rows = cart.map((i) => ({
      purchase_id: pur.id, product_id: i.id, quantity: i.qty, price: i.price, subtotal: i.price * i.qty,
    }));
    const r = await supabase.from("purchase_items").insert(rows);
    if (r.error) { setSaving(false); return setMsg("Items error: " + r.error.message); }

    for (const i of cart) {
      const { data: cur } = await supabase.from("products").select("stock").eq("id", i.id).single();
      await supabase.from("products").update({
        stock: (cur?.stock || 0) + i.qty,
        purchase_price: i.price,
      }).eq("id", i.id);
    }
    setCart([]); setInvoice(""); setSupplierId(""); setSaving(false);
    setMsg("Purchase save ho gayi ✅ Stock badh gaya.");
    load();
  }

  const shown = products.filter((p) => (p.name || "").toLowerCase().includes(search.toLowerCase()));

  return (
    <div style={{ padding: 16 }}>
      <h2>Purchases</h2>
      <input style={{ ...box, width: "100%", maxWidth: 360 }} placeholder="Product dhoondhein" value={search} onChange={(e) => setSearch(e.target.value)} />
      <div style={{ overflowX: "auto", maxHeight: 200, overflowY: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr><th>Naam</th><th>Stock</th><th>Kharid daam</th><th></th></tr></thead>
          <tbody>
            {shown.map((p) => (
              <tr key={p.id}><td>{p.name}</td><td>{p.stock}</td><td>₹{p.purchase_price}</td>
                <td><button onClick={() => add(p)}>Add</button></td></tr>
            ))}
            {shown.length === 0 && <tr><td colSpan="4">Koi product nahi mila.</td></tr>}
          </tbody>
        </table>
      </div>

      <h3 style={{ marginTop: 16 }}>Maal aaya</h3>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr><th>Product</th><th>Kharid daam</th><th>Qty</th><th>Total</th><th></th></tr></thead>
          <tbody>
            {cart.map((i) => (
              <tr key={i.id}>
                <td>{i.name}</td>
                <td><input style={{ ...box, width: 80 }} type="number" value={i.price} onChange={(e) => upd(i.id, "price", e.target.value)} /></td>
                <td><input style={{ ...box, width: 60 }} type="number" value={i.qty} onChange={(e) => upd(i.id, "qty", e.target.value)} /></td>
                <td>₹{i.price * i.qty}</td>
                <td><button onClick={() => remove(i.id)}>X</button></td>
              </tr>
            ))}
            {cart.length === 0 && <tr><td colSpan="5">Koi product nahi jodha.</td></tr>}
          </tbody>
        </table>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", marginTop: 8 }}>
        <select style={box} value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
          <option value="">Supplier chunein</option>
          {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <input style={box} placeholder="Invoice number" value={invoice} onChange={(e) => setInvoice(e.target.value)} />
      </div>
      <h3>Total: ₹{total}</h3>
      <button style={box} onClick={save} disabled={saving}>{saving ? "Save ho raha hai..." : "Purchase save karein"}</button>
      {msg && <p>{msg}</p>}

      <h3 style={{ marginTop: 20 }}>Pichhli purchases</h3>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr><th>Date</th><th>Supplier</th><th>Invoice</th><th>Total</th></tr></thead>
          <tbody>
            {list.map((p) => (
              <tr key={p.id}>
                <td>{new Date(p.created_at).toLocaleDateString()}</td>
                <td>{supName(p.supplier_id)}</td><td>{p.invoice_number}</td><td>₹{p.total}</td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan="4">Abhi koi purchase nahi hai.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
