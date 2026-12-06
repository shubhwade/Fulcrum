import { ClientWorkbench } from '@/components/ClientWorkbench';
import { EngineSection } from '@/components/site/EngineSection';
import { Footer } from '@/components/site/Footer';
import { Hero } from '@/components/site/Hero';
import { Nav } from '@/components/site/Nav';
import { Story } from '@/components/site/Story';
import { Ticker } from '@/components/site/Ticker';

export default function Home() {
  return (
    <>
      <a
        href="#instrument"
        className="sr-only focus:not-sr-only focus:fixed focus:top-20 focus:left-4 focus:z-50 focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-ink"
      >
        Skip to calculator
      </a>
      <Nav />
      <main>
        <Hero />
        <Ticker />
        <Story />
        <div className="border-t border-line">
          <ClientWorkbench />
        </div>
        <EngineSection />
      </main>
      <Footer />
      <noscript>
        <p style={{ padding: '2rem', textAlign: 'center' }}>
          The calculator runs in your browser and needs JavaScript.
        </p>
      </noscript>
    </>
  );
}
