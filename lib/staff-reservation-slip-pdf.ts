import { readFile } from "node:fs/promises";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { StaffReservationSlip } from "@/lib/staff-reservation-slip";

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN_X = 48;
const MARGIN_TOP = 52;
const MARGIN_BOTTOM = 48;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;

const INK = rgb(0.16, 0.12, 0.12);
const MUTED = rgb(0.38, 0.33, 0.32);
const RULE = rgb(0.86, 0.82, 0.8);

type DrawFonts = {
  latin: PDFFont;
  thai: PDFFont;
};

function isThaiCodePoint(code: number) {
  return code >= 0x0e00 && code <= 0x0e7f;
}

function fontForChar(char: string, fonts: DrawFonts) {
  const code = char.codePointAt(0) ?? 0;
  return isThaiCodePoint(code) ? fonts.thai : fonts.latin;
}

function splitRuns(text: string, fonts: DrawFonts) {
  const runs: Array<{ text: string; font: PDFFont }> = [];
  for (const char of text) {
    const font = fontForChar(char, fonts);
    const last = runs[runs.length - 1];
    if (last && last.font === font) {
      last.text += char;
    } else {
      runs.push({ text: char, font });
    }
  }
  return runs;
}

function textWidth(text: string, size: number, fonts: DrawFonts) {
  return splitRuns(text, fonts).reduce(
    (width, run) => width + run.font.widthOfTextAtSize(run.text, size),
    0,
  );
}

function wrapText(
  text: string,
  size: number,
  maxWidth: number,
  fonts: DrawFonts,
) {
  const paragraphs = text.split(/\n/);
  const lines: string[] = [];

  for (const paragraph of paragraphs) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    if (!words.length) {
      lines.push("");
      continue;
    }

    let current = "";
    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (textWidth(next, size, fonts) <= maxWidth) {
        current = next;
        continue;
      }
      if (current) {
        lines.push(current);
      }
      if (textWidth(word, size, fonts) <= maxWidth) {
        current = word;
        continue;
      }
      let chunk = "";
      for (const char of word) {
        const trial = chunk + char;
        if (chunk && textWidth(trial, size, fonts) > maxWidth) {
          lines.push(chunk);
          chunk = char;
        } else {
          chunk = trial;
        }
      }
      current = chunk;
    }
    if (current) {
      lines.push(current);
    }
  }

  return lines;
}

function drawText(
  page: PDFPage,
  text: string,
  x: number,
  y: number,
  size: number,
  fonts: DrawFonts,
  color = INK,
) {
  let cursor = x;
  for (const run of splitRuns(text, fonts)) {
    page.drawText(run.text, {
      x: cursor,
      y,
      size,
      font: run.font,
      color,
    });
    cursor += run.font.widthOfTextAtSize(run.text, size);
  }
}

async function loadSlipFonts(pdf: PDFDocument) {
  pdf.registerFontkit(fontkit);
  const fontDir = path.join(process.cwd(), "lib/fonts");
  const [latinBytes, thaiBytes] = await Promise.all([
    readFile(path.join(fontDir, "NotoSans-Regular.ttf")),
    readFile(path.join(fontDir, "NotoSansThai-Regular.ttf")),
  ]);
  const [latin, thai] = await Promise.all([
    pdf.embedFont(latinBytes, { subset: true }),
    pdf.embedFont(thaiBytes, { subset: true }),
  ]);
  return { latin, thai };
}

export async function buildReservationSlipPdf(slip: StaffReservationSlip) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`${slip.propertyName} stay receipt ${slip.confirmationCode}`);
  pdf.setAuthor(slip.propertyName);
  const fonts = await loadSlipFonts(pdf);
  let page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = PAGE_HEIGHT - MARGIN_TOP;

  const ensureSpace = (needed: number) => {
    if (y - needed >= MARGIN_BOTTOM) {
      return;
    }
    page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    y = PAGE_HEIGHT - MARGIN_TOP;
  };

  const writeLines = (
    text: string,
    size: number,
    color = INK,
    gap = 4,
    maxWidth = CONTENT_WIDTH,
  ) => {
    const lines = wrapText(text, size, maxWidth, fonts);
    for (const line of lines) {
      ensureSpace(size + gap);
      drawText(page, line, MARGIN_X, y - size, size, fonts, color);
      y -= size + gap;
    }
  };

  writeLines(slip.propertyName, 18, INK, 6);
  if (slip.propertyTagline) {
    writeLines(slip.propertyTagline, 10, MUTED, 4);
  }
  writeLines("Stay receipt", 12, INK, 8);
  writeLines(`Issued ${slip.issuedLabel}`, 9, MUTED, 10);

  page.drawLine({
    start: { x: MARGIN_X, y },
    end: { x: PAGE_WIDTH - MARGIN_X, y },
    thickness: 1,
    color: RULE,
  });
  y -= 18;

  for (const line of slip.lines) {
    ensureSpace(28);
    drawText(page, line.label, MARGIN_X, y - 9, 9, fonts, MUTED);
    const valueLines = wrapText(line.value, 11, CONTENT_WIDTH - 130, fonts);
    let valueY = y;
    for (const valueLine of valueLines) {
      drawText(page, valueLine, MARGIN_X + 130, valueY - 11, 11, fonts, INK);
      valueY -= 15;
    }
    y = Math.min(y - 22, valueY - 6);
  }

  y -= 6;
  page.drawLine({
    start: { x: MARGIN_X, y },
    end: { x: PAGE_WIDTH - MARGIN_X, y },
    thickness: 1,
    color: RULE,
  });
  y -= 20;

  writeLines("Payment", 9, MUTED, 4);
  writeLines(slip.paymentLabel, 12, INK, 8);
  if (slip.stayTotalLabel) {
    writeLines(`Stay total  ${slip.stayTotalLabel}`, 11, INK, 5);
  }
  if (slip.amountPaidLabel) {
    writeLines(`Amount collected  ${slip.amountPaidLabel}`, 11, INK, 5);
  }

  y -= 8;
  writeLines(slip.footnote, 9, MUTED, 4);

  const contact = [slip.addressLine, slip.contactPhone, slip.contactEmail]
    .filter(Boolean)
    .join(" · ");
  if (contact) {
    y -= 6;
    writeLines(contact, 8, MUTED, 3);
  }

  return pdf.save();
}
