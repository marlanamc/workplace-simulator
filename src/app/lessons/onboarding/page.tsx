import Onboarding from './Onboarding';
export const metadata = { title: 'You got the job | Workplace Simulator' };
export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const query = await searchParams;
  return <Onboarding initialLang={query.lang === 'es' ? 'es' : 'en'} />;
}
