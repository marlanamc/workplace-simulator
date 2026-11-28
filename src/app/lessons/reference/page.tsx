import { redirect } from "next/navigation";

/** The library briefly lived here. Old links land on the same view at /lessons. */
export default async function ReferencePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    for (const v of Array.isArray(value) ? value : value === undefined ? [] : [value]) params.append(key, v);
  }
  redirect(`/lessons${params.size ? `?${params}` : ""}`);
}
