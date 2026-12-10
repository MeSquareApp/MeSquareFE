// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Renders chat messages written in a small markdown subset (headings, tables, lists, inline styles).

import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { colors } from "@/theme/color";
import { fonts } from "@/theme/typography";

type InlineSegment =
  | { kind: "text"; text: string }
  | { kind: "bold"; text: string }
  | { kind: "italic"; text: string }
  | { kind: "code"; text: string };

type MarkdownBlock =
  | { kind: "heading"; level: 1 | 2 | 3; text: string }
  | { kind: "hr" }
  | { kind: "listItem"; marker: string; text: string }
  | { kind: "table"; headers: string[]; rows: string[][] }
  | { kind: "paragraph"; text: string };

const INLINE_PATTERN = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;

export function parseInlineSegments(input: string): InlineSegment[] {
  const parts = input.split(INLINE_PATTERN);
  const segments: InlineSegment[] = [];

  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      segments.push({ kind: "bold", text: part.slice(2, -2) });
    } else if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      segments.push({ kind: "italic", text: part.slice(1, -1) });
    } else if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      segments.push({ kind: "code", text: part.slice(1, -1) });
    } else {
      segments.push({ kind: "text", text: part });
    }
  }

  return segments;
}

function isTableRow(line: string): boolean {
  const trimmed = line.trim();
  return trimmed.startsWith("|") && trimmed.endsWith("|") && trimmed.length >= 2;
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!isTableRow(trimmed)) return false;
  const cells = splitTableCells(trimmed);
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function splitTableCells(line: string): string[] {
  const trimmed = line.trim();
  const inner = trimmed.slice(1, -1);
  return inner.split("|").map((cell) => cell.trim());
}

export function parseMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      blocks.push({ kind: "hr" });
      i += 1;
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length as 1 | 2 | 3;
      blocks.push({ kind: "heading", level, text: headingMatch[2] });
      i += 1;
      continue;
    }

    if (
      isTableRow(trimmed) &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = splitTableCells(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && isTableRow(lines[i])) {
        rows.push(splitTableCells(lines[i]));
        i += 1;
      }
      blocks.push({ kind: "table", headers, rows });
      continue;
    }

    const bulletMatch = trimmed.match(/^(?:[-*•])\s+(.+)$/);
    if (bulletMatch) {
      blocks.push({ kind: "listItem", marker: "•", text: bulletMatch[1] });
      i += 1;
      continue;
    }

    const orderedMatch = trimmed.match(/^(\d+\.)\s+(.+)$/);
    if (orderedMatch) {
      blocks.push({
        kind: "listItem",
        marker: orderedMatch[1],
        text: orderedMatch[2],
      });
      i += 1;
      continue;
    }

    const paragraphLines: string[] = [trimmed];
    i += 1;
    while (i < lines.length) {
      const next = lines[i].trim();
      if (
        !next ||
        /^(-{3,}|\*{3,})$/.test(next) ||
        /^#{1,3}\s+/.test(next) ||
        /^(?:[-*•]|\d+\.)\s+/.test(next) ||
        isTableRow(next)
      ) {
        break;
      }
      paragraphLines.push(next);
      i += 1;
    }
    blocks.push({ kind: "paragraph", text: paragraphLines.join(" ") });
  }

  return blocks;
}

function InlineText({
  text,
  baseStyle,
}: {
  text: string;
  baseStyle?: object;
}) {
  const segments = parseInlineSegments(text);
  return (
    <Text style={[styles.baseText, baseStyle]}>
      {segments.map((seg, idx) => {
        if (seg.kind === "bold") {
          return (
            <Text key={idx} style={styles.bold}>
              {seg.text}
            </Text>
          );
        }
        if (seg.kind === "italic") {
          return (
            <Text key={idx} style={styles.italic}>
              {seg.text}
            </Text>
          );
        }
        if (seg.kind === "code") {
          return (
            <Text key={idx} style={styles.code}>
              {seg.text}
            </Text>
          );
        }
        return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
      })}
    </Text>
  );
}

