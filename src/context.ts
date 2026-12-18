"use client";
import { createContext, useContext } from "react";
import type { State, Command } from "./domain";
type DemoContext = {
  s: State;
  send: (c: Command, message?: string) => void;
  notify: (message: string) => void;
  go: (path: string, filter?: string) => boolean;
  setUnsaved: (dirty: boolean) => void;
  filter: string;
  reset: () => void;
  tour: () => void;
};
export const Context = createContext<DemoContext | null>(null);
export function useDemo() {
  const ctx = useContext(Context);
  if (!ctx) throw Error("Missing demonstration state");
  return ctx;
}
