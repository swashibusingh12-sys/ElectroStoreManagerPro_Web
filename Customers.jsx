import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const empty = { name: "", phone: "", email: "", address: "" };
const box = { padding: 8, margin: 4, border: "1px solid #cbd5e1", borderRadius: 6 };

function Party({ table, label }) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [msg, setMsg] = useState("");

  async function load() {
    const { data, error } = await supabase
      .from(table).select("*").order("created_at", { ascending: false });
    if (error) setMsg("Load error: " + error.message);
    else setItems(data || []);
  }

  useEffect(() => { setForm(empty); setEditId(null); setMsg(""); load(); }, [table]);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function save() {
    setMsg("");
    if (!form.name.trim()) return setMsg("Naam likhein.");
    const row = {
      name: form.name.trim(),
      phone: form.phone.trim() || null,
      email: form.email.trim() || null,
      address: form.address.trim() || null,
    };
    let error;
    if (editId) {
      ({ error } = await supabase.from(table).update(row).eq("id", editId));
    } else {
      const { data: u } = await supabase.auth.getUser();
      ({ error } = await supabase.from(table).insert({ ...row, user_id: u.user.id }));
    }
    if (error) return setMsg("Save error: " + error.message);
    setForm(empty); setEditId(null); setMsg("Save ho gaya ✅"); load();
  }

  function edit(p) {
    setEditId(p.id);
    setForm({ name: p.name || "", phone: p.phone || "", email: p.email || "", address: p.address || "" });
  }

  async function remove(id) {
    if (!window.confirm("Delete karein?")) return;
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) setMsg("Delete error: " + error.message);
    else load();
  }

  return (
    <div>
      <div style={{ display: "flex", flexWrap: "wrap" }}>
        <input style={box} name="name" placeholder={label + " ka naam *"} value={form.name} onChange={change} />
        <input style={box} name="phone" placeholder="Phone" value={form.phone} onChange={change} />
        <input style={box} name="email" placeholder="Email" value={form.email} onChange={change} />
        <input style={box} name="address" placeholder="Address" value={form.address} onChange={change} />
      </div>
      <button style={box} onClick={save}>{editId ? "Update karein" : label + " add karein"}</button>
      {editId && <button style={box} onClick={() => { setEditId(null); setForm(empty); }}>Cancel</button>}
      {msg && <p>{msg}</p>}
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", marginTop: 12, borderCollapse: "collapse" }}>
          <thead><tr><th>Naam</th><th>Phone</th><th>Email</th><th>Address</th><th></th></tr></thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.id}>
                <td>{p.name}</td><td>{p.phone}</td><td>{p.email}</td><td>{p.address}</td>
                <td>
                  <button onClick={() => edit(p)}>Edit</button>{" "}
                  <button onClick={() => remove(p.id)}>Delete</button>
                </td>
              </tr>
            ))}
            {items.length === 0 && <tr><td colSpan="5">Abhi koi record nahi hai.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function Customers() {
  const [tab, setTab] = useState("customers");
  return (
    <div style={{ padding: 16 }}>
      <div style={{ marginBottom: 12 }}>
        <button style={{ ...box, fontWeight: tab === "customers" ? "bold" : "normal" }} onClick={() => setTab("customers")}>Customers</button>
        <button style={{ ...box, fontWeight: tab === "suppliers" ? "bold" : "normal" }} onClick={() => setTab("suppliers")}>Suppliers</button>
      </div>
      {tab === "customers"
        ? <Party table="customers" label="Customer" />
        : <Party table="suppliers" label="Supplier" />}
    </div>
  );
}
