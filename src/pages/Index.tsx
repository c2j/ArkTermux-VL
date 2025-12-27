import { Hero } from "@/components/Hero";
import { FeaturesSection } from "@/components/FeaturesSection";
import { ModesSection } from "@/components/ModesSection";
import { Footer } from "@/components/Footer";

const Index = () => {
  return (
    <main className="min-h-screen bg-background">
      <Hero />
      <FeaturesSection />
      <ModesSection />
      <Footer />
    </main>
  );
};

export default Index;
