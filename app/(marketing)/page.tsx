import Hero from "@/components/landing/Hero";
import { AntesCon, ComoFunciona, Empezar, Equipo, Faq, Footer, Producto, Programa } from "@/components/landing/Secciones";
import Contacto from "@/components/landing/Contacto";
import { CONTACT_EMAIL } from "@/lib/contacto";
import { FAQ, SITE_URL } from "@/lib/landing";

const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: "Fleter",
      url: SITE_URL,
      logo: `${SITE_URL}/logo/app-icon.svg`,
      email: CONTACT_EMAIL,
      areaServed: "AR",
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQ.map((q) => ({
        "@type": "Question",
        name: q.pregunta,
        acceptedAnswer: { "@type": "Answer", text: q.respuesta },
      })),
    },
  ],
};

export default function LandingPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
      <Hero />
      <AntesCon />
      <ComoFunciona />
      <Producto />
      <Empezar />
      <Programa />
      <Equipo />
      <Faq />
      <Contacto />
      <Footer />
    </>
  );
}
