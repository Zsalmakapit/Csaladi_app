"use client";

import React, { useState, useEffect, useRef } from "react";

import { supabase } from "../lib/supabase";
import { ClearOldChatButton } from "./chat/ClearOldChatButton";

type Tab = "naptar" | "chat" | "felho" | "teendok";
type ThemeMode = "light" | "dark";
type AccentColor = "blue" | "orange" | "purple";
type BubbleColorId = "blue" | "emerald" | "violet" | "amber" | "rose";
type AssigneeOption = "Mindenki" | "Anya" | "Apa" | "Arnold" | "Adorján";

interface CalendarEntry {
  id: string;
  date: string;
  title: string;
  content: string;
}

interface ChatMessage {
  id: string;
  sender: string;
  colorId: BubbleColorId;
  text: string;
  time: string;
  reactions?: Record<string, string[]>;
}

interface CloudFolder {
  id: string;
  name: string;
  parentId: string | null;
}

interface CloudFileItem {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  folderId: string | null;
  dataUrl: string;
  createdAt: string;
  uploadedBy: string;
}

interface TodoItem {
  id: string;
  title: string;
  note: string;
  assignee: AssigneeOption;
  dueDate: string;
  urgency?: number;
  createdAt: string;
  createdBy: string;
  completed: boolean;
  completedAt: number | null;
}

const FIVE_DAYS_MS = 5 * 24 * 60 * 60 * 1000;
const CSALADTAGOK = ["Anya", "Apa", "Arnold", "Adorján"] as const;
const CIMZETTEK: AssigneeOption[] = ["Mindenki", "Anya", "Apa", "Arnold", "Adorján"];
const GYORS_EMOJIK = ["👍", "❤️", "😂", "😮", "👏"] as const;

const SURGOSSÉGI_SZINTEK: Record<number, string> = {
  1: "Alacsony",
  2: "Normál",
  3: "Fontos",
  4: "Sürgős",
  5: "Azonnali",
};

const KIEMELO_SZINEK: { id: AccentColor; label: string; dotClass: string }[] = [
  { id: "blue", label: "Kék", dotClass: "bg-blue-500" },
  { id: "orange", label: "Narancssárga", dotClass: "bg-orange-500" },
  { id: "purple", label: "Lila", dotClass: "bg-purple-500" },
];

const SZINEK: {
  id: BubbleColorId;
  label: string;
  swatchClass: string;
  lightBubbleClass: string;
  darkBubbleClass: string;
  lightBadgeClass: string;
  darkBadgeClass: string;
}[] = [
  {
    id: "blue",
    label: "Kék",
    swatchClass: "bg-blue-500",
    lightBubbleClass: "bg-blue-500/15 border-blue-400/40 text-blue-950",
    darkBubbleClass: "bg-blue-500/20 border-blue-400/30 text-blue-100",
    lightBadgeClass: "text-blue-700",
    darkBadgeClass: "text-blue-300",
  },
  {
    id: "emerald",
    label: "Zöld",
    swatchClass: "bg-emerald-500",
    lightBubbleClass: "bg-emerald-500/15 border-emerald-400/40 text-emerald-950",
    darkBubbleClass: "bg-emerald-500/20 border-emerald-400/30 text-emerald-100",
    lightBadgeClass: "text-emerald-700",
    darkBadgeClass: "text-emerald-300",
  },
  {
    id: "violet",
    label: "Lila",
    swatchClass: "bg-violet-500",
    lightBubbleClass: "bg-violet-500/15 border-violet-400/40 text-violet-950",
    darkBubbleClass: "bg-violet-500/20 border-violet-400/30 text-violet-100",
    lightBadgeClass: "text-violet-700",
    darkBadgeClass: "text-violet-300",
  },
  {
    id: "amber",
    label: "Sárga",
    swatchClass: "bg-amber-500",
    lightBubbleClass: "bg-amber-500/15 border-amber-400/40 text-amber-950",
    darkBubbleClass: "bg-amber-500/20 border-amber-400/30 text-amber-100",
    lightBadgeClass: "text-amber-800",
    darkBadgeClass: "text-amber-300",
  },
  {
    id: "rose",
    label: "Rózsaszín",
    swatchClass: "bg-rose-500",
    lightBubbleClass: "bg-rose-500/15 border-rose-400/40 text-rose-950",
    darkBubbleClass: "bg-rose-500/20 border-rose-400/30 text-rose-100",
    lightBadgeClass: "text-rose-700",
    darkBadgeClass: "text-rose-300",
  },
];

const HONAPOK = [
  "Január", "Február", "Március", "Április", "Május", "Június",
  "Július", "Augusztus", "Szeptember", "Október", "November", "December",
];

const NAPOK = ["H", "K", "Sze", "Cs", "P", "Szo", "V"];
const HET_NAP_NEVEK = ["Hétfő", "Kedd", "Szerda", "Csütörtök", "Péntek", "Szombat", "Vasárnap"];

function getAccentClasses(accent: AccentColor, isDark: boolean) {
  if (accent === "orange") {
    return {
      solid: "bg-orange-600/90 hover:bg-orange-600 text-white border-orange-400/40 shadow-sm",
      dot: "bg-orange-500",
      text: isDark ? "text-orange-300" : "text-orange-600",
      link: isDark ? "text-orange-300" : "text-orange-600",
      chip: isDark
        ? "bg-orange-500/20 text-orange-200 border-orange-400/30"
        : "bg-orange-500/15 text-orange-800 border-orange-400/40",
      softBtn: isDark
        ? "bg-orange-500/15 text-orange-200 hover:bg-orange-500/25 border-orange-400/25"
        : "bg-orange-500/10 text-orange-700 hover:bg-orange-500/20 border-orange-400/30",
      ring: isDark
        ? "ring-orange-400 ring-offset-slate-950"
        : "ring-orange-600 ring-offset-white",
      hoverDay: isDark
        ? "hover:border-orange-400/50 hover:bg-orange-500/10"
        : "hover:border-orange-400/60 hover:bg-orange-500/10",
      checkHover: isDark
        ? "hover:border-orange-400 hover:bg-orange-500/15"
        : "hover:border-orange-500 hover:bg-orange-500/10",
      focus: isDark
        ? "focus:border-orange-400/70"
        : "focus:border-orange-500",
    };
  }

  if (accent === "purple") {
    return {
      solid: "bg-purple-600/90 hover:bg-purple-600 text-white border-purple-400/40 shadow-sm",
      dot: "bg-purple-500",
      text: isDark ? "text-purple-300" : "text-purple-600",
      link: isDark ? "text-purple-300" : "text-purple-600",
      chip: isDark
        ? "bg-purple-500/20 text-purple-200 border-purple-400/30"
        : "bg-purple-500/15 text-purple-800 border-purple-400/40",
      softBtn: isDark
        ? "bg-purple-500/15 text-purple-200 hover:bg-purple-500/25 border-purple-400/25"
        : "bg-purple-500/10 text-purple-700 hover:bg-purple-500/20 border-purple-400/30",
      ring: isDark
        ? "ring-purple-400 ring-offset-slate-950"
        : "ring-purple-600 ring-offset-white",
      hoverDay: isDark
        ? "hover:border-purple-400/50 hover:bg-purple-500/10"
        : "hover:border-purple-400/60 hover:bg-purple-500/10",
      checkHover: isDark
        ? "hover:border-purple-400 hover:bg-purple-500/15"
        : "hover:border-purple-500 hover:bg-purple-500/10",
      focus: isDark
        ? "focus:border-purple-400/70"
        : "focus:border-purple-500",
    };
  }

  return {
    solid: "bg-blue-600/90 hover:bg-blue-600 text-white border-blue-400/40 shadow-sm",
    dot: "bg-blue-500",
    text: isDark ? "text-blue-300" : "text-blue-600",
    link: isDark ? "text-blue-300" : "text-blue-600",
    chip: isDark
      ? "bg-blue-500/20 text-blue-200 border-blue-400/30"
      : "bg-blue-500/15 text-blue-800 border-blue-400/40",
    softBtn: isDark
      ? "bg-blue-500/15 text-blue-200 hover:bg-blue-500/25 border-blue-400/25"
      : "bg-blue-500/10 text-blue-700 hover:bg-blue-500/20 border-blue-400/30",
    ring: isDark
      ? "ring-blue-400 ring-offset-slate-950"
      : "ring-blue-600 ring-offset-white",
    hoverDay: isDark
      ? "hover:border-blue-400/50 hover:bg-blue-500/10"
      : "hover:border-blue-400/60 hover:bg-blue-500/10",
    checkHover: isDark
      ? "hover:border-blue-400 hover:bg-blue-500/15"
      : "hover:border-blue-500 hover:bg-blue-500/10",
    focus: isDark
      ? "focus:border-blue-400/70"
      : "focus:border-blue-500",
  };
}

function getUrgencyLabel(urgency?: number): string {
  const level = Math.min(5, Math.max(1, urgency ?? 2));
  return `${level}/5 • ${SURGOSSÉGI_SZINTEK[level] ?? "Normál"}`;
}

function getUrgencyBadgeClass(urgency: number | undefined, isDark: boolean): string {
  const level = Math.min(5, Math.max(1, urgency ?? 2));
  if (level >= 4) {
    return isDark
      ? "bg-rose-500/25 text-rose-200 border-rose-400/40"
      : "bg-rose-500/15 text-rose-800 border-rose-400/50";
  }
  if (level === 3) {
    return isDark
      ? "bg-amber-500/20 text-amber-200 border-amber-400/35"
      : "bg-amber-500/15 text-amber-900 border-amber-400/45";
  }
  return isDark
    ? "bg-slate-700/50 text-slate-200 border-white/15"
    : "bg-white/65 text-slate-700 border-white/80";
}

