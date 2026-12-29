import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { orgHomepageQueryKeys } from "./orgHomepageQueryKeys";
import { useApi } from "./useApi";

export type OrganizationHomepageSummary = {
  id: string;
  organizationId: string;
  slug: string;
};

type UploadHomepage = {
  slug: string;
  file: File;
};

export function useOrganizationHomepage(organizationId?: string | null) {
  const api = useApi();
  const queryClient = useQueryClient();
  const queryKey = orgHomepageQueryKeys.organization(organizationId ?? "");

  const query = useQuery({
    queryKey,
    enabled: Boolean(organizationId),
    queryFn: async () => {
      const response = await api.get<{
        homepage: OrganizationHomepageSummary | null;
      }>(`/org-homepages/organization/${organizationId}`);
      return response.homepage;
    },
  });

  const mutation = useMutation({
    mutationFn: async ({ slug, file }: UploadHomepage) => {
      const body = new FormData();
      body.append("slug", slug);
      body.append("file", file);
      const response = await api.putForm<{
        homepage: OrganizationHomepageSummary;
      }>(`/org-homepages/${organizationId}/upload`, body);
      return response.homepage;
    },
    onSuccess: (homepage) => {
      const previous =
        queryClient.getQueryData<OrganizationHomepageSummary | null>(queryKey);
      queryClient.setQueryData(queryKey, homepage);
      if (previous?.slug && previous.slug !== homepage.slug) {
        queryClient.invalidateQueries({
          queryKey: orgHomepageQueryKeys.detail(previous.slug),
        });
      }
      queryClient.invalidateQueries({
        queryKey: orgHomepageQueryKeys.detail(homepage.slug),
      });
    },
  });

  return {
    ...query,
    uploadHomepage: mutation.mutateAsync,
    isUploading: mutation.isPending,
    uploadError: mutation.error,
  };
}
