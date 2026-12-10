// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Tests for the MarkdownMessage markdown renderer.

import { render } from "@testing-library/react-native";
import React from "react";

import MarkdownMessage, {
  parseInlineSegments,
  parseMarkdownBlocks,
} from "../MarkdownMessage";

describe("MarkdownMessage", () => {
  it("parses headings, horizontal rules, tables, lists, and inline styles", () => {
    const sample = [
      "---",
      "## 1. Dietary pattern",
      "**Guideline citation:** *2026 ACC/AHA*",
      "| What to do | Why it works |",
      "|---|---|",
      "| **Eat fiber** | Lowers LDL-C |",
      "- Walk daily",
    ].join("\n");

    const blocks = parseMarkdownBlocks(sample);
    expect(blocks).toEqual([
      { kind: "hr" },
      { kind: "heading", level: 2, text: "1. Dietary pattern" },
      { kind: "paragraph", text: "**Guideline citation:** *2026 ACC/AHA*" },
      {
        kind: "table",
        headers: ["What to do", "Why it works"],
        rows: [["**Eat fiber**", "Lowers LDL-C"]],
      },
      { kind: "listItem", marker: "•", text: "Walk daily" },
    ]);

    expect(parseInlineSegments("**Eat** *well*")).toEqual([
      { kind: "bold", text: "Eat" },
      { kind: "text", text: " " },
      { kind: "italic", text: "well" },
    ]);

    const { getByText, queryByText } = render(
      <MarkdownMessage content={sample} />,
    );
    expect(getByText("1. Dietary pattern")).toBeTruthy();
    expect(getByText("What to do")).toBeTruthy();
    expect(getByText("Eat fiber")).toBeTruthy();
    expect(getByText("Walk daily")).toBeTruthy();
    expect(queryByText("## 1. Dietary pattern")).toBeNull();
  });
});
