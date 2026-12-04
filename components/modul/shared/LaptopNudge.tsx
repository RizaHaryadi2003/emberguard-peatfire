"use client";

import { Laptop } from "lucide-react";
import { useDict } from "@/components/i18n/LocaleProvider";

/** Ajakan di layar sempit untuk mencoba versi lengkap modul di laptop. */
export default function LaptopNudge({ className = "" }: { className?: string }) {
  const text = useDict().common.laptopNudge;
  return (
    <p className={`items-center gap-1.5 text-[11px] text-white/55 md:!hidden ${className || "flex"}`}>
      <Laptop size={13} className="shrink-0" aria-hidden="true" />
      {text}
    </p>
  );
}
