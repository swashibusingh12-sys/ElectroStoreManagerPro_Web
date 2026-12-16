import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";

const empty = { name: "", category: "", sku: "", purchase_price: "", selling_price: "", stock: "" };

export default function Products() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) setMsg("Load error: " + error.message);
    else setItems(data || []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function save() {
    setMsg("");
    if (!form.name.trim()) return setMsg("Product ka naam likhein.");
    const row = {
      name: form.name.trim(),
      category: form.category.trim() || null,
      sku: form.sku.trim() || null,
      purchase_price: Number(form.purchase_price) || 0,
      selling_price: Number(form.selling_price) || 0,
      stock: parseInt(form.stock, 10) || 0,
    };
    let error;
    if (editId) {
      ({ error } = await supabase.from("products").update(row).eq("id", editId));
    } else {
      const { data: u } = await supabase.auth.getUser();
      ({ error } = await supabase.from("products").insert({ ...row, user_id: u.user.id }));
    }
    if (error) return setMsg("Save error: " + error.message);
    setForm(empty);
    setEditId(null);
    setMsg("Save ho gaya ✅");
    load();
  }

  function edit(p) {
    setEditId(p.id);
    setForm({
      name: p.name || "",
      category: p.category || "",
      sku: p.sku || "",
      purchase_price: p.purchase_price ?? "",
      selling_price: p.selling_price ?? "",
      stock: p.stock ?? "",
    });
    window.scrollTo(0, 0);
  }

  async function remove(id) {
    if (!window.confirm("Is product ko delete karein?")) return;
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) setMsg("Delete error: " + error.message);
    else load();
  }

  const box = { padding: 8, margin: 4, border: "1px solid #cbd5e1", borderRadius: 6 };

  return (
    <div style={{ padding: 16 }}>
      <h2>Products</h2>
      <div style={{ display: "flex", flexWrap: "wrap" }}>
        <input style={box} name="name" placeholder="Naam *" value={form.name} onChange={change} />
        <input style={box} name="category" placeholder="Category" value={form.category} onChange={change} />
        <input style={box} name="sku" placeholder="SKU" value={form.sku} onChange={change} />
        <input style={box} name="purchase_price" type="number" placeholder="Kharid ka daam" value={form.purchase_price} onChange={change} />
        <input style={box} name="selling_price" type="number" placeholder="Bechne ka daam" value={form.selling_price} onChange={change} />
        <input style={box} name="stock" type="number" placeholder="Stock" value={form.stock} onChange={change} />
      </div>
      <button style={box} onClick={save}>{editId ? "Update karein" : "Product add karein"}</button>
      {editId && <button style={box} onClick={() => { setEditId(null); setForm(empty); }}>Cancel</button>}
      {msg && <p>{msg}</p>}

      {loading ? <p>Loading...</p> : (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", marginTop: 12, borderCollapse: "collapse" }}>
            <thead>
              <tr><th>Naam</th><th>Category</th><th>SKU</th><th>Kharid</th><th>Bechna</th><th>Stock</th><th></th></tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td><td>{p.category}</td><td>{p.sku}</td>
                  <td>₹{p.purchase_price}</td><td>₹{p.selling_price}</td><td>{p.stock}</td>
                  <td>
                    <button onClick={() => edit(p)}>Edit</button>{" "}
                    <button onClick={() => remove(p.id)}>Delete</button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && <tr><td colSpan="7">Abhi koi product nahi hai.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
