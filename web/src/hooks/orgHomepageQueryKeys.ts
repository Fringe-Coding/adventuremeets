export const orgHomepageQueryKeys = {
  detail: (slug: string) => ["org-homepage", slug] as const,
  organization: (organizationId: string) =>
    ["org-homepage", "organization", organizationId] as const,
};
