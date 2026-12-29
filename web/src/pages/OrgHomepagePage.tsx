import { Box, Typography } from "@mui/material";
import { useParams } from "react-router-dom";
import { FullPageSpinner } from "../components/FullPageSpinner";
import { useOrgHomepageQuery } from "../hooks/useOrgHomepageQuery";

export default function OrgHomepagePage() {
  const { slug } = useParams<{ slug: string }>();
  const {
    data: homepage,
    isLoading,
    isError,
    error,
  } = useOrgHomepageQuery(slug);

  if (isLoading) return <FullPageSpinner message="Loading homepage…" />;
  if (isError || !homepage) {
    const notFound = !isError || (error as { status?: number })?.status === 404;
    return (
      <Box sx={{ p: 4 }}>
        <Typography variant="h5">
          {notFound ? "Page not found" : "Could not load homepage"}
        </Typography>
      </Box>
    );
  }

  return (
    <Box
      component="iframe"
      title={`${homepage.slug} homepage`}
      srcDoc={homepage.content}
      sandbox="allow-top-navigation-by-user-activation"
      referrerPolicy="no-referrer"
      sx={{ display: "block", width: "100%", height: "100dvh", border: 0 }}
    />
  );
}
