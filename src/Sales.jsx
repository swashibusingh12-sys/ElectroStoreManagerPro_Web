import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const box = { padding: 8, margin: 4, border: "1px solid #cbd5e1", borderRadius: 6 };

export default function Sales() {
  const [sales, setSales] = useState([]);
  const [names, setNames] = useState({});
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState(null);
  const [items, setItems] = useState([]);
  const [msg, setMsg] = useState("");

  async function load() {
    const s = await supabase.from("sales").select("*").order("created_at", { ascending: false }).limit(300);
    if (s.error) return setMsg("Load error: " + s.error.message);
    setSales(s.data || []);
    const c = await supabase.from("customers").select("id,name");
    const map = {};
    (c.data || []).forEach((x) => { map[x.id] = x.name; });
    setNames(map);
  }

  useEffect(() => { load(); }, []);

  async function toggle(id) {
    if (openId === id) return setOpenId(null);
    const r = await supabase.from("sale_items").select("*, products(name)").eq("sale_id", id);
    if (r.error) return setMsg("Items error: " + r.error.message);
    setItems(r.data || []);
    setOpenId(id);
  }

  const shown = sales.filter((s) =>
    (s.invoice_number || "").toLowerCase().includes(search.toLowerCase()) ||
    (names[s.customer_id] || "walk-in").toLowerCase().includes(search.toLowerCase())
  );
  const sum = shown.reduce((t, s) => t + (Number(s.total) || 0), 0);

  return (
    <div style={{ padding: 16 }}>
      <h2>Sales</h2>
      <input style={{ ...box, width: "100%", maxWidth: 360 }} placeholder="Invoice ya customer dhoondhein" value={search} onChange={(e) => setSearch(e.target.value)} />
      <p>Bills: {shown.length} | Total bikri: ₹{sum}</p>
      {msg && <p>{msg}</p>}
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr><th>Invoice</th><th>Date</th><th>Customer</th><th>Payment</th><th>Discount</th><th>Total</th><th></th></tr></thead>
          <tbody>
            {shown.map((s) => (
              <>
                <tr key={s.id}>
                  <td>{s.invoice_number}</td>
                  <td>{new Date(s.created_at).toLocaleString()}</td>
                  <td>{names[s.customer_id] || "Walk-in"}</td>
                  <td>{s.payment_method}</td>
                  <td>₹{s.discount || 0}</td>
                  <td>₹{s.total}</td>
                  <td><button onClick={() => toggle(s.id)}>{openId === s.id ? "Band" : "Items"}</button></td>
                </tr>
                {openId === s.id && (
                  <tr key={s.id + "-i"}>
                    <td colSpan="7" style={{ background: "#f1f5f9", padding: 8 }}>
                      {items.map((i) => (
                        <div key={i.id}>{i.products?.name || "Product"} × {i.quantity} @ ₹{i.price} = ₹{i.subtotal}</div>
                      ))}
                    </td>
                  </tr>
                )}
              </>
            ))}
            {shown.length === 0 && <tr><td colSpan="7">Abhi koi bill nahi hai.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
