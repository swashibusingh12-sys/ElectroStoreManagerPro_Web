import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const empty = { title: "", category: "", amount: "", notes: "" };
const box = { padding: 8, margin: 4, border: "1px solid #cbd5e1", borderRadius: 6 };

export default function Expenses() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [msg, setMsg] = useState("");

  async function load() {
    const { data, error } = await supabase.from("expenses").select("*").order("created_at", { ascending: false });
    if (error) setMsg("Load error: " + error.message);
    else setItems(data || []);
  }

  useEffect(() => { load(); }, []);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function save() {
    setMsg("");
    if (!form.title.trim()) return setMsg("Kharche ka naam likhein.");
    const row = {
      title: form.title.trim(),
      category: form.category.trim() || null,
      amount: Number(form.amount) || 0,
      notes: form.notes.trim() || null,
    };
    let error;
    if (editId) {
      ({ error } = await supabase.from("expenses").update(row).eq("id", editId));
    } else {
      const { data: u } = await supabase.auth.getUser();
      ({ error } = await supabase.from("expenses").insert({ ...row, user_id: u.user.id }));
    }
    if (error) return setMsg("Save error: " + error.message);
    setForm(empty); setEditId(null); setMsg("Save ho gaya ✅"); load();
  }

  function edit(x) {
    setEditId(x.id);
    setForm({ title: x.title || "", category: x.category || "", amount: x.amount ?? "", notes: x.notes || "" });
  }

  async function remove(id) {
    if (!window.confirm("Delete karein?")) return;
    const { error } = await supabase.from("expenses").delete().eq("id", id);
    if (error) setMsg("Delete error: " + error.message);
    else load();
  }

  const total = items.reduce((s, x) => s + (Number(x.amount) || 0), 0);

  return (
    <div style={{ padding: 16 }}>
      <h2>Expenses</h2>
      <div style={{ display: "flex", flexWrap: "wrap" }}>
        <input style={box} name="title" placeholder="Kharcha (jaise Bijli bill) *" value={form.title} onChange={change} />
        <input style={box} name="category" placeholder="Category (Rent, Salary...)" value={form.category} onChange={change} />
        <input style={box} name="amount" type="number" placeholder="Amount ₹" value={form.amount} onChange={change} />
        <input style={box} name="notes" placeholder="Notes" value={form.notes} onChange={change} />
      </div>
      <button style={box} onClick={save}>{editId ? "Update karein" : "Kharcha add karein"}</button>
      {editId && <button style={box} onClick={() => { setEditId(null); setForm(empty); }}>Cancel</button>}
      {msg && <p>{msg}</p>}
      <h3>Kul kharcha: ₹{total}</h3>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr><th>Date</th><th>Kharcha</th><th>Category</th><th>Amount</th><th>Notes</th><th></th></tr></thead>
          <tbody>
            {items.map((x) => (
              <tr key={x.id}>
                <td>{new Date(x.created_at).toLocaleDateString()}</td>
                <td>{x.title}</td><td>{x.category}</td><td>₹{x.amount}</td><td>{x.notes}</td>
                <td><button onClick={() => edit(x)}>Edit</button>{" "}<button onClick={() => remove(x.id)}>Delete</button></td>
              </tr>
            ))}
            {items.length === 0 && <tr><td colSpan="6">Abhi koi kharcha nahi hai.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
