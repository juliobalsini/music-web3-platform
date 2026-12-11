"use client";

import { useEffect } from "react";

import { iniciarRum } from "@/lib/rum/cliente";

/** Liga a medição de desempenho real (RUM, #354) desta visita; nada na tela. */
export function Rum() {
  useEffect(() => iniciarRum(), []);
  return null;
}
