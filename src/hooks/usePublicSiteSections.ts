import { useCallback, useEffect, useState } from "react";
import { getPublicSections, type SitePageKey } from "../api/siteContent";
import { parsePublicSections, type PublicSiteState } from "../features/publicSite/sections";

type LoadResult = { page: SitePageKey; attempt: number; state: PublicSiteState };
const loading: PublicSiteState = { status: "loading" };

export function usePublicSiteSections(page: SitePageKey) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<LoadResult | null>(null);
  const retry = useCallback(() => setAttempt(current => current + 1), []);

  useEffect(() => {
    let active = true;
    getPublicSections(page)
      .then(data => parsePublicSections(data, page))
      .then(
        sections => {
          if (active) setResult({ page, attempt, state: { status: "success", sections } });
        },
        () => {
          if (active) setResult({ page, attempt, state: { status: "error" } });
        },
      );
    return () => { active = false; };
  }, [page, attempt]);

  const state = result?.page === page && result.attempt === attempt ? result.state : loading;
  return { state, retry };
}
