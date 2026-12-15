"use client";

import React, { useState } from "react";

const JELSZO = "Összes_Törlés";
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export function ClearOldChatButton({
  supabase,
  onCleared,
}: {
  supabase: any;
  onCleared?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [verified, setVerified] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [deleting, setDeleting] = useState(false);

  const handleOpen = () => {
    setPassword("");
    setVerified(false);
    setErrorMsg("");
    setOpen(true);
  };

  const handleClose = () => {
    if (deleting) return;
    setOpen(false);
    setPassword("");
    setVerified(false);
    setErrorMsg("");
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (password !== JELSZO) {
      setVerified(false);
      setErrorMsg("Hibás jelszó.");
      return;
    }
    setVerified(true);
  };

  const handleDeleteOld = async () => {
    if (!verified || deleting) return;
    setDeleting(true);
    setErrorMsg("");

    try {
      const cutoffIso = new Date(Date.now() - THIRTY_DAYS_MS).toISOString();
      const { error } = await supabase
        .from("chat_messages")
        .delete()
        .lt("created_at", cutoffIso);

      if (error) throw error;

      onCleared?.();
      handleClose();
    } catch (err) {
      console.error("Régi chat üzenetek törlése:", err);
      setErrorMsg("Nem sikerült törölni a régi üzeneteket.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="px-3 py-1 rounded-full text-xs font-semibold border border-white/20 bg-white/10 hover:bg-white/20 transition"
      >
        30 napnál régebbi chat törlése
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={handleClose}
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-white/15 bg-slate-900/95 text-slate-100 p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold">Régi üzenetek törlése</h3>
                <p className="text-xs text-slate-300/80 mt-0.5">
                  A 30 napnál régebbi üzenetek véglegesen törlődnek.
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                disabled={deleting}
                className="w-8 h-8 rounded-full border border-white/15 bg-white/5 hover:bg-white/15 text-xs font-bold flex items-center justify-center transition disabled:opacity-40"
                aria-label="Bezárás"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleVerify} className="space-y-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Jelszó
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setVerified(false);
                    setErrorMsg("");
                  }}
                  placeholder="Add meg a jelszót..."
                  autoFocus
                  className="w-full rounded-full border border-white/15 bg-slate-950/70 px-4 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-400"
                />
              </div>

              {errorMsg && (
                <p className="text-xs font-semibold text-rose-300 px-1">
                  {errorMsg}
                </p>
              )}

              {verified && (
                <p className="text-xs font-semibold text-emerald-300 px-1">
                  Jelszó megerősítve — most már törölhetsz.
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={deleting}
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold border border-white/15 bg-white/5 hover:bg-white/15 transition disabled:opacity-40"
                >
                  Mégse
                </button>

                <button
                  type="submit"
                  disabled={deleting || verified || !password}
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold border border-white/15 bg-white/10 hover:bg-white/20 transition disabled:opacity-40"
                >
                  {verified ? "Ellenőrizve" : "Ellenőrzés"}
                </button>

                <button
                  type="button"
                  onClick={handleDeleteOld}
                  disabled={!verified || deleting}
                  className="px-4 py-1.5 rounded-full text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white border border-rose-400/40 transition disabled:opacity-40"
                >
                  {deleting ? "Törlés..." : "Törlés"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}