"use client";

import React, { useState } from "react";

// Ide írhatod a kívánt jelszót (vagy később átírhatod, ami neked tetszik)
const JELSZO = "csalad30";

export function ClearOldChatButton({
  supabase,
  onCleared,
}: {
  supabase: any;
  onCleared?: () => void;
}) {
  const [ablakNyitva, setAblakNyitva] = useState(false);
  const [beirtJelszo, setBeirtJelszo] = useState("");
  const [jelszoJo, setJelszoJo] = useState(false);
  const [hiba, setHiba] = useState("");
  const [torlesFolyamatban, setTorlesFolyamatban] = useState(false);

  const nyisdMeg = () => {
    setBeirtJelszo("");
    setJelszoJo(false);
    setHiba("");
    setAblakNyitva(true);
  };

  const zardBe = () => {
    if (torlesFolyamatban) return;
    setAblakNyitva(false);
    setBeirtJelszo("");
    setJelszoJo(false);
    setHiba("");
  };

  // 1. lépés a pop-upon belül: ellenőrzi a beírt jelszót
  const ellenorizdAJelszot = () => {
    setHiba("");
    if (beirtJelszo !== JELSZO) {
      setJelszoJo(false);
      setHiba("Nem jó a jelszó!");
      return;
    }
    setJelszoJo(true);
  };

  // 2. lépés a pop-upon belül: törli a 30 napnál régebbi üzeneteket a chat_messages táblából
  const toroldARegiUzeneteket = async () => {
    if (!jelszoJo || torlesFolyamatban) return;

    setTorlesFolyamatban(true);
    setHiba("");
    try {
      const harmincNapja = new Date(
        Date.now() - 30 * 24 * 60 * 60 * 1000
      ).toISOString();

      const { error } = await supabase
        .from("chat_messages")
        .delete()
        .lt("created_at", harmincNapja);

      if (error) throw error;

      onCleared?.();
      zardBe();
      alert("A 30 napnál régebbi üzenetek törölve lettek!");
    } catch (err) {
      console.error(err);
      setHiba("Hiba történt a törlés közben.");
    } finally {
      setTorlesFolyamatban(false);
    }
  };

  return (
    <>
      {/* Külső gomb: megnyitja a pop-up ablakot */}
      <button type="button" onClick={nyisdMeg}>
        30 napnál régebbi chat törlése
      </button>

      {ablakNyitva && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0, 0, 0, 0.65)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "16px",
          }}
        >
          <div
            style={{
              backgroundColor: "#1e1e1e",
              color: "#fff",
              padding: "20px",
              borderRadius: "10px",
              maxWidth: "360px",
              width: "100%",
            }}
          >
            <h3 style={{ marginTop: 0 }}>Régi üzenetek törlése</h3>
            <p style={{ fontSize: "14px" }}>
              Írd be a jelszót, nyomd meg az 1. gombot az ellenőrzéshez, és csak
              utána a 2. gombot a törléshez!
            </p>

            <input
              type="password"
              value={beirtJelszo}
              onChange={(e) => {
                setBeirtJelszo(e.target.value);
                setJelszoJo(false);
                setHiba("");
              }}
              placeholder="Jelszó..."
              style={{
                width: "100%",
                padding: "8px",
                marginBottom: "10px",
                boxSizing: "border-box",
              }}
            />

            {hiba && (
              <p style={{ color: "#ff6b6b", fontSize: "13px", marginTop: 0 }}>
                {hiba}
              </p>
            )}

            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <button type="button" onClick={zardBe} disabled={torlesFolyamatban}>
                Mégse
              </button>

              <button
                type="button"
                onClick={ellenorizdAJelszot}
                disabled={torlesFolyamatban || jelszoJo}
              >
                {jelszoJo ? "Jelszó jó" : "1. Jelszó ellenőrzése"}
              </button>

              <button
                type="button"
                onClick={toroldARegiUzeneteket}
                disabled={!jelszoJo || torlesFolyamatban}
              >
                {torlesFolyamatban ? "Törlés..." : "2. Törlés most"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}