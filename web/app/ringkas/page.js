"use client";
// TODO 3: textarea, tombol Ringkas (mati saat memuat), teks status dengan perkiraan waktu,
//         tombol Batalkan (AbortController), hasil berlabel "Dibuat AI" yang bisa diedit, pesan galat untuk 502
import { useState, useRef } from "react";

export default function Ringkas() {
  const [teks, setTeks] = useState("");
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState("");
  const [hasil, setHasil] = useState(null); // { poin: string[], kategori: string }
  const controllerRef = useRef(null);

  async function handleRingkas(e) {
    e.preventDefault();
    setGalat("");
    setHasil(null);
    setMemuat(true);

    const controller = new AbortController();
    controllerRef.current = controller;

    try {
      const res = await fetch("http://localhost:8000/ringkas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teks }),
        signal: controller.signal,
      });

      if (!res.ok) {
        if (res.status === 502) {
          throw new Error(
            "Layanan model AI gagal memberikan ringkasan valid (502 Bad Gateway). Silakan coba lagi."
          );
        }
        if (res.status === 422) {
          throw new Error(
            "Teks terlalu pendek atau melebihi batas maksimum (minimal 50 karakter)."
          );
        }
        throw new Error(`Terjadi kesalahan pada server (Kode: ${res.status}).`);
      }

      const data = await res.json();
      setHasil({
        poin: data.poin || [],
        kategori: data.kategori || "Umum",
      });
    } catch (err) {
      if (err.name === "AbortError") {
        setGalat("Permintaan ringkasan dibatalkan oleh pengguna.");
      } else {
        setGalat(
          err.message === "Failed to fetch"
            ? "Tidak dapat terhubung ke server FastAPI. Pastikan backend sedang berjalan."
            : err.message
        );
      }
    } finally {
      setMemuat(false);
      controllerRef.current = null;
    }
  }

  function handleBatal() {
    if (controllerRef.current) {
      controllerRef.current.abort();
    }
  }

  function handleUbahPoin(index, nilaiBaru) {
    setHasil((prev) => {
      const poinBaru = [...prev.poin];
      poinBaru[index] = nilaiBaru;
      return { ...prev, poin: poinBaru };
    });
  }

  return (
    <main style={{ maxWidth: "680px", margin: "2rem auto", padding: "0 1rem", fontFamily: "sans-serif" }}>
      <h1>Ringkas Pengumuman</h1>

      <form onSubmit={handleRingkas}>
        <label htmlFor="teks-pengumuman" style={{ display: "block", marginBottom: "0.5rem", fontWeight: "bold" }}>
          Teks Pengumuman (50 – 4400 karakter):
        </label>
        <textarea
          id="teks-pengumuman"
          rows={7}
          value={teks}
          onChange={(e) => setTeks(e.target.value)}
          placeholder="Tempel isi pengumuman kampus di sini (minimal 50 karakter)..."
          disabled={memuat}
          style={{ width: "100%", padding: "0.75rem", marginBottom: "0.75rem", borderRadius: "6px", border: "1px solid #ccc" }}
        />

        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
          <button
            type="submit"
            disabled={memuat || teks.trim().length < 50}
            style={{ padding: "0.6rem 1.2rem", cursor: memuat ? "not-allowed" : "pointer" }}
          >
            {memuat ? "Meringkas..." : "Ringkas"}
          </button>

          {memuat && (
            <button
              type="button"
              onClick={handleBatal}
              style={{ padding: "0.6rem 1.2rem", backgroundColor: "#fee2e2", border: "1px solid #ef4444", color: "#b91c1c" }}
            >
              Batalkan
            </button>
          )}
        </div>
      </form>

      {memuat && (
        <p role="status" style={{ marginTop: "1rem", color: "#1d4ed8" }}>
          Sedang memproses ringkasan dengan AI... Perkiraan waktu: 3–10 detik.
        </p>
      )}

      {galat && (
        <div role="alert" style={{ marginTop: "1rem", padding: "0.75rem", backgroundColor: "#fef2f2", border: "1px solid #f87171", color: "#991b1b", borderRadius: "6px" }}>
          <strong>Galat:</strong> {galat}
        </div>
      )}

      {hasil && (
        <section style={{ marginTop: "1.5rem", padding: "1rem", border: "1px solid #cbd5e1", borderRadius: "8px", backgroundColor: "#f8fafc" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
            <span style={{ fontSize: "0.85rem", fontWeight: "bold", padding: "0.2rem 0.6rem", backgroundColor: "#dbeafe", color: "#1e40af", borderRadius: "4px" }}>
              Dibuat AI
            </span>
            <label style={{ fontSize: "0.9rem" }}>
              Kategori:{" "}
              <select
                value={hasil.kategori}
                onChange={(e) => setHasil({ ...hasil, kategori: e.target.value })}
              >
                <option value="Akademik">Akademik</option>
                <option value="Beasiswa">Beasiswa</option>
                <option value="Kemahasiswaan">Kemahasiswaan</option>
                <option value="Umum">Umum</option>
              </select>
            </label>
          </div>

          <p style={{ fontSize: "0.85rem", color: "#475569", marginBottom: "0.5rem" }}>
            Poin ringkasan di bawah ini dapat Anda sunting secara langsung sebelum digunakan:
          </p>

          {hasil.poin.map((item, idx) => (
            <div key={idx} style={{ marginBottom: "0.5rem" }}>
              <input
                type="text"
                value={item}
                onChange={(e) => handleUbahPoin(idx, e.target.value)}
                style={{ width: "100%", padding: "0.5rem", borderRadius: "4px", border: "1px solid #94a3b8" }}
              />
            </div>
          ))}
        </section>
      )}
    </main>
  );
}
