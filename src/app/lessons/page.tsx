import SimulationHome from './SimulationHome';
import ReferenceLibrary from './ReferenceLibrary';
export const metadata = { title: 'Workplace practice | Workplace Simulator', description: 'Guided workplace practice with optional keyboard exercises and printable work samples.' };
type Query = { lang?: string | string[]; skill?: string | string[]; q?: string | string[]; teacher?: string | string[]; pathway?: string | string[] };
export default async function LessonsPage({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  // Existing topic, search, pathway and teacher links remain reference entry points.
  if (query.skill || query.q || query.teacher || query.pathway) return <ReferenceLibrary searchParams={Promise.resolve(query)} />;
  return <SimulationHome lang={(Array.isArray(query.lang) ? query.lang[0] : query.lang) === 'es' ? 'es' : 'en'} />;
}
