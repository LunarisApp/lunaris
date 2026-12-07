import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it, vi } from "vitest";
import { AppUpdateProvider } from "../../app-update";
import { AuthLayout } from "./auth-layout";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("./region-indicator", () => ({
  RegionIndicator: () => null,
}));

vi.mock("./region-switcher", () => ({
  RegionSwitcher: () => null,
}));

describe("AuthLayout", () => {
  it("provides a page heading and hides its decorative image", async () => {
    const { container } = render(
      <AuthLayout description="Choose a sign-in method" title="Sign in">
        <button type="button">Continue</button>
      </AuthLayout>
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Sign in" })
    ).toBeTruthy();

    const image = container.querySelector("img");
    expect(image?.getAttribute("alt")).toBe("");
    expect(image?.closest("aside")?.getAttribute("aria-hidden")).toBe("true");
    expect(
      screen.queryByRole("button", { name: "appUpdate.updateAndRestart" })
    ).toBeNull();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("applies an available desktop update from the sign-in layout", async () => {
    const update = vi.fn().mockResolvedValue(undefined);
    render(
      <AppUpdateProvider
        value={{ needRefresh: true, requiresRestart: true, update }}
      >
        <AuthLayout title="Sign in">
          <button type="button">Continue</button>
        </AuthLayout>
      </AppUpdateProvider>
    );

    await userEvent.click(
      screen.getByRole("button", { name: "appUpdate.updateAndRestart" })
    );
    expect(update).toHaveBeenCalledOnce();
  });
});
