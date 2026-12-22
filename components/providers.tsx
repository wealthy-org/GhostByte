"use client";
import { MotionConfig } from "motion/react";
import { ToastProvider } from "./toast";
import { WalletProvider } from "./wallet";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider><WalletProvider>{children}</WalletProvider></ToastProvider>
    </MotionConfig>
  );
}
