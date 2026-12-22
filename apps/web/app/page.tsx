import { BlockTape } from "@/components/landing/block-tape";
import { Footer } from "@/components/landing/footer";
import { Header } from "@/components/landing/header";
import { Hero } from "@/components/landing/hero";
import { Lifecycle } from "@/components/landing/lifecycle";
import { ModuleIndex } from "@/components/landing/module-index";
import { CallToAction, Faq, Honest } from "@/components/landing/more";
import { RiskLab } from "@/components/landing/risk-lab";

export default function Home() {
  return (
    <>
      <Header />
      <main className="overflow-x-clip">
        <Hero />
        <BlockTape />
        <Lifecycle />
        <RiskLab />
        <ModuleIndex />
        <Honest />
        <Faq />
        <CallToAction />
      </main>
      <Footer />
    </>
  );
}