export default function MarkdownMessage({ content }: { content: string }) {
  const blocks = parseMarkdownBlocks(content);

  if (blocks.length === 0) {
    return <Text style={styles.baseText}>{content || "..."}</Text>;
  }

  return (
    <View style={styles.container}>
      {blocks.map((block, idx) => {
        switch (block.kind) {
          case "hr":
            return <View key={idx} style={styles.hr} />;
          case "heading": {
            const headingStyle =
              block.level === 1
                ? styles.h1
                : block.level === 2
                  ? styles.h2
                  : styles.h3;
            return (
              <InlineText
                key={idx}
                text={block.text}
                baseStyle={headingStyle}
              />
            );
          }
          case "listItem":
            return (
              <View key={idx} style={styles.listRow}>
                <Text style={styles.listMarker}>{block.marker}</Text>
                <View style={styles.listContent}>
                  <InlineText text={block.text} />
                </View>
              </View>
            );
          case "table":
            return (
              <ScrollView
                key={idx}
                horizontal
                showsHorizontalScrollIndicator={true}
                style={styles.tableScroll}
              >
                <View style={styles.table}>
                  <View style={[styles.tableRow, styles.tableHeaderRow]}>
                    {block.headers.map((header, cIdx) => (
                      <View key={cIdx} style={styles.tableCell}>
                        <InlineText
                          text={header}
                          baseStyle={styles.tableHeaderText}
                        />
                      </View>
                    ))}
                  </View>
                  {block.rows.map((row, rIdx) => (
                    <View
                      key={rIdx}
                      style={[
                        styles.tableRow,
                        rIdx % 2 === 1 && styles.tableAltRow,
                      ]}
                    >
                      {block.headers.map((_, cIdx) => (
                        <View key={cIdx} style={styles.tableCell}>
                          <InlineText
                            text={row[cIdx] ?? ""}
                            baseStyle={styles.tableCellText}
                          />
                        </View>
                      ))}
                    </View>
                  ))}
                </View>
              </ScrollView>
            );
          case "paragraph":
            return <InlineText key={idx} text={block.text} />;
        }
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  baseText: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 21,
    fontFamily: fonts.regular,
  },
  bold: {
    fontWeight: "700",
    fontFamily: fonts.bold,
    color: colors.text,
  },
  italic: {
    fontStyle: "italic",
  },
  code: {
    fontFamily: "monospace",
    fontSize: 12,
    backgroundColor: colors.panel,
    color: colors.primaryDark,
  },
  h1: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "700",
    fontFamily: fonts.bold,
    color: colors.navy,
    marginTop: 4,
  },
  h2: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "700",
    fontFamily: fonts.bold,
    color: colors.navy,
    marginTop: 4,
  },
  h3: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "700",
    fontFamily: fonts.bold,
    color: colors.primaryDark,
    marginTop: 2,
  },
  hr: {
    height: 1,
    backgroundColor: colors.divider,
    marginVertical: 4,
  },
  listRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    paddingLeft: 4,
  },
  listMarker: {
    color: colors.secondaryDark,
    fontWeight: "700",
    fontSize: 14,
    lineHeight: 21,
    minWidth: 14,
  },
  listContent: {
    flex: 1,
  },
  tableScroll: {
    marginVertical: 4,
  },
  table: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: colors.white,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  tableHeaderRow: {
    backgroundColor: colors.panel,
  },
  tableAltRow: {
    backgroundColor: colors.cardSoft,
  },
  tableCell: {
    width: 150,
    paddingVertical: 7,
    paddingHorizontal: 9,
    borderRightWidth: 1,
    borderRightColor: colors.divider,
  },
  tableHeaderText: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "700",
    color: colors.navy,
  },
  tableCellText: {
    fontSize: 12,
    lineHeight: 18,
  },
});
