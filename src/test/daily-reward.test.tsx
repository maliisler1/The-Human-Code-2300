import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { DailyReward } from "@/components/DailyReward";
import { setPhraseLang } from "@/lib/phrases";
import { setRewards } from "@/lib/rewards";

describe("günlük ödül kartı", () => {
  beforeEach(() => {
    setPhraseLang("tr");
    setRewards({ stars: 0, streak: 0, lastDay: "", week: "", weekUnlocks: 0 });
  });

  it("ödül alınınca bakiye artar ve düğme yerini yarınki ödüle bırakır", () => {
    render(<DailyReward />);
    expect(screen.getByTestId("star-balance").textContent).toContain("0");
    fireEvent.click(screen.getByTestId("claim-daily"));
    expect(screen.getByTestId("star-balance").textContent).toContain("5");
    expect(screen.queryByTestId("claim-daily")).toBeNull();
    expect(screen.getByText("Yarın yine gel: 5 yıldız seni bekliyor.")).toBeTruthy();
  });
});
