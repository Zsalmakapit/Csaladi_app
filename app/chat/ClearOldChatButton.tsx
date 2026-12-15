"use client";

import React, { useState } from "react";

const JELSZO = "csalad30";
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
  const [statusMsg, setStatusMsg] = useState("");
  const [deleting, setDeleting] = useState(false);

  const handleOpen = () => {
    setPassword("");
    setVerified(false);
    setErrorMsg("");
    setStatusMsg("");
    setOpen(true);
  };

  const handleClose = () => {
    if (deleting) return;
    setOpen(false);
    setPassword("");
    setVerified(false);
    setErrorMsg("");
    setStatusMsg("");
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setStatusMsg("");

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
    setStatusMsg("");

    try {
      const cutoffDate = new Date(Date.now() - THIRTY_DAYS_MS);
      const cutoffIso = cutoffDate.toISOString();

      const { error } = await supabase
        .from("chat_messages")
        .delete()
        .lt("created_at", cutoffIso);

      if (error) throw error;

      onCleared?.();
      setStatusMsg("A 30 napnál régebbi üzenetek törölve lettek.");
      setTimeout(() => {
        handleClose();
      }, 900);
    } catch (err) {
      console.error("Régi chat üzenetek törlése:", err);
      setErrorMsg("Hiba történt a törlés közben.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="px-3.5 py-1.5 rounded-full text-xs font-semibold border border-white/20 bg-white/10 text-slate-200 hover:bg-white/20 backdrop-blur-md transition shadow-2xs"
      >
        30 napnál régebbi chat törlése
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={handleClose}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-white/15 bg-slate-900/85 backdrop-blur-xl text-slate-100 p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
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
                aria-label="Bezárás"
                className="w-8 h-8 rounded-full border border-white/15 bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center justify-center transition disabled:opacity-40"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleVerify} className="space-y-3.5">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300 px-1">
                  Jelszó
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setVerified(false);
                    setErrorMsg("");
                    setStatusMsg("");
                  }}
                  placeholder="Add meg a jelszót..."
                  autoFocus
                  className="w-full rounded-full border border-white/15 bg-slate-950/65 px-4 py-2 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-white/35 transition"
                />
              </div>

              {errorMsg && (
                <p className="text-xs font-semibold text-rose-300 px-2">
                  {errorMsg}
                </p>
              )}

              {statusMsg && (
                <p className="text-xs font-semibold text-emerald-300 px-2">
                  {statusMsg}
                </p>
              )}

              {verified && !statusMsg && (
                <p className="text-xs font-semibold text-emerald-300 px-2">
                  Jelszó rendben — most már rányomhatsz a törlésre.
                </p>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={deleting}
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold border border-white/15 bg-white/10 hover:bg-white/20 transition disabled:opacity-40"
                >
                  Mégse
                </button>

                <button
                  type="submit"
                  disabled={deleting || verified || !password}
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold border border-white/15 bg-white/10 hover:bg-white/20 transition disabled:opacity-40"
                >
                  {verified ? "Jelszó jó" : "Jelszó ellenőrzése"}
                </button>

                <button
                  type="button"
                  onClick={handleDeleteOld}
                  disabled={!verified || deleting}
                  className="px-4 py-1.5 rounded-full text-xs font-semibold border border-rose-400/40 bg-rose-600/90 hover:bg-rose-600 text-white transition disabled:opacity-40"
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