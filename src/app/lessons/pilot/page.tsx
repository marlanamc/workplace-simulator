import Pilot from './Pilot';
export const metadata = { title: 'Workplace practice | Workplace Simulator' };
export default async function PilotPage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const query = await searchParams;
  return <Pilot initialLang={query.lang === 'es' ? 'es' : 'en'} />;
}
