"use client";

import { createContext, useContext, useMemo } from "react";
import { createMockRepositories } from "./mock";
import type { Repositories } from "./repositories/interfaces";
import { createSupabaseRepositories } from "./supabase";

const ReposContext = createContext<Repositories | null>(null);

function createRepositories(): Repositories {
  const useSupabase =
    typeof window !== "undefined" &&
    !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
    !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (useSupabase) {
    return createSupabaseRepositories();
  }
  return createMockRepositories();
}

export function ReposProvider({ children }: { children: React.ReactNode }) {
  const repos = useMemo(() => createRepositories(), []);
  return (
    <ReposContext.Provider value={repos}>{children}</ReposContext.Provider>
  );
}

export function useRepos(): Repositories {
  const ctx = useContext(ReposContext);
  if (!ctx) throw new Error("useRepos must be used within ReposProvider");
  return ctx;
}
