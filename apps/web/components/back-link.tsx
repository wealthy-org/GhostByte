"use client";
import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

export function BackLink() {
  const router = useRouter();
  return (
    <button onClick={() => (window.history.length > 1 ? router.back() : router.push("/app"))} className="flex items-center gap-2 text-sm text-mute hover:text-neon">
      <ArrowLeft className="size-4" />Back to app
    </button>
  );
}
