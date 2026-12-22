"use client";
import { HexField } from "./hex-field";

/** Fixed animated backdrop shared by every page. */
export function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="hex-lattice absolute inset-0" />
      <div className="orb -top-[25vh] -left-[15vw] size-[70vw]" />
      <div className="orb orb-blue top-[35vh] -right-[25vw] size-[65vw] [animation-delay:-9s]" />
      <div className="orb -bottom-[35vh] left-[15vw] size-[55vw] [animation-delay:-15s]" />
      <div className="beam" />
      <HexField />
    </div>
  );
}
