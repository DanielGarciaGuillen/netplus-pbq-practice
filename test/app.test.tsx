import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, it } from "vitest";

import { App } from "@/App";

describe("App", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the app heading", ({ expect }) => {
    expect.assertions(1);
    const screen = render(<App />);

    expect(screen.getByRole("heading", { level: 1 })).toBeTruthy();
  });
});
