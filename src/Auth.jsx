
import React, { useState } from "react";
import { supabase } from "./lib/supabase";

export default function Auth({ onLogin }) {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");

    if (!supabase) {
      setMessage("Supabase connection is missing.");
      return;
    }

    setLoading(true);

    try {
      if (isRegister) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: name,
              phone: phone
            }
          }
        });

        if (error) throw error;

        if (data.session) {
          onLogin(data.session);
        } else {
          setMessage("Registration successful! Please verify your email before login.");
        }
      } else {
        const { data, error } =
          await supabase.auth.signInWithPassword({
            email,
            password
          });

        if (error) throw error;
        onLogin(data.session);
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "#101827",
      padding: 20
    }}>
      <form onSubmit={handleSubmit} style={{
        width: "100%",
        maxWidth: 420,
        background: "#1e293b",
        padding: 30,
        borderRadius: 16,
        color: "white",
        boxSizing: "border-box"
      }}>
        <h1 style={{ textAlign: "center" }}>ElectroStore</h1>
        <h2 style={{ textAlign: "center" }}>
          {isRegister ? "Create Your Account" : "Welcome Back"}
        </h2>

        {isRegister && <>
          <input
            required
            placeholder="Full Name"
            value={name}
            onChange={e => setName(e.target.value)}
            style={fieldStyle}
          />

          <input
            required
            type="tel"
            placeholder="Mobile Number"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            style={fieldStyle}
          />
        </>}

        <input
          required
          type="email"
          placeholder="Email Address"
          value={email}
          onChange={e => setEmail(e.target.value)}
          style={fieldStyle}
        />

        <input
          required
          type="password"
          minLength={6}
          placeholder="Password (minimum 6 characters)"
          value={password}
          onChange={e => setPassword(e.target.value)}
          style={fieldStyle}
        />

        <button disabled={loading} type="submit" style={buttonStyle}>
          {loading ? "Please wait..." : isRegister ? "Register Now" : "Login"}
        </button>

        {message && (
          <p style={{ color: "#fbbf24", textAlign: "center" }}>
            {message}
          </p>
        )}

        <p style={{ textAlign: "center" }}>
          {isRegister ? "Already have an account?" : "New user?"}
          <button
            type="button"
            onClick={() => {
              setIsRegister(!isRegister);
              setMessage("");
            }}
            style={{
              background: "none",
              border: "none",
              color: "#60a5fa",
              cursor: "pointer",
              marginLeft: 6
            }}
          >
            {isRegister ? "Login" : "Create Account"}
          </button>
        </p>
      </form>
    </div>
  );
}

const fieldStyle = {
  width: "100%",
  padding: 13,
  marginBottom: 15,
  borderRadius: 8,
  border: "1px solid #475569",
  background: "#334155",
  color: "white",
  boxSizing: "border-box"
};

const buttonStyle = {
  width: "100%",
  padding: 14,
  background: "#2563eb",
  color: "white",
  border: "none",
  borderRadius: 8,
  cursor: "pointer",
  fontWeight: "bold"
};
