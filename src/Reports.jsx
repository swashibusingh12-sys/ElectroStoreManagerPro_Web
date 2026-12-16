import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const box = { padding: 8, margin: 4, border: "1px solid #cbd5e1", borderRadius: 6 };
const card = { background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 16, flex: "1 1 160px" };
const iso = (d) => d.toISOString().slice(0, 10);

export default function Reports() {
  const today = new Date();
  const first = new Date(today.getFullYear(), today.getMonth(), 1);
  const [from, setFrom] = useState(iso(first));
  const [to, setTo] = useState(iso(today));
  const [r, setR] = useState(null);
  const [msg, setMsg] = useState("");

  async function run() {
    setMsg("Report ban raha hai...");
    const a = new Date(from + "T00:00:00").toISOString();
    const b = new Date(new Date(to + "T00:00:00").getTime() + 86400000).toISOString();

    const s = await supabase.from("sales").select("id,total,discount,payment_method").gte("created_at", a).lt("created_at", b);
    const pu = await supabase.from("purchases").select("total").gte("created_at", a).lt("created_at", b);
    const ex = await supabase.from("expenses").select("amount").gte("created_at", a).lt("created_at", b);
    if (s.error || pu.error || ex.error) return setMsg("Error: " + (s.error || pu.error || ex.error).message);

    const sales = s.data || [];
    const ids = sales.map((x) => x.id);
    let items = [];
    if (ids.length) {
      const si = await supabase.from("sale_items").select("product_id,quantity,price,subtotal").in("sale_id", ids);
      if (si.error) return setMsg("Error: " + si.error.message);
      items = si.data || [];
    }
    const pr = await supabase.from("products").select("id,name,purchase_price");
    const pmap = {};
    (pr.data || []).forEach((p) => { pmap[p.id] = p; });

    let cost = 0;
    const top = {};
    items.forEach((i) => {
      const p = pmap[i.product_id];
      cost += (Number(p?.purchase_price) || 0) * i.quantity;
      const n = p?.name || "Hata hua product";
      top[n] = top[n] || { qty: 0, amt: 0 };
      top[n].qty += i.quantity;
      top[n].amt += Number(i.subtotal) || 0;
    });

    const sum = (arr, k) => arr.reduce((t, x) => t + (Number(x[k]) || 0), 0);
    const salesTotal = sum(sales, "total");
    const expenses = sum(ex.data || [], "amount");
    const pay = {};
    sales.forEach((x) => { const m = x.payment_method || "Other"; pay[m] = (pay[m] || 0) + (Number(x.total) || 0); });

    setR({
      bills: sales.length,
      salesTotal,
      discount: sum(sales, "discount"),
      purchases: sum(pu.data || [], "total"),
      expenses,
      cost,
      profit: salesTotal - cost - expenses,
      pay,
      top: Object.entries(top).sort((x, y) => y[1].amt - x[1].amt).slice(0, 10),
    });
    setMsg("");
  }

  useEffect(() => { run(); }, []);

  return (
    <div style={{ padding: 16 }}>
      <h2>Reports</h2>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center" }}>
        <label>Se: <input style={box} type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label>Tak: <input style={box} type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        <button style={box} onClick={run}>Report dekhein</button>
      </div>
      {msg && <p>{msg}</p>}
      {r && <>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 12 }}>
          <div style={card}><small>Bills</small><h2>{r.bills}</h2></div>
          <div style={card}><small>Kul bikri</small><h2>₹{r.salesTotal}</h2></div>
          <div style={card}><small>Kul kharid (purchases)</small><h2>₹{r.purchases}</h2></div>
          <div style={card}><small>Kharche</small><h2>₹{r.expenses}</h2></div>
          <div style={card}><small>Munafa (bikri - maal ki lagat - kharche)</small><h2>₹{r.profit}</h2></div>
        </div>
        <p style={{ marginTop: 8 }}>Discount diya: ₹{r.discount} | Bika hua maal ki lagat: ₹{r.cost}</p>

        <h3>Payment ke hisaab se</h3>
        {Object.keys(r.pay).length === 0 ? <p>Koi bikri nahi.</p> :
          <ul>{Object.entries(r.pay).map(([k, v]) => <li key={k}>{k}: ₹{v}</li>)}</ul>}

        <h3>Sabse zyada bikne wale products</h3>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr><th>Product</th><th>Qty</th><th>Bikri</th></tr></thead>
            <tbody>
              {r.top.map(([n, v]) => <tr key={n}><td>{n}</td><td>{v.qty}</td><td>₹{v.amt}</td></tr>)}
              {r.top.length === 0 && <tr><td colSpan="3">Koi data nahi.</td></tr>}
            </tbody>
          </table>
        </div>
      </>}
    </div>
  );
}
