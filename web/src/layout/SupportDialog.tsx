import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Link,
  Stack,
  Typography,
} from "@mui/material";

type SupportDialogProps = {
  open: boolean;
  onClose: () => void;
};

export function SupportDialog({ open, onClose }: SupportDialogProps) {
  const version = import.meta.env.VITE_APP_VERSION || "development";

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>AdventureMeets Support</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary">
            Adventuremeets {version}
          </Typography>
          <Typography variant="body1">
            Please contact{" "}
            <Link href="mailto:support@adventuremeets.com">
              support@adventuremeets.com
            </Link>{" "}
            if you require assistance.
          </Typography>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}
