import { FilmGrain } from '@/components/layout/FilmGrain';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { SmoothScroll } from '@/components/layout/SmoothScroll';
import { About } from '@/components/sections/About';
import { Contact } from '@/components/sections/Contact';
import { Hero } from '@/components/sections/Hero';
import { Projects } from '@/components/sections/Projects';
import { Services } from '@/components/sections/Services';
import { Skills } from '@/components/sections/Skills';

export default function HomePage() {
  return (
    <SmoothScroll>
      <div className="relative min-h-screen bg-black text-white">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[120] focus:rounded-full focus:border focus:border-white/30 focus:bg-black focus:px-4 focus:py-2 focus:text-xs focus:uppercase focus:tracking-[0.2em] focus:text-white"
        >
          Skip to main content
        </a>

        <Header />

        <main id="main-content">
          <Hero />
          <About />
          <Services />
          <Projects />
          <Skills />
          <Contact />
        </main>

        <Footer />
        <FilmGrain />
      </div>
    </SmoothScroll>
  );
}
