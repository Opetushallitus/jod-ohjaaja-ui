import { client } from './client';

const ARTIKKELIN_KATSELU_PATH = '/api/artikkeli/katselu/{artikkeliErc}';
const KATSOTUIMMAT_ARTIKKELIT_PATH = '/api/artikkeli/katselu/katsotuimmat';
const ARTIKKELIN_KATSELU_VIIMEKSI_PATH = '/api/artikkeli/viimeksi-katsellut';
// Only the articles are shown in the most viewed and recently viewed lists, never the news.
const ARTIKKELI_TYYPIT: ('ARTIKKELI' | 'UUTINEN')[] = ['ARTIKKELI'];

const ARRAY_QUERY_SERIALIZER = {
  array: {
    style: 'form',
    explode: false,
  },
} as const;

/** Records the view of the content. It is best effort: the page is shown even if the backend cannot be reached. */
export const addArtikkelinKatselu = async (artikkeliErc?: string) => {
  if (artikkeliErc !== undefined) {
    try {
      await client.POST(ARTIKKELIN_KATSELU_PATH, {
        params: {
          path: {
            artikkeliErc,
          },
        },
      });
    } catch {
      // The view is left unrecorded
    }
  }
};

export const getMostRecentViewedArtikkeliErcs = async () => {
  const { data, error } = await client.GET(ARTIKKELIN_KATSELU_VIIMEKSI_PATH, {
    querySerializer: ARRAY_QUERY_SERIALIZER,
    params: {
      query: {
        tyyppi: ARTIKKELI_TYYPIT,
      },
    },
  });
  if (!error) {
    return data;
  }
  return null;
};

export const getMostViewedArtikkeliErcs = async (filterByArtikkeliErcs?: string[]) => {
  const { data, error } = await client.GET(KATSOTUIMMAT_ARTIKKELIT_PATH, {
    querySerializer: ARRAY_QUERY_SERIALIZER,
    params: {
      query: {
        filterByArtikkeliErcs: filterByArtikkeliErcs,
        tyyppi: ARTIKKELI_TYYPIT,
        koko: 30,
      },
    },
  });
  if (!error && data && Array.isArray(data.sisalto)) {
    return data.sisalto;
  }
  return [] as string[];
};
