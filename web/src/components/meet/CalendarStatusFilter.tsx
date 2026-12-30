import { useMemo, useState } from "react";
import {
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  Popover,
  Stack,
  Typography,
} from "@mui/material";
import FilterListIcon from "@mui/icons-material/FilterList";
import FilterAltOffOutlinedIcon from "@mui/icons-material/FilterAltOffOutlined";
import { useMeetStatusLookup } from "../../hooks/useFetchMeetStatuses";
import MeetStatusEnum from "../../types/MeetStatusEnum";
import { MeetStatus } from "./MeetStatus";

type CalendarStatusFilterProps = {
  value: number[];
  defaultStatusIds: number[];
  onChange: (next: number[]) => void;
};

const statusOptions = [
  MeetStatusEnum.Published,
  MeetStatusEnum.Open,
  MeetStatusEnum.Closed,
  MeetStatusEnum.Cancelled,
  MeetStatusEnum.Postponed,
  MeetStatusEnum.Completed,
];

export function CalendarStatusFilter({
  value,
  defaultStatusIds,
  onChange,
}: CalendarStatusFilterProps) {
  const { getName } = useMeetStatusLookup();
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
  const open = Boolean(anchorEl);

  const defaultSelected =
    value.length === defaultStatusIds.length &&
    defaultStatusIds.every((statusId) => value.includes(statusId));

  const labels = useMemo(
    () =>
      Object.fromEntries(
        statusOptions.map((statusId) => [
          statusId,
          getName(statusId, "Unknown"),
        ]),
      ),
    [getName],
  );

  const toggleStatus = (statusId: number) => {
    if (value.includes(statusId)) {
      onChange(value.filter((current) => current !== statusId));
      return;
    }
    onChange([...value, statusId]);
  };

  const handleToggleDefaults = () => {
    onChange(defaultSelected ? [] : [...defaultStatusIds]);
  };

  return (
    <>
      <Stack direction="row" spacing={1} alignItems="center">
        {!defaultSelected && (
          <Button
            aria-label="Reset status filters"
            variant="contained"
            color="error"
            size="small"
            sx={{ minWidth: 32, p: 0.5 }}
            onClick={() => onChange([...defaultStatusIds])}
          >
            <FilterAltOffOutlinedIcon fontSize="small" />
          </Button>
        )}
        <Button
          variant="outlined"
          size="small"
          startIcon={<FilterListIcon />}
          onClick={(event) => setAnchorEl(event.currentTarget)}
        >
          Statuses
        </Button>
      </Stack>
      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
        transformOrigin={{ vertical: "top", horizontal: "left" }}
      >
        <Stack spacing={1.25} sx={{ p: 1.5, minWidth: 260 }}>
          <Typography variant="subtitle2" fontWeight={700}>
            Show statuses
          </Typography>
          <FormControlLabel
            control={
              <Checkbox
                checked={defaultSelected}
                onChange={handleToggleDefaults}
              />
            }
            label="Default statuses"
            sx={{ mr: 0 }}
          />
          {statusOptions.map((statusId) => (
            <FormControlLabel
              key={statusId}
              control={
                <Checkbox
                  checked={value.includes(statusId)}
                  onChange={() => toggleStatus(statusId)}
                />
              }
              label={
                <Box sx={{ display: "flex", alignItems: "center" }}>
                  <MeetStatus
                    statusId={statusId}
                    fallbackLabel={labels[statusId] ?? "Unknown"}
                  />
                </Box>
              }
              sx={{ mr: 0 }}
            />
          ))}
        </Stack>
      </Popover>
    </>
  );
}
