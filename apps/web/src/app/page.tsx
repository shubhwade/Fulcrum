import { ClientCalculator } from '@/components/ClientCalculator';

export default function Home() {
  return (
    <>
      <ClientCalculator />
      <noscript>
        <p style={{ padding: '2rem', textAlign: 'center' }}>
          This calculator runs in your browser and needs JavaScript.
        </p>
      </noscript>
    </>
  );
}
