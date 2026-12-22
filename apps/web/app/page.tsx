import { Features } from "@/components/landing/features";
import { Footer } from "@/components/landing/footer";
import { Header } from "@/components/landing/header";
import { Hero } from "@/components/landing/hero";
import { LiveStrip } from "@/components/landing/live-strip";
import { CallToAction, Community, Faq, Roadmap, Rules, Security } from "@/components/landing/more";
import { Journey, Statement } from "@/components/landing/story";

export default function Home() {
  return (
    <>
      <Header />
      <main className="overflow-x-clip">
        <Hero />
        <LiveStrip />
        <Statement />
        <Features />
        <Journey />
        <Rules />
        <Community />
        <Security />
        <Roadmap />
        <Faq />
        <CallToAction />
      </main>
      <Footer />
    </>
  );
}
