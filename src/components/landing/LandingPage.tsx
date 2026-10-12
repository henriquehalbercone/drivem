"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar, Hero, LogoMarquee, PainSolution, Workflow } from "./hero";
import { ProductDemo } from "./demo";
import {
  FeaturesBento,
  CompareStrip,
  Pricing,
  Testimonials,
  FAQ,
  FinalCTA,
  Footer,
  FloatingCTA,
} from "./closing";
import { ScrollProgress, Toast } from "./ui";

export function LandingPage() {
  const router = useRouter();
  const [toastMsg, setToastMsg] = useState("");
  const [toastKey, setToastKey] = useState(0);
  const [showToast, setShowToast] = useState(false);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    setToastKey((k) => k + 1);
    setShowToast(true);
  }, []);

  useEffect(() => {
    if (!showToast) return;
    const t = setTimeout(() => setShowToast(false), 2600);
    return () => clearTimeout(t);
  }, [showToast, toastKey]);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleLogin = () => {
    router.push("/login");
  };

  const handleCta = () => {
    toast("Cadastro iniciado — 30 dias grátis");
    setTimeout(() => {
      router.push("/login");
    }, 600);
  };

  return (
    <div className="min-h-screen bg-[#060709] text-[#e8eaf0] selection:bg-[#c8f135] selection:text-[#060709]">
      <ScrollProgress />
      <Navbar onLogin={handleLogin} onCta={handleCta} />
      <main>
        <Hero onCta={handleCta} onDemo={() => scrollTo("demo")} />
        <LogoMarquee />
        <PainSolution />
        <ProductDemo toast={toast} />
        <Workflow />
        <FeaturesBento />
        <CompareStrip />
        <Pricing onCta={handleCta} />
        <Testimonials />
        <FAQ />
        <FinalCTA onCta={handleCta} onDemo={() => scrollTo("demo")} />
      </main>
      <Footer onLogin={handleLogin} />
      <FloatingCTA onCta={handleCta} />
      <Toast key={toastKey} message={toastMsg} show={showToast} />
    </div>
  );
}
