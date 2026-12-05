"use client";

import { useEffect, useState } from "react";
import { takeAiNotice } from "@/lib/aiNotice";
import { now } from "@/lib/clock";

/** Visible when the AI reminder is due: on opening a chat, then every 3 hours while it stays open. */
export function useAiNotice(): [boolean, () => void] {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (takeAiNotice(now())) setShow(true);
    const id = window.setInterval(() => {
      if (takeAiNotice(now())) setShow(true);
    }, 60_000);
    return () => window.clearInterval(id);
  }, []);
  return [show, () => setShow(false)];
}
