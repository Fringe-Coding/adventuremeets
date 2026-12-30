import { fireEvent, render, screen } from "@testing-library/react";
import { CalendarStatusFilter } from "../CalendarStatusFilter";
import MeetStatusEnum from "../../../types/MeetStatusEnum";

vi.mock("../../../hooks/useFetchMeetStatuses", () => ({
  useMeetStatusLookup: () => ({
    getName: (statusId: number) =>
      statusId === MeetStatusEnum.Cancelled
        ? "Cancelled"
        : `Status ${statusId}`,
  }),
}));

vi.mock("../MeetStatus", () => ({
  MeetStatus: ({ statusId }: { statusId: number }) => (
    <span>
      {statusId === MeetStatusEnum.Cancelled
        ? "Cancelled"
        : `Status ${statusId}`}
    </span>
  ),
}));

describe("CalendarStatusFilter", () => {
  const defaultStatusIds = [
    MeetStatusEnum.Published,
    MeetStatusEnum.Open,
    MeetStatusEnum.Closed,
    MeetStatusEnum.Postponed,
    MeetStatusEnum.Completed,
  ];

  it("shows the default preset without selecting Cancelled", () => {
    render(
      <CalendarStatusFilter
        value={defaultStatusIds}
        defaultStatusIds={defaultStatusIds}
        onChange={vi.fn()}
      />,
    );
    expect(
      screen.queryByRole("button", { name: "Reset status filters" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Statuses" }));
    expect(
      screen.getByRole("checkbox", { name: "Default statuses" }),
    ).toBeChecked();
    expect(
      screen.getByRole("checkbox", { name: "Cancelled" }),
    ).not.toBeChecked();
  });

  it("shows a reset button before Statuses when filtered", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <CalendarStatusFilter
        value={[...defaultStatusIds, MeetStatusEnum.Cancelled]}
        defaultStatusIds={defaultStatusIds}
        onChange={onChange}
      />,
    );
    const resetButton = screen.getByRole("button", {
      name: "Reset status filters",
    });
    expect(resetButton.nextElementSibling).toBe(
      screen.getByRole("button", { name: "Statuses" }),
    );
    fireEvent.click(resetButton);
    expect(onChange).toHaveBeenCalledWith(defaultStatusIds);
    rerender(
      <CalendarStatusFilter
        value={defaultStatusIds}
        defaultStatusIds={defaultStatusIds}
        onChange={onChange}
      />,
    );
    expect(
      screen.queryByRole("button", { name: "Reset status filters" }),
    ).not.toBeInTheDocument();
  });
});
