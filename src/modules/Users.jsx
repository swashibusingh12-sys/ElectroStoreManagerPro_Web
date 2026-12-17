import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const box = { padding: 8, margin: 4, border: "1px solid #cbd5e1", borderRadius: 6 };
const roles = ["admin", "manager", "employee"];

export default function Users() {
  const [users, setUsers] = useState([]);
  const [me, setMe] = useState(null);
  const [msg, setMsg] = useState("");

  async function load() {
    const { data: u } = await supabase.auth.getUser();
    setMe(u.user?.id || null);
    const { data, error } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });
    if (error) setMsg("Load error: " + error.message);
    else setUsers(data || []);
  }

  useEffect(() => { load(); }, []);

  async function changeRole(id, role) {
    setMsg("");
    const { error } = await supabase.from("profiles").update({ role }).eq("id", id);
    if (error) setMsg("Role badalne mein error: " + error.message);
    else { setMsg("Role badal gaya ✅"); load(); }
  }

  return (
    <div style={{ padding: 16 }}>
      <h2>User Management</h2>
      {msg && <p>{msg}</p>}
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr><th>Naam</th><th>Email</th><th>Role</th><th>Joined</th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.full_name || "-"}{u.id === me ? " (aap)" : ""}</td>
                <td>{u.email}</td>
                <td>
                  <select style={box} value={u.role || "employee"} onChange={(e) => changeRole(u.id, e.target.value)}>
                    {roles.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </td>
                <td>{u.created_at ? new Date(u.created_at).toLocaleDateString() : ""}</td>
              </tr>
            ))}
            {users.length === 0 && <tr><td colSpan="4">Koi user nahi mila.</td></tr>}
          </tbody>
        </table>
      </div>
      <p style={{ marginTop: 16, fontSize: 14 }}>
        Naya staff login banane ke liye Supabase dashboard mein Authentication → Users → Add user use karein.
      </p>
    </div>
  );
}