function TabIcon({ tab }: { tab: Tab }) {
  if (tab === "naptar") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5" aria-hidden="true">
        <rect x="3" y="4" width="18" height="18" rx="4" />
        <path d="M16 2v4M8 2v4M3 10h18" />
      </svg>
    );
  }
  if (tab === "chat") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5" aria-hidden="true">
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
      </svg>
    );
  }
  if (tab === "felho") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5" aria-hidden="true">
        <path d="M17.5 19H7a5 5 0 0 1-.4-9.98A7 7 0 0 1 20.3 8.2 4.5 4.5 0 0 1 17.5 19Z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function ProfileAvatar({
  person,
  colorId,
  isDark,
  size = "md",
}: {
  person: string;
  colorId: BubbleColorId;
  isDark: boolean;
  size?: "sm" | "md" | "lg";
}) {
  const color = SZINEK.find((s) => s.id === colorId) ?? SZINEK[0];
  const sizeClass =
    size === "sm"
      ? "w-6 h-6"
      : size === "lg"
      ? "w-9 h-9"
      : "w-7 h-7";

  const bgClass = isDark
    ? `${color.swatchClass} bg-opacity-30 text-white border-white/35`
    : `${color.swatchClass} bg-opacity-20 text-slate-900 border-white/75`;

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full border backdrop-blur-md shrink-0 shadow-2xs ${sizeClass} ${bgClass}`}
      aria-hidden="true"
    >
      {person === "Anya" && (
        <svg viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className="w-[78%] h-[78%]">
          <circle cx="18" cy="7.5" r="3.3" />
          <path d="M10.5 16.5c0-4.2 3.4-7 7.5-7s7.5 2.8 7.5 7c0 3.2-1 5.6-2.2 7.2M10.5 16.5c0 3.2 1 5.6 2.2 7.2" />
          <path d="M12.5 16.5c0 3.6 2.4 6.2 5.5 6.2s5.5-2.6 5.5-6.2" />
          <circle cx="15.8" cy="16.2" r="1" fill="currentColor" stroke="none" />
          <circle cx="20.2" cy="16.2" r="1" fill="currentColor" stroke="none" />
          <path d="M15.8 19.6c1.4 1.1 3 1.1 4.4 0" />
          <path d="M10 30.5c1.5-3.2 4.3-4.8 8-4.8s6.5 1.6 8 4.8" />
        </svg>
      )}

      {person === "Apa" && (
        <svg viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="w-[78%] h-[78%]">
          <path d="M11 14.5c.8-4.4 4-6.8 7.5-6.8 3.6 0 6.5 2.2 7 6.5" />
          <path d="M11.5 14.5v2.2c0 3.7 2.8 6.4 6.5 6.4s6.5-2.7 6.5-6.4v-2.2" />
          <circle cx="15.7" cy="16.2" r="1.05" fill="currentColor" stroke="none" />
          <circle cx="20.3" cy="16.2" r="1.05" fill="currentColor" stroke="none" />
          <path d="M15.6 19.8h4.8" />
          <path d="M8.5 30.5c1.6-3.5 4.8-5.2 9.5-5.2s7.9 1.7 9.5 5.2" />
        </svg>
      )}

      {person === "Arnold" && (
        <svg viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className="w-[78%] h-[78%]">
          <path d="M11.2 15.2c.4-4.7 3.6-7.6 7.4-7.6 3.5 0 6.2 1.8 7 5.2-2.6-1.1-5.5-.8-8.6.6-2.4 1.1-4.3 1.8-5.8 1.8z" />
          <path d="M11.8 15.2v2c0 3.6 2.7 6.2 6.2 6.2s6.2-2.6 6.2-6.2v-2" />
          <circle cx="15.8" cy="16.5" r="1" fill="currentColor" stroke="none" />
          <circle cx="20.2" cy="16.5" r="1" fill="currentColor" stroke="none" />
          <path d="M16 19.7c1.2.9 2.8.9 4 0" />
          <path d="M9.5 30.5c1.5-3.3 4.5-4.9 8.5-4.9s7 1.6 8.5 4.9" />
        </svg>
      )}

      {person === "Adorján" && (
        <svg viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className="w-[78%] h-[78%]">
          <path d="M15.5 8.2c.8-1.6 2.8-1.8 3.8-.5 1-.9 2.6-.5 2.9 1" />
          <circle cx="18" cy="17.2" r="6.4" />
          <circle cx="15.7" cy="16.6" r="1.15" fill="currentColor" stroke="none" />
          <circle cx="20.3" cy="16.6" r="1.15" fill="currentColor" stroke="none" />
          <path d="M15.6 19.8c1.3 1.3 3.5 1.3 4.8 0" />
          <path d="M10.5 30.5c1.4-2.9 4-4.3 7.5-4.3s6.1 1.4 7.5 4.3" />
        </svg>
      )}

      {person !== "Anya" && person !== "Apa" && person !== "Arnold" && person !== "Adorján" && (
        <span className="text-[11px] font-bold">{person.slice(0, 1).toUpperCase()}</span>
      )}
    </span>
  );
}

function BrandLogo({ accent, isDark }: { accent: AccentColor; isDark: boolean }) {
  const glowClass =
    accent === "orange"
      ? isDark
        ? "bg-orange-500/20 border-orange-400/40 text-orange-200"
        : "bg-orange-500/15 border-orange-400/50 text-orange-950"
      : accent === "purple"
      ? isDark
        ? "bg-purple-500/20 border-purple-400/40 text-purple-200"
        : "bg-purple-500/15 border-purple-400/50 text-purple-950"
      : isDark
      ? "bg-blue-500/20 border-blue-400/40 text-blue-200"
      : "bg-blue-500/15 border-blue-400/50 text-blue-950";

  return (
    <span
      className={`inline-flex items-center justify-center w-10 h-10 rounded-2xl backdrop-blur-md border shadow-sm transition-transform group-hover:scale-105 ${glowClass}`}
    >
      <svg
        viewBox="0 0 100 100"
        fill="none"
        stroke="currentColor"
        strokeWidth="5.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-7 h-7"
        aria-hidden="true"
      >
        <path d="M23 36c0-9 6-16 14-16 6 0 10 5 10 13 0 10-5 20-13 22-6 1-11-3-12-10M27 25c4-4 10-5 15-3M27 48h7M15 67c3-5 8-7 13-8M22 71c1-4 3-7 5-9M27 72c1-3 2-6 2-9" />
        <path d="M62 21c9-1 18 5 20 15 2 10 0 23-5 32-2 3-5 4-8 3M57 34c1 12 6 22 13 24 5 1 9-3 10-9M61 25c5 2 9 7 10 14M63 48h7M85 67c-3-5-8-7-13-8M78 71c-1-4-3-7-5-9M73 72c-1-3-2-6-2-9" />
        <path d="M38 56c4-5 13-6 19-3 5 3 7 9 6 15-1 7-6 13-12 14-6 1-11-3-12-9-1-6-1-12 0-17zM41 55c5 2 11 3 16 2M46 73c2 2 5 2 8 0M32 87c3-3 7-5 11-6M41 91c1-3 2-6 4-8M68 87c-3-3-7-5-11-6M59 91c-1-3-2-6-4-8" />
        <circle cx="15" cy="53" r="1.4" fill="currentColor" stroke="none" />
        <circle cx="84" cy="52" r="1.4" fill="currentColor" stroke="none" />
        <circle cx="29" cy="79" r="1.3" fill="currentColor" stroke="none" />
        <circle cx="71" cy="79" r="1.3" fill="currentColor" stroke="none" />
      </svg>
    </span>
  );
}

function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatHungarianDate(dateKey: string): string {
  if (!dateKey) return "Nincs megadva";
  const parts = dateKey.split("-");
  if (parts.length !== 3) return dateKey;
  return `${parts[0]}. ${parts[1]}. ${parts[2]}.`;
}

function formatRemainingDays(completedAt: number | null, nowMs: number): string {
  if (!completedAt) return "5 napig megmarad";
  const remainingMs = completedAt + FIVE_DAYS_MS - nowMs;
  if (remainingMs <= 0) return "Lejárt";
  const hours = Math.ceil(remainingMs / (60 * 60 * 1000));
  if (hours <= 24) return `${hours} óra van vissza`;
  const days = Math.ceil(hours / 24);
  return `${days} nap van vissza`;
}

function pruneExpiredCompletedTodos(items: TodoItem[], nowMs: number): TodoItem[] {
  return items.filter((item) => {
    if (!item.completed) return true;
    if (!item.completedAt) return true;
    return nowMs - item.completedAt < FIVE_DAYS_MS;
  });
}

function getMonday(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

function formatNowTime(): string {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, "0");
  const min = String(now.getMinutes()).padStart(2, "0");
  return `${now.getMonth() + 1}.${now.getDate()}. ${h}:${min}`;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getColorStyle(colorId: BubbleColorId) {
  return SZINEK.find((s) => s.id === colorId) ?? SZINEK[0];
}

function getAssigneePillClass(assignee: AssigneeOption, isDark: boolean): string {
  if (isDark) {
    switch (assignee) {
      case "Anya":
        return "bg-rose-500/20 text-rose-200 border-rose-400/30";
      case "Apa":
        return "bg-blue-500/20 text-blue-200 border-blue-400/30";
      case "Arnold":
        return "bg-emerald-500/20 text-emerald-200 border-emerald-400/30";
      case "Adorján":
        return "bg-violet-500/20 text-violet-200 border-violet-400/30";
      default:
        return "bg-amber-500/20 text-amber-200 border-amber-400/30";
    }
  }

  switch (assignee) {
    case "Anya":
      return "bg-rose-500/15 text-rose-800 border-rose-400/40";
    case "Apa":
      return "bg-blue-500/15 text-blue-800 border-blue-400/40";
    case "Arnold":
      return "bg-emerald-500/15 text-emerald-800 border-emerald-400/40";
    case "Adorján":
      return "bg-violet-500/15 text-violet-800 border-violet-400/40";
    default:
      return "bg-amber-500/15 text-amber-900 border-amber-400/40";
  }
}

function openCloudDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("csaladi-felho-db", 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("folders")) {
        db.createObjectStore("folders", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("files")) {
        db.createObjectStore("files", { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function loadCloudFromDb(): Promise<{
  folders: CloudFolder[];
  files: CloudFileItem[];
}> {
  const db = await openCloudDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(["folders", "files"], "readonly");
    const folderReq = tx.objectStore("folders").getAll();
    const fileReq = tx.objectStore("files").getAll();

    let folders: CloudFolder[] = [];
    let files: CloudFileItem[] = [];

    folderReq.onsuccess = () => {
      folders = folderReq.result as CloudFolder[];
    };
    fileReq.onsuccess = () => {
      files = (fileReq.result as Partial<CloudFileItem>[]).map((item) => ({
        id: item.id || "",
        name: item.name || "Névtelen fájl",
        mimeType: item.mimeType || "application/octet-stream",
        size: item.size || 0,
        folderId: item.folderId ?? null,
        dataUrl: item.dataUrl || "",
        createdAt: item.createdAt || "",
        uploadedBy: item.uploadedBy || "Anya",
      }));
    };
    tx.oncomplete = () => resolve({ folders, files });
    tx.onerror = () => reject(tx.error);
  });
}

async function putFolderInDb(folder: CloudFolder): Promise<void> {
  const db = await openCloudDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("folders", "readwrite");
    tx.objectStore("folders").put(folder);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function putFileInDb(file: CloudFileItem): Promise<void> {
  const db = await openCloudDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("files", "readwrite");
    tx.objectStore("files").put(file);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function deleteFileFromDb(id: string): Promise<void> {
  const db = await openCloudDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("files", "readwrite");
    tx.objectStore("files").delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function deleteFolderAndContentsFromDb(
  folderId: string,
  allFolders: CloudFolder[],
  allFiles: CloudFileItem[]
): Promise<void> {
  const toDeleteFolderIds = new Set<string>();
  const collect = (id: string) => {
    toDeleteFolderIds.add(id);
    allFolders
      .filter((f) => f.parentId === id)
      .forEach((child) => collect(child.id));
  };
  collect(folderId);

  const db = await openCloudDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(["folders", "files"], "readwrite");
    const folderStore = tx.objectStore("folders");
    const fileStore = tx.objectStore("files");

    toDeleteFolderIds.forEach((id) => folderStore.delete(id));
    allFiles
      .filter((f) => f.folderId && toDeleteFolderIds.has(f.folderId))
      .forEach((file) => fileStore.delete(file.id));

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export default function Home() {
  const [activeTab, setActiveTab] = useState<Tab>("naptar");
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [accent, setAccent] = useState<AccentColor>("blue");
  const [viewMode, setViewMode] = useState<"month" | "week">("month");
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());
  const [entries, setEntries] = useState<CalendarEntry[]>([]);
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activeProfile, setActiveProfile] = useState<string>("Anya");
  const [profileColors, setProfileColors] = useState<Record<string, BubbleColorId>>({
    Anya: "rose",
    Apa: "blue",
    Arnold: "emerald",
    Adorján: "violet",
  });
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [openReactionPickerId, setOpenReactionPickerId] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState("");

  const [folders, setFolders] = useState<CloudFolder[]>([]);
  const [files, setFiles] = useState<CloudFileItem[]>([]);
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [showNewFolderInput, setShowNewFolderInput] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [previewFile, setPreviewFile] = useState<CloudFileItem | null>(null);
  const [cloudNotice, setCloudNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [showNewTodoForm, setShowNewTodoForm] = useState(false);
  const [todoTitle, setTodoTitle] = useState("");
  const [todoNote, setTodoNote] = useState("");
  const [todoAssignee, setTodoAssignee] = useState<AssigneeOption>("Mindenki");
  const [todoDueDate, setTodoDueDate] = useState<string>(() => formatDateKey(new Date()));
  const [todoUrgency, setTodoUrgency] = useState<number>(2);
  const [todoFilter, setTodoFilter] = useState<"all" | AssigneeOption>("all");
  const [todoUrgencyFilter, setTodoUrgencyFilter] = useState<"all" | number>("all");
  const [todoSection, setTodoSection] = useState<"active" | "completed">("active");
  const [showTodoFilterMenu, setShowTodoFilterMenu] = useState(false);

  useEffect(() => {
    const nowMs = Date.now();
    try {
      const savedTheme = localStorage.getItem("csaladi-tema");
      if (savedTheme === "dark" || savedTheme === "light") {
        setTheme(savedTheme);
      }

      const savedAccent = localStorage.getItem("csaladi-kiemelo-szin");
      if (
        savedAccent === "blue" ||
        savedAccent === "orange" ||
        savedAccent === "purple"
      ) {
        setAccent(savedAccent);
      }

      const savedCal = localStorage.getItem("csaladi-naptar-bejegyzesek");
      if (savedCal) setEntries(JSON.parse(savedCal));

      const savedChat = localStorage.getItem("csaladi-chat-uzenetek");
      if (savedChat) {
        const parsedChat = JSON.parse(savedChat) as ChatMessage[];
        setMessages(
          parsedChat.map((m) => ({
            ...m,
            reactions: m.reactions ?? {},
          }))
        );
      }

      const savedTodos = localStorage.getItem("csaladi-teendok");
      if (savedTodos) {
        const parsed = JSON.parse(savedTodos) as Partial<TodoItem>[];
        const normalized: TodoItem[] = parsed.map((t) => ({
          id: t.id || `todo-${Math.random().toString(36).slice(2, 8)}`,
          title: t.title || "",
          note: t.note || "",
          assignee: (t.assignee as AssigneeOption) || "Mindenki",
          dueDate: t.dueDate || "",
          urgency: typeof t.urgency === "number" ? Math.min(5, Math.max(1, t.urgency)) : 2,
          createdAt: t.createdAt || "",
          createdBy: t.createdBy || "Anya",
          completed: Boolean(t.completed),
          completedAt:
            typeof t.completedAt === "number"
              ? t.completedAt
              : t.completed
              ? nowMs
              : null,
        }));
        const cleaned = pruneExpiredCompletedTodos(normalized, nowMs);
        setTodos(cleaned);
        localStorage.setItem("csaladi-teendok", JSON.stringify(cleaned));
      }

      const savedProfile = localStorage.getItem("csaladi-chat-aktiv-profil");
      if (savedProfile && (CSALADTAGOK as readonly string[]).includes(savedProfile)) {
        setActiveProfile(savedProfile);
      }

      const savedColors = localStorage.getItem("csaladi-chat-profil-szinek");
      if (savedColors) {
        setProfileColors((prev) => ({ ...prev, ...JSON.parse(savedColors) }));
      }
    } catch {}

    loadCloudFromDb()
      .then(({ folders: dbFolders, files: dbFiles }) => {
        setFolders(dbFolders);
        setFiles(dbFiles);
      })
      .catch(() => {
        setCloudNotice("A böngészős felhőtárhely itt most nem érhető el.");
      });
  }, []);

useEffect(() => {
    const loadFromSupabase = async () => {
      const { data: calData, error: calErr } = await supabase.from("calendar_entries").select("*");
      if (calErr) console.error("calendar_entries load:", calErr);
      else if (calData) setEntries(calData as CalendarEntry[]);

      const { data: chatData, error: chatErr } = await supabase.from("chat_messages").select("*");
      if (chatErr) console.error("chat_messages load:", chatErr);
      else if (chatData) {
        setMessages(
          chatData.map((m: any) => ({
            id: String(m.id),
            sender: m.sender ?? "Anya",
            colorId: m.color_id ?? m.colorId ?? "blue",
            text: m.text ?? "",
            time: m.time ?? "",
            reactions: m.reactions ?? {},
          }))
        );
      }

      const { data: todoData, error: todoErr } = await supabase.from("todos").select("*");
      if (todoErr) console.error("todos load:", todoErr);
      else if (todoData) {
        setTodos(
          pruneExpiredCompletedTodos(
            todoData.map((t: any) => ({
              id: String(t.id),
              title: t.title ?? "",
              note: t.note ?? "",
              assignee: t.assignee ?? "Mindenki",
              dueDate: t.due_date ?? t.dueDate ?? "",
              urgency: typeof t.urgency === "number" ? t.urgency : 2,
              createdAt: t.created_at ?? t.createdAt ?? "",
              createdBy: t.created_by ?? t.createdBy ?? "Anya",
              completed: Boolean(t.completed),
              completedAt: t.completed_at ?? t.completedAt ?? null,
            })),
            Date.now()
          )
        );
      }

      const { data: folderData, error: folderErr } = await supabase.from("cloud_folders").select("*");
      if (folderErr) console.error("cloud_folders load:", folderErr);
      else if (folderData) {
        setFolders(
          folderData.map((f: any) => ({
            id: String(f.id),
            name: f.name ?? "",
            parentId: f.parent_id ?? f.parentId ?? null,
          }))
        );
      }

      const { data: fileData, error: fileErr } = await supabase.from("cloud_files").select("*");
      if (fileErr) console.error("cloud_files load:", fileErr);
      else if (fileData) {
        setFiles(
          fileData.map((item: any) => ({
            id: String(item.id),
            name: item.name ?? "Névtelen fájl",
            mimeType: item.mime_type ?? item.mimeType ?? "application/octet-stream",
            size: Number(item.size ?? 0),
            folderId: item.folder_id ?? item.folderId ?? null,
            dataUrl: item.data_url ?? item.dataUrl ?? "",
            createdAt: item.created_at ?? item.createdAt ?? "",
            uploadedBy: item.uploaded_by ?? item.uploadedBy ?? "Anya",
          }))
        );
      }
    };

    loadFromSupabase();

    const channel = supabase
      .channel("csaladi-app-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "calendar_entries" }, loadFromSupabase)
      .on("postgres_changes", { event: "*", schema: "public", table: "chat_messages" }, loadFromSupabase)
      .on("postgres_changes", { event: "*", schema: "public", table: "todos" }, loadFromSupabase)
      .on("postgres_changes", { event: "*", schema: "public", table: "cloud_folders" }, loadFromSupabase)
      .on("postgres_changes", { event: "*", schema: "public", table: "cloud_files" }, loadFromSupabase)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);
  useEffect(() => {
    if (!profileMenuOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [profileMenuOpen]);

  const handleGoHome = () => {
    setActiveTab("naptar");
    setCurrentDate(new Date());
    setSelectedDateKey(null);
  };

  const handleSelectTheme = (nextTheme: ThemeMode) => {
    setTheme(nextTheme);
    try {
      localStorage.setItem("csaladi-tema", nextTheme);
    } catch {}
  };

  const handleSelectAccent = (nextAccent: AccentColor) => {
    setAccent(nextAccent);
    try {
      localStorage.setItem("csaladi-kiemelo-szin", nextAccent);
    } catch {}
  };

  const handleSelectProfile = (name: string) => {
    setActiveProfile(name);
    try {
      localStorage.setItem("csaladi-chat-aktiv-profil", name);
    } catch {}
  };

  const handleSelectColor = (colorId: BubbleColorId) => {
    const updated = { ...profileColors, [activeProfile]: colorId };
    setProfileColors(updated);
    try {
      localStorage.setItem("csaladi-chat-profil-szinek", JSON.stringify(updated));
    } catch {}
  };

const saveEntries = async (updated: CalendarEntry[]) => {
    setEntries(updated);
    try {
      localStorage.setItem("csaladi-naptar-bejegyzesek", JSON.stringify(updated));
    } catch {}
    await supabase.from("calendar_entries").upsert(updated);
  };

const saveMessages = async (updated: ChatMessage[]) => {
    setMessages(updated);
    try {
      localStorage.setItem("csaladi-chat-uzenetek", JSON.stringify(updated));
    } catch {}
    const rows = updated.map((m) => ({
      id: m.id,
      sender: m.sender,
      color_id: m.colorId,
      text: m.text,
      time: m.time,
      reactions: m.reactions ?? {},
    }));
    const { error } = await supabase.from("chat_messages").upsert(rows);
    if (error) console.error("chat_messages upsert:", error);
  };

  const saveTodos = async (updated: TodoItem[]) => {
    const cleaned = pruneExpiredCompletedTodos(updated, Date.now());
    setTodos(cleaned);
    try {
      localStorage.setItem("csaladi-teendok", JSON.stringify(cleaned));
    } catch {}
    const rows = cleaned.map((t) => ({
      id: t.id,
      title: t.title,
      note: t.note,
      assignee: t.assignee,
      due_date: t.dueDate,
      urgency: t.urgency ?? 2,
      created_at: t.createdAt,
      created_by: t.createdBy,
      completed: t.completed,
      completed_at: t.completedAt,
    }));
    const { error } = await supabase.from("todos").upsert(rows);
    if (error) console.error("todos upsert:", error);
  };

  const handleAddEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDateKey || !newTitle.trim()) return;

    const entry: CalendarEntry = {
      id: Date.now().toString(),
      date: selectedDateKey,
      title: newTitle.trim(),
      content: newContent.trim(),
    };

    saveEntries([...entries, entry]);
    setNewTitle("");
    setNewContent("");
  };

const handleDeleteEntry = async (id: string) => {
    await saveEntries(entries.filter((item) => item.id !== id));
    await supabase.from("calendar_entries").delete().eq("id", id);
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const currentColor = profileColors[activeProfile] ?? "blue";
    const msg: ChatMessage = {
      id: Date.now().toString(),
      sender: activeProfile,
      colorId: currentColor,
      text: chatInput.trim(),
      time: formatNowTime(),
      reactions: {},
    };

    saveMessages([...messages, msg]);
    setChatInput("");
  };

  const handleToggleReaction = (messageId: string, emoji: string) => {
    const updated = messages.map((msg) => {
      if (msg.id !== messageId) return msg;
      const currentMap = { ...(msg.reactions ?? {}) };
      const users = currentMap[emoji] ?? [];
      const alreadyReacted = users.includes(activeProfile);

      if (alreadyReacted) {
        const nextUsers = users.filter((u) => u !== activeProfile);
        if (nextUsers.length === 0) {
          delete currentMap[emoji];
        } else {
          currentMap[emoji] = nextUsers;
        }
      } else {
        currentMap[emoji] = [...users, activeProfile];
      }

      return { ...msg, reactions: currentMap };
    });

    saveMessages(updated);
    setOpenReactionPickerId(null);
  };

const handleDeleteMessage = async (msg: ChatMessage) => {
    if (msg.sender !== activeProfile) return;
    const next = messages.filter((m) => m.id !== msg.id);
    setMessages(next);
    try {
      localStorage.setItem("csaladi-chat-uzenetek", JSON.stringify(next));
    } catch {}
    const { error } = await supabase.from("chat_messages").delete().eq("id", msg.id);
    if (error) console.error("chat_messages delete:", error);
  };

  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!todoTitle.trim()) return;

    const newTodo: TodoItem = {
      id: `todo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: todoTitle.trim(),
      note: todoNote.trim(),
      assignee: todoAssignee,
      dueDate: todoDueDate,
      urgency: todoUrgency,
      createdAt: formatNowTime(),
      createdBy: activeProfile,
      completed: false,
      completedAt: null,
    };

    saveTodos([newTodo, ...todos]);
    setTodoTitle("");
    setTodoNote("");
    setTodoUrgency(2);
    setTodoSection("active");
    setShowNewTodoForm(false);
  };

  const canCheckTodo = (todo: TodoItem): boolean => {
    if (todo.assignee === "Mindenki") return true;
    return todo.assignee === activeProfile;
  };

  const canDeleteTodo = (todo: TodoItem): boolean => {
    return todo.createdBy === activeProfile;
  };

  const handleCompleteTodo = (todo: TodoItem) => {
    if (!canCheckTodo(todo) || todo.completed) return;
    const updated = todos.map((item) =>
      item.id === todo.id
        ? { ...item, completed: true, completedAt: Date.now() }
        : item
    );
    saveTodos(updated);
  };

  const handleRecallTodo = (todo: TodoItem) => {
    if (!canCheckTodo(todo) || !todo.completed) return;
    const updated = todos.map((item) =>
      item.id === todo.id
        ? { ...item, completed: false, completedAt: null }
        : item
    );
    saveTodos(updated);
  };

