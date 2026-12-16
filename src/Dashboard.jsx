import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const card = { background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 16, minWidth: 160, flex: "1 1 160px" };

export default function Dashboard() {
  const [d, setD] = useState({ today: 0, products: 0, low: 0, customers: 0 });
  const [days, setDays] = useState([]);
  const [lowList, setLowList] = useState([]);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    (async () => {
      const start = new Date(); start.setHours(0, 0, 0, 0);
      const weekStart = new Date(start); weekStart.setDate(weekStart.getDate() - 6);

      const p = await supabase.from("products").select("name,stock");
      const c = await supabase.from("customers").select("id", { count: "exact", head: true });
      const s = await supabase.from("sales").select("total,created_at").gte("created_at", weekStart.toISOString());
      if (p.error || s.error) return setMsg("Data load error: " + (p.error || s.error).message);

      const prods = p.data || [];
      const low = prods.filter((x) => (x.stock || 0) <= 5);
      const sales = s.data || [];
      const todayTotal = sales
        .filter((x) => new Date(x.created_at) >= start)
        .reduce((t, x) => t + (Number(x.total) || 0), 0);

      const arr = [];
      for (let i = 6; i >= 0; i--) {
        const a = new Date(start); a.setDate(a.getDate() - i);
        const b = new Date(a); b.setDate(b.getDate() + 1);
        const t = sales
          .filter((x) => { const dt = new Date(x.created_at); return dt >= a && dt < b; })
          .reduce((sum, x) => sum + (Number(x.total) || 0), 0);
        arr.push({ label: a.toLocaleDateString(undefined, { day: "numeric", month: "short" }), total: t });
      }

      setD({ today: todayTotal, products: prods.length, low: low.length, customers: c.count || 0 });
      setLowList(low.slice(0, 10));
      setDays(arr);
    })();
  }, []);

  const max = Math.max(1, ...days.map((x) => x.total));

  return (
    <div style={{ padding: 16 }}>
      {msg && <p>{msg}</p>}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
        <div style={card}><small>Aaj ki bikri</small><h2>₹{d.today}</h2></div>
        <div style={card}><small>Products</small><h2>{d.products}</h2></div>
        <div style={card}><small>Low stock (5 ya kam)</small><h2>{d.low}</h2></div>
        <div style={card}><small>Customers</small><h2>{d.customers}</h2></div>
      </div>

      <h3 style={{ marginTop: 24 }}>Pichhle 7 din ki bikri</h3>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 180, borderBottom: "1px solid #cbd5e1" }}>
        {days.map((x) => (
          <div key={x.label} style={{ flex: 1, textAlign: "center" }}>
            <small>₹{x.total}</small>
            <div style={{ height: Math.max(2, (x.total / max) * 130), background: "#16a34a", borderRadius: 4 }} />
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        {days.map((x) => <small key={x.label} style={{ flex: 1, textAlign: "center" }}>{x.label}</small>)}
      </div>

      <h3 style={{ marginTop: 24 }}>Low stock wale products</h3>
      {lowList.length === 0 ? <p>Sab products ka stock theek hai.</p> : (
        <ul>{lowList.map((x) => <li key={x.name}>{x.name}: {x.stock || 0} bacha</li>)}</ul>
      )}
    </div>
  );
}
