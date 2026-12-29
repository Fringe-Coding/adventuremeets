import { useQuery } from "@tanstack/react-query";
import { useApi } from "./useApi";
import { orgHomepageQueryKeys } from "./orgHomepageQueryKeys";

export type OrgHomepage = {
  slug: string;
  content: string;
};

export function useOrgHomepageQuery(slug?: string) {
  const api = useApi();
  return useQuery({
    queryKey: orgHomepageQueryKeys.detail(slug ?? ""),
    enabled: Boolean(slug),
    retry: false,
    queryFn: async () => {
      const content = await api.getText(
        `/org-homepages/${encodeURIComponent(slug ?? "")}`,
      );
      return { slug: slug ?? "", content };
    },
  });
}
