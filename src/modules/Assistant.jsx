import { useState } from "react";
import { supabase } from "../lib/supabase";

const box = { padding: 8, margin: 4, border: "1px solid #cbd5e1", borderRadius: 6 };
const sum = (a, k) => a.reduce((t, x) => t + (Number(x[k]) || 0), 0);
const startOfDay = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const startOfMonth = () => { const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); return d; };

const quick = ["Aaj ki bikri", "Low stock", "Is mahine ka munafa", "Top products", "Kitne customers hain", "Is mahine ke kharche"];

async function answer(q) {
  const t = q.toLowerCase();
  if (t.includes("aaj") || t.includes("today")) {
    const { data, error } = await supabase.from("sales").select("total").gte("created_at", startOfDay().toISOString());
    if (error) return "Error: " + error.message;
    return `Aaj ${data.length} bill bane aur kul bikri ₹${sum(data, "total")} hui.`;
  }
  if (t.includes("low") || t.includes("kam stock") || t.includes("stock")) {
    const { data, error } = await supabase.from("products").select("name,stock").lte("stock", 5).order("stock");
    if (error) return "Error: " + error.message;
    if (!data.length) return "Kisi product ka stock 5 se kam nahi hai. Sab theek hai.";
    return "Kam stock wale products:\n" + data.map((p) => `• ${p.name}: ${p.stock || 0}`).join("\n");
  }
  if (t.includes("munafa") || t.includes("profit")) {
    const from = startOfMonth().toISOString();
    const s = await supabase.from("sales").select("id,total").gte("created_at", from);
    const e = await supabase.from("expenses").select("amount").gte("created_at", from);
    if (s.error) return "Error: " + s.error.message;
    const ids = (s.data || []).map((x) => x.id);
    let cost = 0;
    if (ids.length) {
      const si = await supabase.from("sale_items").select("product_id,quantity").in("sale_id", ids);
      const pr = await supabase.from("products").select("id,purchase_price");
      const pm = {}; (pr.data || []).forEach((p) => { pm[p.id] = Number(p.purchase_price) || 0; });
      (si.data || []).forEach((i) => { cost += (pm[i.product_id] || 0) * i.quantity; });
    }
    const sales = sum(s.data || [], "total");
    const exp = sum(e.data || [], "amount");
    return `Is mahine: bikri ₹${sales}, maal ki lagat ₹${cost}, kharche ₹${exp}. Munafa ₹${sales - cost - exp}.`;
  }
  if (t.includes("top") || t.includes("best") || t.includes("zyada")) {
    const d = new Date(); d.setDate(d.getDate() - 30);
    const s = await supabase.from("sales").select("id").gte("created_at", d.toISOString());
    const ids = (s.data || []).map((x) => x.id);
    if (!ids.length) return "Pichhle 30 din mein koi bikri nahi hui.";
    const si = await supabase.from("sale_items").select("product_id,quantity,subtotal").in("sale_id", ids);
    const pr = await supabase.from("products").select("id,name");
    const nm = {}; (pr.data || []).forEach((p) => { nm[p.id] = p.name; });
    const agg = {};
    (si.data || []).forEach((i) => {
      const n = nm[i.product_id] || "Hata hua product";
      agg[n] = agg[n] || { q: 0, a: 0 }; agg[n].q += i.quantity; agg[n].a += Number(i.subtotal) || 0;
    });
    const top = Object.entries(agg).sort((x, y) => y[1].a - x[1].a).slice(0, 5);
    return "Pichhle 30 din ke top products:\n" + top.map(([n, v]) => `• ${n}: ${v.q} bika, ₹${v.a}`).join("\n");
  }
  if (t.includes("customer")) {
    const { count, error } = await supabase.from("customers").select("id", { count: "exact", head: true });
    if (error) return "Error: " + error.message;
    return `Aapke ${count || 0} customers hain.`;
  }
  if (t.includes("kharch") || t.includes("expense")) {
    const { data, error } = await supabase.from("expenses").select("amount").gte("created_at", startOfMonth().toISOString());
    if (error) return "Error: " + error.message;
    return `Is mahine ${data.length} kharche hue, kul ₹${sum(data, "amount")}.`;
  }
  if (t.includes("product")) {
    const { count, error } = await supabase.from("products").select("id", { count: "exact", head: true });
    if (error) return "Error: " + error.message;
    return `Aapke paas ${count || 0} products hain.`;
  }
  return "Main yeh poochh sakta hoon: aaj ki bikri, low stock, is mahine ka munafa, top products, customers, kharche.";
}

export default function Assistant() {
  const [log, setLog] = useState([{ who: "bot", text: "Namaste! Dukaan ke baare mein poochhein, jaise 'Aaj ki bikri'." }]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);

  async function ask(text) {
    const question = (text ?? q).trim();
    if (!question || busy) return;
    setBusy(true); setQ("");
    setLog((l) => [...l, { who: "me", text: question }]);
    let a;
    try { a = await answer(question); } catch (e) { a = "Error: " + e.message; }
    setLog((l) => [...l, { who: "bot", text: a }]);
    setBusy(false);
  }

  return (
    <div style={{ padding: 16 }}>
      <h2>AI Assistant</h2>
      <div style={{ marginBottom: 8 }}>
        {quick.map((x) => <button key={x} style={box} onClick={() => ask(x)}>{x}</button>)}
      </div>
      <div style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: 12, minHeight: 200, maxHeight: 360, overflowY: "auto", background: "#fff" }}>
        {log.map((m, i) => (
          <div key={i} style={{ textAlign: m.who === "me" ? "right" : "left", margin: "8px 0", whiteSpace: "pre-line" }}>
            <span style={{ display: "inline-block", padding: "8px 12px", borderRadius: 10, background: m.who === "me" ? "#dcfce7" : "#f1f5f9" }}>{m.text}</span>
          </div>
        ))}
        {busy && <p>Soch raha hoon...</p>}
      </div>
      <div style={{ display: "flex", marginTop: 8 }}>
        <input style={{ ...box, flex: 1 }} placeholder="Apna sawal likhein" value={q}
          onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && ask()} />
        <button style={box} onClick={() => ask()} disabled={busy}>Bhejein</button>
      </div>
    </div>
  );
}
