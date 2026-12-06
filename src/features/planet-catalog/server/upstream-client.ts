export type UpstreamFetch = typeof fetch;

/** Requests one body from the Solar System OpenData API, sending the key as a bearer token. */
export async function fetchPlanetFromUpstream(
  url: string,
  {
    apiKey,
    signal,
    fetchImpl = fetch,
  }: {
    apiKey?: string;
    signal: AbortSignal;
    fetchImpl?: UpstreamFetch;
  },
): Promise<Response> {
  const headers: HeadersInit = {
    Accept: "application/json",
  };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  return fetchImpl(url, { signal, headers });
}
