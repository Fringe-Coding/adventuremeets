import {
  Alert,
  Button,
  Link,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useEffect, useState } from "react";
import { useCurrentOrganization } from "../../context/organizationContext";
import { useOrganizationHomepage } from "../../hooks/useOrganizationHomepage";

const maxFileSize = 2 * 1024 * 1024;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function OrganizationHomePage() {
  const { currentOrganizationId } = useCurrentOrganization();
  const { data, isLoading, error, uploadHomepage, isUploading, uploadError } =
    useOrganizationHomepage(currentOrganizationId);
  const [slug, setSlug] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSlug(data?.slug ?? "");
  }, [currentOrganizationId, data?.slug]);

  useEffect(() => {
    setFile(null);
    setFileError("");
    setSaved(false);
  }, [currentOrganizationId]);

  const selectFile = (selected?: File) => {
    setSaved(false);
    setFile(null);
    setFileError("");
    if (!selected) return;
    if (!/\.html?$/i.test(selected.name)) {
      setFileError("Choose an .html or .htm file.");
      return;
    }
    if (!selected.size || selected.size > maxFileSize) {
      setFileError("The HTML file must be between 1 byte and 2 MB.");
      return;
    }
    setFileError("");
    setFile(selected);
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!currentOrganizationId || !file || !slugPattern.test(slug)) return;
    try {
      await uploadHomepage({ slug, file });
      setFile(null);
      setSaved(true);
    } catch {
      // The mutation exposes the error below.
    }
  };

  return (
    <Stack component="form" spacing={2} onSubmit={save} alignItems="flex-start">
      <Stack spacing={0.5}>
        <Typography variant="h6">Home page</Typography>
        <Typography variant="body2" color="text.secondary">
          Upload an HTML page for your organisation at a public address such as
          /hike4fun.
        </Typography>
      </Stack>
      <Alert severity="info" sx={{ width: "100%" }}>
        Use a complete UTF-8 .html file. Include styles and images in the file
        itself, or use public image URLs. JavaScript will not run on this page.
        Uploading a new file replaces the current page. Maximum size: 2 MB.
      </Alert>
      {isLoading ? <Typography>Loading home page…</Typography> : null}
      {error ? (
        <Alert severity="error">Could not load the home page.</Alert>
      ) : null}
      {data ? (
        <Typography variant="body2">
          Current page:{" "}
          <Link
            href={`/${data.slug}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            /{data.slug}
          </Link>
        </Typography>
      ) : null}
      <TextField
        label="Page address"
        value={slug}
        onChange={(event) => {
          setSlug(event.target.value);
          setSaved(false);
        }}
        helperText="Use lowercase letters, numbers and hyphens. The address must be unique and cannot match an app route."
        inputProps={{ maxLength: 63, pattern: "[a-z0-9]+(?:-[a-z0-9]+)*" }}
        fullWidth
        required
      />
      <Button variant="outlined" component="label">
        Choose HTML file
        <input
          hidden
          type="file"
          accept=".html,.htm,text/html"
          onChange={(event) => {
            selectFile(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </Button>
      {file ? <Typography variant="body2">{file.name}</Typography> : null}
      {fileError ? <Alert severity="error">{fileError}</Alert> : null}
      <Button
        type="submit"
        variant="contained"
        disabled={
          !currentOrganizationId ||
          isLoading ||
          isUploading ||
          !file ||
          !slugPattern.test(slug)
        }
      >
        {isUploading ? "Uploading…" : "Upload home page"}
      </Button>
      {saved ? <Alert severity="success">Home page uploaded.</Alert> : null}
      {uploadError ? (
        <Alert severity="error">{uploadError.message}</Alert>
      ) : null}
    </Stack>
  );
}
