import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const box = { padding: 8, margin: 4, border: "1px solid #cbd5e1", borderRadius: 6, width: "100%", maxWidth: 420, display: "block" };
const keys = ["shop_name", "owner_name", "phone", "email", "address", "city", "gst_number"];
const labels = {
  shop_name: "Dukaan ka naam *", owner_name: "Malik ka naam", phone: "Phone",
  email: "Email", address: "Address", city: "Sheher", gst_number: "GST number",
};

export default function ShopSettings() {
  const [form, setForm] = useState({});
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      const m = data.user?.user_metadata || {};
      const f = {};
      keys.forEach((k) => { f[k] = m[k] || ""; });
      setForm(f);
    });
  }, []);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function save() {
    setMsg("");
    if (!(form.shop_name || "").trim()) return setMsg("Dukaan ka naam likhein.");
    setSaving(true);
    const data = {};
    keys.forEach((k) => { data[k] = (form[k] || "").trim(); });
    const { error } = await supabase.auth.updateUser({ data });
    setSaving(false);
    if (error) setMsg("Save error: " + error.message);
    else setMsg("Dukaan ki details save ho gayi ✅");
  }

  return (
    <div style={{ padding: 16 }}>
      <h2>Shop Settings</h2>
      {keys.map((k) => (
        <label key={k} style={{ display: "block", marginTop: 6 }}>
          {labels[k]}
          <input style={box} name={k} value={form[k] || ""} onChange={change} />
        </label>
      ))}
      <button style={{ ...box, width: "auto", marginTop: 12 }} onClick={save} disabled={saving}>
        {saving ? "Save ho raha hai..." : "Save karein"}
      </button>
      {msg && <p>{msg}</p>}
    </div>
  );
}