const handleDeleteTodo = async (todo: TodoItem) => {
    if (!canDeleteTodo(todo)) return;
    await saveTodos(todos.filter((item) => item.id !== todo.id));
    await supabase.from("todos").delete().eq("id", todo.id);
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed) return;

    const folder: CloudFolder = {
      id: `folder-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      parentId: currentFolderId,
    };

    setFolders((prev) => [...prev, folder]);
    setNewFolderName("");
    setShowNewFolderInput(false);
    setCloudNotice(null);

    try {
      await putFolderInDb(folder);
      const { error } = await supabase.from("cloud_folders").upsert({
        id: folder.id,
        name: folder.name,
        parent_id: folder.parentId,
      });
      if (error) console.error("cloud_folders upsert:", error);
    } catch {
      setCloudNotice("Nem sikerült menteni az új mappát.");
    }
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files;
    if (!selected || selected.length === 0) return;

    setCloudNotice(null);
    const createdItems: CloudFileItem[] = [];

    for (let i = 0; i < selected.length; i++) {
      const f = selected[i];
      try {
        const dataUrl = await readFileAsDataUrl(f);
        const item: CloudFileItem = {
          id: `file-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          name: f.name,
          mimeType: f.type || "application/octet-stream",
          size: f.size,
          folderId: currentFolderId,
          dataUrl,
          createdAt: formatNowTime(),
          uploadedBy: activeProfile,
        };
        await putFileInDb(item);
        const { error } = await supabase.from("cloud_files").upsert({
          id: item.id,
          name: item.name,
          mime_type: item.mimeType,
          size: item.size,
          folder_id: item.folderId,
          data_url: item.dataUrl,
          created_at: item.createdAt,
          uploaded_by: item.uploadedBy,
        });
    if (error) console.error("cloud_files upsert:", error);
        createdItems.push(item);
      } catch {
        setCloudNotice(`Nem sikerült feltölteni: ${f.name}`);
      }
    }

    if (createdItems.length > 0) {
      setFiles((prev) => [...prev, ...createdItems]);
    }
    e.target.value = "";
  };

  const handleDeleteFolder = async (folderId: string) => {
    const toDeleteIds = new Set<string>();
    const collect = (id: string) => {
      toDeleteIds.add(id);
      folders
        .filter((f) => f.parentId === id)
        .forEach((child) => collect(child.id));
    };
    collect(folderId);

    const prevFolders = folders;
    const prevFiles = files;

    setFolders((prev) => prev.filter((f) => !toDeleteIds.has(f.id)));
    setFiles((prev) => prev.filter((file) => !file.folderId || !toDeleteIds.has(file.folderId)));
    if (currentFolderId && toDeleteIds.has(currentFolderId)) {
      setCurrentFolderId(null);
    }

    try {
      await deleteFolderAndContentsFromDb(folderId, prevFolders, prevFiles);
      const { error: fErr } = await supabase
        .from("cloud_files")
        .delete()
        .in("id", prevFiles.filter((file) => file.folderId && toDeleteIds.has(file.folderId)).map((file) => file.id));
      if (fErr) console.error("cloud_files folder delete:", fErr);

      const { error: dErr } = await supabase.from("cloud_folders").delete().in("id", Array.from(toDeleteIds));
      if (dErr) console.error("cloud_folders delete:", dErr);
    } catch {
      setCloudNotice("Nem sikerült törölni a mappát.");
    }
  };

  const handleDeleteFile = async (file: CloudFileItem) => {
    if (file.uploadedBy !== activeProfile) return;
    setFiles((prev) => prev.filter((f) => f.id !== file.id));
    if (previewFile?.id === file.id) {
      setPreviewFile(null);
    }
    try {
      await deleteFileFromDb(file.id);
      const { error } = await supabase.from("cloud_files").delete().eq("id", file.id);
      if (error) console.error("cloud_files delete:", error);
    } catch {
      setCloudNotice("Nem sikerült törölni a fájlt.");
    }
  };

  const getBreadcrumb = (): CloudFolder[] => {
    const chain: CloudFolder[] = [];
    let cursorId = currentFolderId;
    while (cursorId) {
      const found = folders.find((f) => f.id === cursorId);
      if (!found) break;
      chain.unshift(found);
      cursorId = found.parentId;
    }
    return chain;
  };

  const todayKey = formatDateKey(new Date());

  const handlePrev = () => {
    if (viewMode === "month") {
      setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    } else {
      const prevWeek = new Date(currentDate);
      prevWeek.setDate(prevWeek.getDate() - 7);
      setCurrentDate(prevWeek);
    }
  };

  const handleNext = () => {
    if (viewMode === "month") {
      setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    } else {
      const nextWeek = new Date(currentDate);
      nextWeek.setDate(nextWeek.getDate() + 7);
      setCurrentDate(nextWeek);
    }
  };

  const getWeekDays = (): { date: Date; dayName: string }[] => {
    const monday = getMonday(currentDate);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return { date: d, dayName: HET_NAP_NEVEK[i] };
    });
  };

  const getMonthDays = (): { date: Date; inCurrentMonth: boolean }[] => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDayOfMonth = new Date(year, month, 1);
    const startMonday = getMonday(firstDayOfMonth);
    const lastDayOfMonth = new Date(year, month + 1, 0);

    const days: { date: Date; inCurrentMonth: boolean }[] = [];
    const cursor = new Date(startMonday);

    while (cursor <= lastDayOfMonth || days.length % 7 !== 0) {
      days.push({
        date: new Date(cursor),
        inCurrentMonth: cursor.getMonth() === month,
      });
      cursor.setDate(cursor.getDate() + 1);
    }
    return days;
  };

  const weekDays = getWeekDays();
  const monthDays = getMonthDays();
  const selectedDayEntries = selectedDateKey
    ? entries.filter((item) => item.date === selectedDateKey)
    : [];

  const headerTitle =
    viewMode === "month"
      ? `${currentDate.getFullYear()}. ${HONAPOK[currentDate.getMonth()]}`
      : (() => {
          const mon = getMonday(currentDate);
          const sun = new Date(mon);
          sun.setDate(mon.getDate() + 6);
          return `${mon.getMonth() + 1}. ${mon.getDate()}. – ${sun.getMonth() + 1}. ${sun.getDate()}.`;
        })();

  const isDark = theme === "dark";
  const acc = getAccentClasses(accent, isDark);
  const currentProfileColorId = profileColors[activeProfile] ?? "blue";
  const currentProfileColor = getColorStyle(currentProfileColorId);
  const visibleFolders = folders.filter((f) => f.parentId === currentFolderId);
  const visibleFiles = files.filter((file) => file.folderId === currentFolderId);
  const breadcrumb = getBreadcrumb();

  const nowMs = Date.now();
  const validTodos = pruneExpiredCompletedTodos(todos, nowMs);
  const activeTodos = validTodos.filter((t) => !t.completed);
  const completedTodos = validTodos.filter((t) => t.completed);

  const sectionTodos = todoSection === "active" ? activeTodos : completedTodos;
  const filteredTodos = sectionTodos.filter((item) => {
    const matchesAssignee = todoFilter === "all" || item.assignee === todoFilter;
    const itemUrgency = item.urgency ?? 2;
    const matchesUrgency = todoUrgencyFilter === "all" || itemUrgency === todoUrgencyFilter;
    return matchesAssignee && matchesUrgency;
  });

  const glassCard = isDark
    ? "bg-slate-900/65 backdrop-blur-xl border-white/15 text-slate-100 shadow-lg shadow-black/25"
    : "bg-white/70 backdrop-blur-xl border-white/70 text-slate-900 shadow-lg shadow-slate-900/5";
  const glassSoft = isDark
    ? "bg-slate-800/55 backdrop-blur-md border-white/10 text-slate-100"
    : "bg-white/55 backdrop-blur-md border-white/60 text-slate-900";
  const glassInput = isDark
    ? "bg-slate-950/60 backdrop-blur-md border-white/15 text-slate-100 placeholder:text-slate-400 focus:outline-none " + acc.focus
    : "bg-white/75 backdrop-blur-md border-white/80 text-slate-900 placeholder:text-slate-400 focus:bg-white/95 focus:outline-none " + acc.focus;
  const neutralPill = isDark
    ? "bg-slate-800/60 backdrop-blur-md text-slate-200 border-white/15 hover:bg-slate-700/70"
    : "bg-white/65 backdrop-blur-md text-slate-700 border-white/75 hover:bg-white/90";
  const mutedText = isDark ? "text-slate-300/80" : "text-slate-600";
  const subtleText = isDark ? "text-slate-400/80" : "text-slate-400";
  const dividerClass = isDark ? "border-white/10" : "border-slate-900/10";

  return (
    <div
      className={`min-h-screen flex flex-col pb-24 relative overflow-x-hidden transition-colors ${
        isDark
          ? "bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-100"
          : "bg-gradient-to-br from-sky-100/70 via-slate-100 to-indigo-100/60 text-slate-900"
      }`}
    >
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className={`absolute -top-24 -left-24 w-80 h-80 rounded-full blur-3xl opacity-35 ${acc.dot}`} />
        <div className={`absolute top-1/3 -right-24 w-72 h-72 rounded-full blur-3xl opacity-25 ${isDark ? "bg-sky-500" : "bg-white"}`} />
        <div className={`absolute bottom-16 left-1/4 w-80 h-80 rounded-full blur-3xl opacity-25 ${acc.dot}`} />
      </div>

      <header
        className={`sticky top-0 z-20 px-4 py-2.5 border-b backdrop-blur-xl ${
          isDark ? "bg-slate-900/70 border-white/15" : "bg-white/70 border-white/70"
        }`}
      >
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleGoHome}
            className="group flex items-center gap-2.5 min-w-0 text-left"
            title="Ugrás a kezdőlapra"
          >
            <BrandLogo accent={accent} isDark={isDark} />
            <span className={`text-sm sm:text-base font-bold truncate ${acc.text}`}>
              {activeTab === "naptar" && "Naptár"}
              {activeTab === "chat" && "Chat"}
              {activeTab === "felho" && "Felhő"}
              {activeTab === "teendok" && "Teendők"}
            </span>
          </button>

          <div className="relative shrink-0" ref={profileMenuRef}>
            <button
              type="button"
              onClick={() => setProfileMenuOpen((prev) => !prev)}
              className={`flex items-center gap-2 rounded-full border pl-1.5 pr-3 py-1 transition ${neutralPill}`}
              title="Profil, megjelenés és szín beállítása"
            >
              <ProfileAvatar
                person={activeProfile}
                colorId={currentProfileColorId}
                isDark={isDark}
                size="md"
              />
              <span className="text-xs font-semibold">{activeProfile}</span>
              <span className={`text-[10px] ${subtleText}`}>▼</span>
            </button>

            {profileMenuOpen && (
              <div className={`absolute right-0 mt-2 w-80 rounded-3xl border p-4 space-y-4 z-30 ${glassCard}`}>
                <div className="space-y-2">
                  <p className={`text-xs font-semibold ${mutedText}`}>Megjelenés</p>
                  <div
                    className={`grid grid-cols-2 gap-1.5 p-1 rounded-full border ${
                      isDark ? "bg-slate-950/60 border-white/10" : "bg-white/50 border-white/70"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectTheme("light")}
                      className={`py-1.5 rounded-full text-xs font-semibold transition border ${
                        !isDark ? acc.solid : "border-transparent text-slate-300 hover:text-white"
                      }`}
                    >
                      Világos
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectTheme("dark")}
                      className={`py-1.5 rounded-full text-xs font-semibold transition border ${
                        isDark ? acc.solid : "border-transparent text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Sötét
                    </button>
                  </div>
                </div>

                <div className={`space-y-2 pt-3 border-t ${dividerClass}`}>
                  <div className="flex items-center justify-between">
                    <p className={`text-xs font-semibold ${mutedText}`}>Kiemelő szín</p>
                    <span className={`text-[11px] ${subtleText}`}>
                      {KIEMELO_SZINEK.find((s) => s.id === accent)?.label}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {KIEMELO_SZINEK.map((item) => {
                      const selected = accent === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectAccent(item.id)}
                          className={`px-2.5 py-1.5 rounded-full text-xs font-semibold transition border flex items-center justify-center gap-1.5 ${
                            selected ? acc.solid : neutralPill
                          }`}
                        >
                          <span className={`w-2.5 h-2.5 rounded-full ${item.dotClass} border border-white/60`} />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className={`space-y-2 pt-3 border-t ${dividerClass}`}>
                  <p className={`text-xs font-semibold ${mutedText}`}>Aktív profil</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {CSALADTAGOK.map((tag) => {
                      const isSelected = activeProfile === tag;
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => handleSelectProfile(tag)}
                          className={`px-2.5 py-1.5 rounded-full text-xs font-semibold transition flex items-center gap-2 text-left border ${
                            isSelected ? acc.solid : neutralPill
                          }`}
                        >
                          <ProfileAvatar
                            person={tag}
                            colorId={profileColors[tag] ?? "blue"}
                            isDark={isDark}
                            size="sm"
                          />
                          <span className="truncate">{tag}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className={`space-y-2 pt-3 border-t ${dividerClass}`}>
                  <div className="flex items-center justify-between">
                    <p className={`text-xs font-semibold ${mutedText}`}>{activeProfile} buborékszíne</p>
                    <span className={`text-[11px] ${subtleText}`}>{currentProfileColor.label}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    {SZINEK.map((szin) => {
                      const isColorSelected = currentProfileColorId === szin.id;
                      return (
                        <button
                          key={szin.id}
                          type="button"
                          onClick={() => handleSelectColor(szin.id)}
                          title={szin.label}
                          className={`w-6 h-6 rounded-full ${szin.swatchClass} border border-white/50 transition ${
                            isColorSelected ? `ring-2 ring-offset-2 scale-110 ${acc.ring}` : "opacity-75 hover:opacity-100"
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 p-4 max-w-5xl w-full mx-auto flex flex-col">
        {activeTab === "naptar" && (
          <div className="flex-1 flex flex-col gap-4">
            <div className={`rounded-3xl border p-3.5 flex flex-wrap items-center justify-between gap-2 ${glassCard}`}>
              <div className="flex items-center gap-2">
                <button type="button" onClick={handlePrev} className={`px-3.5 py-1.5 rounded-full border text-sm font-medium transition ${neutralPill}`}>
                  ←
                </button>
                <span className="font-semibold text-base min-w-[145px] text-center">{headerTitle}</span>
                <button type="button" onClick={handleNext} className={`px-3.5 py-1.5 rounded-full border text-sm font-medium transition ${neutralPill}`}>
                  →
                </button>
                <button type="button" onClick={() => setCurrentDate(new Date())} className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${acc.softBtn}`}>
                  Ma
                </button>
              </div>

              <div className={`flex rounded-full p-1 border ${isDark ? "bg-slate-950/60 border-white/10" : "bg-white/55 border-white/75"}`}>
                <button
                  type="button"
                  onClick={() => setViewMode("month")}
                  className={`px-3.5 py-1 rounded-full text-xs font-semibold transition border ${
                    viewMode === "month" ? acc.solid : `border-transparent ${mutedText}`
                  }`}
                >
                  Hónap
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("week")}
                  className={`px-3.5 py-1 rounded-full text-xs font-semibold transition border ${
                    viewMode === "week" ? acc.solid : `border-transparent ${mutedText}`
                  }`}
                >
                  Hét
                </button>
              </div>
            </div>

            {viewMode === "month" ? (
              <div className={`flex-1 min-h-[calc(100vh-14.5rem)] rounded-3xl border p-3 sm:p-4 flex flex-col ${glassCard}`}>
                <div className="grid grid-cols-7 gap-1.5 mb-2">
                  {NAPOK.map((nap) => (
                    <div key={nap} className={`py-1.5 text-center text-xs font-semibold rounded-full border ${glassSoft} ${mutedText}`}>
                      {nap}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1.5 flex-1 auto-rows-fr">
                  {monthDays.map(({ date, inCurrentMonth }) => {
                    const key = formatDateKey(date);
                    const dayEntries = entries.filter((item) => item.date === key);
                    const isToday = key === todayKey;

                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setSelectedDateKey(key)}
                        className={`rounded-2xl border p-2 text-left flex flex-col justify-between min-h-[84px] backdrop-blur-md transition ${acc.hoverDay} ${
                          isDark
                            ? inCurrentMonth
                              ? "bg-slate-950/45 border-white/10"
                              : "bg-slate-900/30 border-white/5 text-slate-500"
                            : inCurrentMonth
                            ? "bg-white/55 border-white/75"
                            : "bg-white/30 border-white/50 text-slate-400"
                        }`}
                      >
                        <span
                          className={`inline-flex items-center justify-center w-6 h-6 text-xs font-semibold rounded-full ${
                            isToday ? `${acc.dot} text-white shadow-2xs` : inCurrentMonth ? "" : subtleText
                          }`}
                        >
                          {date.getDate()}
                        </span>

                        <div className="mt-1 space-y-1 w-full">
                          {dayEntries.slice(0, 2).map((item) => (
                            <div key={item.id} className={`text-[11px] rounded-full px-2 py-0.5 truncate font-medium border ${acc.chip}`}>
                              {item.title}
                            </div>
                          ))}
                          {dayEntries.length > 2 && (
                            <div className={`text-[10px] pl-1 ${subtleText}`}>
                              +{dayEntries.length - 2} további
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className={`flex-1 min-h-[calc(100vh-14.5rem)] rounded-3xl border p-3 sm:p-4 flex flex-col gap-2.5 ${glassCard}`}>
                {weekDays.map(({ date, dayName }) => {
                  const key = formatDateKey(date);
                  const dayEntries = entries.filter((item) => item.date === key);
                  const isToday = key === todayKey;

                  return (
                    <div
                      key={key}
                      onClick={() => setSelectedDateKey(key)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedDateKey(key);
                        }
                      }}
                      className={`flex-1 rounded-2xl border p-3 backdrop-blur-md transition flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 cursor-pointer ${acc.hoverDay} ${
                        isDark ? "bg-slate-950/45 border-white/10" : "bg-white/55 border-white/75"
                      }`}
                    >
                      <div className="flex items-center gap-3 shrink-0 min-w-[140px]">
                        <span
                          className={`inline-flex items-center justify-center w-8 h-8 text-xs font-bold rounded-full shrink-0 ${
                            isToday ? `${acc.dot} text-white shadow-2xs` : `border ${glassSoft}`
                          }`}
                        >
                          {date.getDate()}
                        </span>
                        <div>
                          <p className="text-xs font-bold">{dayName}</p>
                          <p className={`text-[11px] ${subtleText}`}>
                            {date.getMonth() + 1}. {date.getDate()}.
                          </p>
                        </div>
                      </div>

                      <div className="flex-1 flex flex-wrap items-center gap-1.5">
                        {dayEntries.length === 0 ? (
                          <span className={`text-xs italic ${subtleText}`}>Nincs bejegyzés — kattints a hozzáadáshoz</span>
                        ) : (
                          dayEntries.map((item) => (
                            <div
                              key={item.id}
                              className={`text-xs rounded-2xl px-3 py-1 font-medium border max-w-full ${acc.chip}`}
                            >
                              <span className="font-semibold">{item.title}</span>
                              {item.content && (
                                <span className={`ml-1.5 text-[11px] ${mutedText}`}>— {item.content}</span>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === "chat" && (
          <div className={`rounded-3xl border flex flex-col h-[calc(100vh-9.5rem)] overflow-hidden ${glassCard}`}>
          <div className={`px-4 py-2 border-b flex items-center justify-between gap-2 ${dividerClass} ${isDark ? "bg-slate-900/40" : "bg-white/40"}`}>
              <span className={`text-xs font-semibold ${mutedText}`}>Családi chat</span>
              <ClearOldChatButton
                supabase={supabase}
                onCleared={() => setMessages([])}
              />
            </div>  
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
              {messages.map((m) => {
                const isOwn = m.sender === activeProfile;
                const style = getColorStyle(m.colorId);
                const bubbleStyle = isDark ? style.darkBubbleClass : style.lightBubbleClass;
                const badgeStyle = isDark ? style.darkBadgeClass : style.lightBadgeClass;
                const reactionsMap = m.reactions ?? {};
                const reactionEntries = Object.entries(reactionsMap).filter(([, users]) => users.length > 0);
                const pickerOpen = openReactionPickerId === m.id;

                return (
                  <div key={m.id} className={`flex items-end gap-2 ${isOwn ? "justify-end" : "justify-start"}`}>
                    {!isOwn && (
                      <ProfileAvatar person={m.sender} colorId={m.colorId} isDark={isDark} size="md" />
                    )}

                    <div className={`max-w-[78%] flex flex-col gap-1 ${isOwn ? "items-end" : "items-start"}`}>
                      <div className={`border backdrop-blur-md rounded-3xl px-4 py-2.5 space-y-1 shadow-sm ${bubbleStyle}`}>
                        <div className="flex items-center justify-between gap-3 text-[11px]">
                          <div className="flex items-center gap-1.5">
                            <span className={`font-bold ${badgeStyle}`}>{m.sender}</span>
                            <span className={mutedText}>• {m.time}</span>
                          </div>
                          {isOwn && (
                            <button
                              type="button"
                              onClick={() => handleDeleteMessage(m)}
                              className={`font-semibold px-1.5 py-0.5 rounded-full transition ${
                                isDark ? "text-slate-300 hover:text-rose-300" : "text-slate-500 hover:text-red-600"
                              }`}
                              title="Üzenet törlése"
                            >
                              Törlés
                            </button>
                          )}
                        </div>
                        <p className="text-sm whitespace-pre-wrap break-words">{m.text}</p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 px-1 relative">
                        {reactionEntries.map(([emoji, users]) => {
                          const mine = users.includes(activeProfile);
                          return (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => handleToggleReaction(m.id, emoji)}
                              title={users.join(", ")}
                              className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border transition ${
                                mine ? acc.chip : neutralPill
                              }`}
                            >
                              <span>{emoji}</span>
                              <span className="text-[11px] font-semibold">{users.length}</span>
                            </button>
                          );
                        })}

                        <button
                          type="button"
                          onClick={() => setOpenReactionPickerId(pickerOpen ? null : m.id)}
                          title="Reakció hozzáadása"
                          aria-label="Reakció hozzáadása"
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-full border text-xs font-bold transition ${neutralPill}`}
                        >
                          +
                        </button>

                        {pickerOpen && (
                          <div
                            className={`flex items-center gap-1 rounded-full border px-2 py-1 z-20 ${glassCard}`}
                          >
                            {GYORS_EMOJIK.map((emoji) => {
                              const mine = (reactionsMap[emoji] ?? []).includes(activeProfile);
                              return (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() => handleToggleReaction(m.id, emoji)}
                                  className={`w-7 h-7 rounded-full flex items-center justify-center text-sm transition ${
                                    mine ? acc.chip : isDark ? "hover:bg-white/10" : "hover:bg-white/80"
                                  }`}
                                >
                                  {emoji}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>

                    {isOwn && (
                      <ProfileAvatar person={m.sender} colorId={m.colorId} isDark={isDark} size="md" />
                    )}
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleSendMessage}
              className={`border-t p-3 flex items-center gap-2 backdrop-blur-md ${dividerClass} ${isDark ? "bg-slate-900/50" : "bg-white/45"}`}
            >
              <ProfileAvatar
                person={activeProfile}
                colorId={currentProfileColorId}
                isDark={isDark}
                size="lg"
              />
              <input
                type="text"
                placeholder={`Üzenet mint ${activeProfile}...`}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                className={`flex-1 rounded-full border px-4 py-2 text-sm ${glassInput}`}
              />
              <button
                type="submit"
                disabled={!chatInput.trim()}
                className={`font-semibold text-sm px-5 py-2 rounded-full border disabled:opacity-40 transition ${acc.solid}`}
              >
                Küldés
              </button>
            </form>
          </div>
        )}

        {activeTab === "felho" && (
          <div className="flex-1 flex flex-col gap-4">
            <div className={`rounded-3xl border p-3.5 space-y-3 ${glassCard}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 text-sm">
                  <button
                    type="button"
                    onClick={() => setCurrentFolderId(null)}
                    className={`px-3 py-1 rounded-full font-semibold transition border ${
                      currentFolderId === null ? acc.solid : neutralPill
                    }`}
                  >
                    Felhő
                  </button>
                  {breadcrumb.map((folder) => (
                    <React.Fragment key={folder.id}>
                      <span className={subtleText}>/</span>
                      <button
                        type="button"
                        onClick={() => setCurrentFolderId(folder.id)}
                        className={`px-3 py-1 rounded-full font-semibold transition border ${
                          currentFolderId === folder.id ? acc.solid : neutralPill
                        }`}
                      >
                        {folder.name}
                      </button>
                    </React.Fragment>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {currentFolderId !== null && (
                    <button
                      type="button"
                      onClick={() => {
                        const parent = folders.find((f) => f.id === currentFolderId)?.parentId ?? null;
                        setCurrentFolderId(parent);
                      }}
                      className={`px-3.5 py-1.5 rounded-full border text-xs font-semibold transition ${neutralPill}`}
                    >
                      ← Vissza
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setShowNewFolderInput((prev) => !prev);
                      setNewFolderName("");
                    }}
                    className={`px-3.5 py-1.5 rounded-full border text-xs font-semibold transition ${neutralPill}`}
                  >
                    + Új mappa
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className={`px-4 py-1.5 rounded-full border text-xs font-semibold transition ${acc.solid}`}
                  >
                    + Fájlok feltöltése
                  </button>
                  <input ref={fileInputRef} type="file" multiple onChange={handleUploadFiles} className="hidden" />
                </div>
              </div>

              {showNewFolderInput && (
                <form onSubmit={handleCreateFolder} className={`flex flex-wrap items-center gap-2 pt-3 border-t ${dividerClass}`}>
                  <input
                    type="text"
                    placeholder="Mappa neve (pl. Nyaralás, Rajzok, Iratok)..."
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    autoFocus
                    className={`flex-1 min-w-[200px] rounded-full border px-4 py-1.5 text-sm ${glassInput}`}
                  />
                  <button
                    type="submit"
                    disabled={!newFolderName.trim()}
                    className={`px-4 py-1.5 rounded-full border text-xs font-semibold disabled:opacity-40 transition ${acc.solid}`}
                  >
                    Létrehozás
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNewFolderInput(false)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition ${neutralPill}`}
                  >
                    Mégse
                  </button>
                </form>
              )}

              {cloudNotice && (
                <p
                  className={`text-xs rounded-2xl border backdrop-blur-md px-3.5 py-2 ${
                    isDark ? "text-amber-200 bg-amber-500/15 border-amber-400/30" : "text-amber-800 bg-amber-500/15 border-amber-400/40"
                  }`}
                >
                  {cloudNotice}
                </p>
              )}
            </div>

            <div className={`flex-1 min-h-[calc(100vh-15.5rem)] rounded-3xl border p-4 flex flex-col ${glassCard}`}>
              {visibleFolders.length === 0 && visibleFiles.length === 0 ? (
                <div className={`flex-1 flex flex-col items-center justify-center text-center ${mutedText}`}>
                  <p className="text-sm font-medium">A felhő üres, nincsenek fájlok</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 content-start">
                  {visibleFolders.map((folder) => (
                    <div
                      key={folder.id}
                      className={`rounded-3xl border p-3.5 flex flex-col justify-between backdrop-blur-md transition ${glassSoft} ${acc.hoverDay}`}
                    >
                      <button type="button" onClick={() => setCurrentFolderId(folder.id)} className="text-left flex items-center gap-2.5 py-2">
                        <span className={`inline-flex items-center justify-center w-9 h-9 rounded-full font-bold text-[10px] shrink-0 border ${acc.chip}`}>
                          MAPPA
                        </span>
                        <span className="font-semibold text-sm truncate">{folder.name}</span>
                      </button>

                      <div className={`flex items-center justify-between pt-2 border-t text-[11px] ${dividerClass} ${mutedText}`}>
                        <span>Mappa</span>
                        <button
                          type="button"
                          onClick={() => handleDeleteFolder(folder.id)}
                          className={`font-medium transition ${isDark ? "text-slate-400 hover:text-rose-300" : "text-slate-500 hover:text-red-600"}`}
                        >
                          Törlés
                        </button>
                      </div>
                    </div>
                  ))}

                  {visibleFiles.map((file) => {
                    const isImage = file.mimeType.startsWith("image/");
                    const canDelete = file.uploadedBy === activeProfile;

                    return (
                      <div key={file.id} className={`rounded-3xl border overflow-hidden flex flex-col justify-between ${glassSoft}`}>
                        <button type="button" onClick={() => setPreviewFile(file)} className="text-left flex-1 flex flex-col">
                          {isImage ? (
                            <div className={`h-36 w-full overflow-hidden ${isDark ? "bg-slate-950/50" : "bg-white/50"}`}>
                              <img src={file.dataUrl} alt={file.name} className="w-full h-full object-cover hover:scale-103 transition" />
                            </div>
                          ) : (
                            <div className={`h-36 w-full flex flex-col items-center justify-center p-3 border-b ${dividerClass} ${isDark ? "bg-slate-950/35" : "bg-white/40"}`}>
                              <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase border ${acc.chip}`}>
                                {file.name.includes(".") ? file.name.split(".").pop() : "FÁJL"}
                              </span>
                              <span className={`text-[11px] mt-1.5 ${subtleText}`}>Kattints a megnyitáshoz</span>
                            </div>
                          )}

                          <div className="p-3.5 space-y-1">
                            <p className="text-xs font-semibold truncate">{file.name}</p>
                            <div className={`flex items-center gap-1.5 text-[11px] ${mutedText}`}>
                              <ProfileAvatar
                                person={file.uploadedBy}
                                colorId={profileColors[file.uploadedBy] ?? "blue"}
                                isDark={isDark}
                                size="sm"
                              />
                              <span>
                                Feltöltötte: <span className="font-semibold">{file.uploadedBy}</span>
                              </span>
                            </div>
                            <p className={`text-[11px] ${subtleText}`}>
                              {formatFileSize(file.size)} • {file.createdAt}
                            </p>
                          </div>
                        </button>

                        <div className={`px-3.5 py-2 border-t flex items-center justify-between text-[11px] ${dividerClass} ${isDark ? "bg-slate-950/30" : "bg-white/40"}`}>
                          <a href={file.dataUrl} download={file.name} className={`hover:underline font-semibold ${acc.link}`}>
                            Letöltés
                          </a>
                          {canDelete ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteFile(file)}
                              className={`font-medium transition ${isDark ? "text-slate-400 hover:text-rose-300" : "text-slate-500 hover:text-red-600"}`}
                            >
                              Törlés
                            </button>
                          ) : (
                            <span className={subtleText}>Csak {file.uploadedBy} törölheti</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "teendok" && (
          <div className="space-y-4">
            <div className={`rounded-3xl border p-3.5 flex items-center justify-between gap-3 ${glassCard}`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <ProfileAvatar
                  person={activeProfile}
                  colorId={currentProfileColorId}
                  isDark={isDark}
                  size="lg"
                />
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold truncate">Családi teendők</h2>
                  <p className={`text-xs truncate ${mutedText}`}>
                    Aktív profil: <span className="font-semibold">{activeProfile}</span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowNewTodoForm((prev) => !prev)}
                aria-label={showNewTodoForm ? "Új teendő űrlap bezárása" : "Új teendő hozzáadása"}
                title={showNewTodoForm ? "Bezárás" : "Új teendő"}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-xs font-semibold transition shrink-0 ${
                  showNewTodoForm ? neutralPill : acc.solid
                }`}
              >
                <span className="text-base leading-none font-bold">
                  {showNewTodoForm ? "−" : "+"}
                </span>
                <span>{showNewTodoForm ? "Bezárás" : "Új teendő"}</span>
              </button>
            </div>

            {showNewTodoForm && (
              <form onSubmit={handleAddTodo} className={`rounded-3xl border p-4 space-y-3.5 ${glassCard}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold">Új teendő felvétele ({activeProfile} néven)</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    placeholder="Teendő címe..."
                    value={todoTitle}
                    onChange={(e) => setTodoTitle(e.target.value)}
                    autoFocus
                    className={`sm:col-span-2 rounded-full border px-4 py-2 text-sm ${glassInput}`}
                  />
                  <div className="flex flex-col gap-1">
                    <label className={`text-[11px] font-medium px-2 ${mutedText}`}>Határidő (meddig kell)</label>
                    <input
                      type="date"
                      value={todoDueDate}
                      onChange={(e) => setTodoDueDate(e.target.value)}
                      className={`rounded-full border px-3.5 py-1.5 text-sm ${glassInput}`}
                    />
                  </div>
                </div>

                <input
                  type="text"
                  placeholder="Rövid megjegyzés (nem kötelező)..."
                  value={todoNote}
                  onChange={(e) => setTodoNote(e.target.value)}
                  className={`w-full rounded-full border px-4 py-2 text-sm ${glassInput}`}
                />

                <div className={`rounded-2xl border p-3 space-y-2 ${glassSoft}`}>
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="todo-urgency-slider" className={`text-xs font-semibold ${mutedText}`}>
                      Sürgősség
                    </label>
                    <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${getUrgencyBadgeClass(todoUrgency, isDark)}`}>
                      {getUrgencyLabel(todoUrgency)}
                    </span>
                  </div>
                  <input
                    id="todo-urgency-slider"
                    type="range"
                    min={1}
                    max={5}
                    step={1}
                    value={todoUrgency}
                    onChange={(e) => setTodoUrgency(Number(e.target.value))}
                    className="w-full cursor-pointer"
                  />
                  <div className={`flex justify-between text-[10px] px-0.5 ${subtleText}`}>
                    <span>1 Alacsony</span>
                    <span>2 Normál</span>
                    <span>3 Fontos</span>
                    <span>4 Sürgős</span>
                    <span>5 Azonnali</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`text-xs font-medium mr-1 ${mutedText}`}>Kinek szól:</span>
                    {CIMZETTEK.map((person) => {
                      const active = todoAssignee === person;
                      return (
                        <button
                          key={person}
                          type="button"
                          onClick={() => setTodoAssignee(person)}
                          className={`px-3 py-1 rounded-full text-xs font-semibold transition border ${active ? acc.solid : neutralPill}`}
                        >
                          {person}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowNewTodoForm(false)}
                      className={`font-medium text-xs px-4 py-2 rounded-full border transition ${neutralPill}`}
                    >
                      Mégse
                    </button>
                    <button
                      type="submit"
                      disabled={!todoTitle.trim()}
                      className={`font-semibold text-sm px-5 py-2 rounded-full border disabled:opacity-40 transition ${acc.solid}`}
                    >
                      + Hozzáadás
                    </button>
                  </div>
                </div>
              </form>
            )}

            <div className={`flex flex-wrap items-center justify-between gap-2 rounded-full border p-1.5 ${glassCard}`}>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setTodoSection("active")}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold transition border ${
                    todoSection === "active" ? acc.solid : `border-transparent ${mutedText}`
                  }`}
                >
                  Aktív teendők ({activeTodos.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTodoSection("completed")}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold transition border ${
                    todoSection === "completed" ? acc.solid : `border-transparent ${mutedText}`
                  }`}
                >
                  Befejezett ({completedTodos.length})
                </button>
              </div>

              {todoSection === "completed" && (
                <span className={`text-[11px] px-3 ${mutedText}`}>
                  A kipipált teendők 5 napig maradnak itt, és visszahívhatók
                </span>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 px-1">
              <button
                type="button"
                onClick={() => setShowTodoFilterMenu((prev) => !prev)}
                className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold transition border ${
                  showTodoFilterMenu || todoFilter !== "all" || todoUrgencyFilter !== "all"
                    ? acc.solid
                    : neutralPill
                }`}
              >
                <span>Szűrés</span>
                {(todoFilter !== "all" || todoUrgencyFilter !== "all") && (
                  <span className="text-[10px] opacity-90">• Aktív</span>
                )}
              </button>

              {(todoFilter !== "all" || todoUrgencyFilter !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setTodoFilter("all");
                    setTodoUrgencyFilter("all");
                  }}
                  className={`text-xs font-semibold px-3 py-1 rounded-full border transition ${neutralPill}`}
                >
                  Szűrők törlése
                </button>
              )}
            </div>

            {showTodoFilterMenu && (
              <div className={`rounded-3xl border p-3.5 space-y-3 ${glassCard}`}>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`text-xs font-medium mr-1 ${mutedText}`}>Szűrés:</span>
                  <button
                    type="button"
                    onClick={() => setTodoFilter("all")}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition border ${todoFilter === "all" ? acc.solid : neutralPill}`}
                  >
                    Összes ({sectionTodos.length})
                  </button>
                  {CIMZETTEK.map((person) => {
                    const count = sectionTodos.filter((t) => t.assignee === person).length;
                    return (
                      <button
                        key={person}
                        type="button"
                        onClick={() => setTodoFilter(person)}
                        className={`px-3 py-1 rounded-full text-xs font-semibold transition border ${todoFilter === person ? acc.solid : neutralPill}`}
                      >
                        {person} ({count})
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`text-xs font-medium mr-1 ${mutedText}`}>Sürgősség:</span>
                  <button
                    type="button"
                    onClick={() => setTodoUrgencyFilter("all")}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition border ${todoUrgencyFilter === "all" ? acc.solid : neutralPill}`}
                  >
                    Mind
                  </button>
                  {[1, 2, 3, 4, 5].map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setTodoUrgencyFilter(lvl)}
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold transition border ${todoUrgencyFilter === lvl ? acc.solid : neutralPill}`}
                    >
                      {lvl} • {SURGOSSÉGI_SZINTEK[lvl]}
                    </button>
                  ))}
                </div>
              </div>
            )}    

            {filteredTodos.length === 0 ? (
              <div className={`rounded-3xl border p-10 text-center text-sm ${glassCard} ${subtleText}`}>
                {todoSection === "active" ? "Nincs megjeleníthető aktív teendő." : "Nincs befejezett teendő a befejezett nézetben."}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filteredTodos.map((todo) => {
                  const allowedToCheck = canCheckTodo(todo);
                  const allowedToDelete = canDeleteTodo(todo);

                  return (
                    <div
                      key={todo.id}
                      className={`rounded-3xl border p-4 transition flex flex-col justify-between gap-3 ${todo.completed ? glassSoft : glassCard}`}
                    >
                      <div className="flex items-start gap-3">
                        {!todo.completed ? (
                          <button
                            type="button"
                            onClick={() => handleCompleteTodo(todo)}
                            disabled={!allowedToCheck}
                            title={allowedToCheck ? "Kipipálás és áthelyezés a befejezett fülre" : `Csak ${todo.assignee} pipálhatja ki`}
                            className={`mt-0.5 w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs font-bold shrink-0 transition ${
                              allowedToCheck
                                ? isDark
                                  ? `border-white/30 bg-slate-950/50 text-transparent ${acc.checkHover}`
                                  : `border-slate-400/60 bg-white/70 text-transparent ${acc.checkHover}`
                                : isDark
                                ? "border-white/10 bg-slate-950/30 text-transparent cursor-not-allowed opacity-50"
                                : "border-slate-300/60 bg-white/40 text-transparent cursor-not-allowed opacity-60"
                            }`}
                          >
                            ✓
                          </button>
                        ) : (
                          <span className={`mt-0.5 w-6 h-6 rounded-full ${acc.dot} text-white flex items-center justify-center text-xs font-bold shrink-0 border border-white/40`}>
                            ✓
                          </span>
                        )}

                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full border backdrop-blur-md ${getAssigneePillClass(todo.assignee, isDark)}`}>
                              {todo.assignee !== "Mindenki" && (
                                <ProfileAvatar
                                  person={todo.assignee}
                                  colorId={profileColors[todo.assignee] ?? "blue"}
                                  isDark={isDark}
                                  size="sm"
                                />
                              )}
                              <span>{todo.assignee}</span>
                            </span>
                            <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border backdrop-blur-md ${getUrgencyBadgeClass(todo.urgency, isDark)}`}>
                              {getUrgencyLabel(todo.urgency)}
                            </span>
                            <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border backdrop-blur-md ${acc.chip}`}>
                              Határidő: {formatHungarianDate(todo.dueDate)}
                            </span>
                            {todo.completed && (
                              <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border backdrop-blur-md ${acc.chip}`}>
                                {formatRemainingDays(todo.completedAt, nowMs)}
                              </span>
                            )}
                          </div>

                          <h3 className={`text-sm font-bold break-words ${todo.completed ? `line-through ${mutedText}` : ""}`}>
                            {todo.title}
                          </h3>

                          {todo.note && <p className={`text-xs whitespace-pre-wrap break-words ${mutedText}`}>{todo.note}</p>}
                        </div>
                      </div>

                      <div className={`flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t text-[11px] ${dividerClass} ${subtleText}`}>
                        <span className="inline-flex items-center gap-1.5">
                          <ProfileAvatar
                            person={todo.createdBy}
                            colorId={profileColors[todo.createdBy] ?? "blue"}
                            isDark={isDark}
                            size="sm"
                          />
                          <span>
                            Kiírta: <strong>{todo.createdBy}</strong> • {todo.createdAt}
                          </span>
                        </span>

                        <div className="flex items-center gap-2.5">
                          {todo.completed && allowedToCheck && (
                            <button type="button" onClick={() => handleRecallTodo(todo)} className={`hover:underline font-semibold ${acc.link}`}>
                              Visszahívás
                            </button>
                          )}

                          {allowedToDelete && (
                            <button
                              type="button"
                              onClick={() => handleDeleteTodo(todo)}
                              className={`font-semibold transition ${isDark ? "text-slate-400 hover:text-rose-300" : "text-slate-500 hover:text-red-600"}`}
                              title="Végleges törlés"
                            >
                              Törlés
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {previewFile && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setPreviewFile(null)}>
          <div className={`rounded-3xl max-w-2xl w-full p-5 space-y-4 max-h-[88vh] flex flex-col border ${glassCard}`} onClick={(e) => e.stopPropagation()}>
            <div className={`flex items-center justify-between border-b pb-3 gap-3 ${dividerClass}`}>
              <div className="min-w-0">
                <h2 className="font-bold text-base truncate">{previewFile.name}</h2>
                <p className={`text-xs ${mutedText}`}>
                  Feltöltötte: {previewFile.uploadedBy} • {formatFileSize(previewFile.size)} • {previewFile.createdAt}
                </p>
              </div>
              <button type="button" onClick={() => setPreviewFile(null)} className={`w-8 h-8 rounded-full flex items-center justify-center font-bold shrink-0 border transition ${neutralPill}`}>
                ✕
              </button>
            </div>

            <div className={`flex-1 overflow-auto flex items-center justify-center rounded-2xl border p-3 ${glassSoft}`}>
              {previewFile.mimeType.startsWith("image/") ? (
                <img src={previewFile.dataUrl} alt={previewFile.name} className="max-h-[60vh] max-w-full object-contain rounded-2xl" />
              ) : (
                <div className="text-center space-y-3 py-8">
                  <p className="text-sm font-medium">Ez a fájltípus előnézet helyett közvetlenül letölthető.</p>
                  <a href={previewFile.dataUrl} download={previewFile.name} className={`inline-block text-sm font-semibold px-5 py-2 rounded-full border transition ${acc.solid}`}>
                    Fájl letöltése
                  </a>
                </div>
              )}
            </div>

            <div className={`flex items-center justify-between pt-2 border-t ${dividerClass}`}>
              {previewFile.uploadedBy === activeProfile ? (
                <button type="button" onClick={() => handleDeleteFile(previewFile)} className={`text-xs font-semibold hover:underline ${isDark ? "text-rose-300" : "text-red-600"}`}>
                  Fájl törlése
                </button>
              ) : (
                <span className={`text-xs ${subtleText}`}>Csak {previewFile.uploadedBy} törölheti</span>
              )}
              <a href={previewFile.dataUrl} download={previewFile.name} className={`text-xs font-semibold hover:underline ${acc.link}`}>
                Letöltés
              </a>
            </div>
          </div>
        </div>
      )}

      {selectedDateKey && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setSelectedDateKey(null)}>
          <div className={`rounded-3xl max-w-md w-full p-5 space-y-4 max-h-[85vh] flex flex-col border ${glassCard}`} onClick={(e) => e.stopPropagation()}>
            <div className={`flex items-center justify-between border-b pb-3 ${dividerClass}`}>
              <div>
                <h2 className="font-bold text-lg">{selectedDateKey.replaceAll("-", ". ")}.</h2>
                <p className={`text-xs ${mutedText}`}>Napi bejegyzések</p>
              </div>
              <button type="button" onClick={() => setSelectedDateKey(null)} className={`w-8 h-8 rounded-full flex items-center justify-center font-bold border transition ${neutralPill}`}>
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {selectedDayEntries.length === 0 ? (
                <p className={`text-sm text-center py-6 ${subtleText}`}>Még nincs bejegyzés erre a napra.</p>
              ) : (
                selectedDayEntries.map((item) => (
                  <div key={item.id} className={`rounded-3xl border backdrop-blur-md p-3.5 flex items-start justify-between gap-3 ${acc.chip}`}>
                    <div className="space-y-1">
                      <h3 className="font-semibold text-sm">{item.title}</h3>
                      {item.content && <p className={`text-sm whitespace-pre-wrap ${mutedText}`}>{item.content}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteEntry(item.id)}
                      className={`text-xs px-2 py-0.5 rounded-full transition ${isDark ? "text-slate-300 hover:text-rose-300" : "text-slate-600 hover:text-red-600"}`}
                      title="Bejegyzés törlése"
                    >
                      Törlés
                    </button>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddEntry} className={`border-t pt-3 space-y-2.5 ${dividerClass}`}>
              <input
                type="text"
                placeholder="Bejegyzés címe..."
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className={`w-full rounded-full border px-4 py-2 text-sm ${glassInput}`}
              />
              <textarea
                placeholder="Részletek (nem kötelező)..."
                rows={2}
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                className={`w-full rounded-3xl border px-4 py-2 text-sm resize-none ${glassInput}`}
              />
              <button type="submit" disabled={!newTitle.trim()} className={`w-full font-semibold text-sm py-2.5 rounded-full border disabled:opacity-40 transition ${acc.solid}`}>
                + Hozzáadás ehhez a naphoz
              </button>
            </form>
          </div>
        </div>
      )}

      <nav className="fixed bottom-3 inset-x-0 px-3 z-20 pointer-events-none">
        <div className={`pointer-events-auto max-w-md mx-auto rounded-full border p-1.5 grid grid-cols-4 gap-1 ${glassCard}`}>
          {(
            [
              { id: "naptar", label: "Naptár" },
              { id: "chat", label: "Chat" },
              { id: "felho", label: "Felhő" },
              { id: "teendok", label: "Teendők" },
            ] as const
          ).map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                title={tab.label}
                aria-label={tab.label}
                className={`py-2.5 px-3 rounded-full flex items-center justify-center transition border ${
                  isActive ? acc.solid : `border-transparent ${mutedText} ${isDark ? "hover:bg-white/10" : "hover:bg-white/60"}`
                }`}
              >
                <TabIcon tab={tab.id} />
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}