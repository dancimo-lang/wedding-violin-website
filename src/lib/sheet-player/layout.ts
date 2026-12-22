/** The parts of an OSMD score that decide where its lines break. */
export type ScoreLayout = {
  Zoom: number;
  EngravingRules: {
    RenderXMeasuresPerLineAkaSystem: number;
    NewSystemAtXMLNewSystemAttribute: boolean;
    NewSystemAtXMLNewPageAttribute: boolean;
  };
  Sheet?: { SourceMeasures: { printNewSystemXml: boolean; printNewPageXml: boolean }[] };
  GraphicSheet?: { MusicPages: { MusicSystems: { GraphicalMeasures: unknown[] }[] }[] };
  render: () => void;
};

const BARS_PER_LINE = 4;
const SMALLEST_ZOOM = 0.4;
/** Below this width, fixed lines would make the notes too small to read. */
const NARROWEST_FIXED_LINES = 420;

/**
 * Bars on each line as the score was saved, from the line and page breaks in
 * the file. Null when the file has no breaks.
 */
export function savedBarsPerLine(
  measures: readonly { printNewSystemXml: boolean; printNewPageXml: boolean }[],
): number[] | null {
  const lines: number[] = [];
  measures.forEach((measure, index) => {
    if (index === 0 || measure.printNewSystemXml || measure.printNewPageXml) lines.push(0);
    lines[lines.length - 1] += 1;
  });
  return lines.length > 1 ? lines : null;
}

/** Four bars on every line, with the remainder on the last. */
export function evenBarsPerLine(measureCount: number): number[] {
  const lines: number[] = [];
  for (let left = measureCount; left > 0; left -= BARS_PER_LINE) lines.push(Math.min(left, BARS_PER_LINE));
  return lines;
}

/** The score's own title, or the tune's when the export left it blank or "Untitled score". */
export function scoreTitle(fromFile: string | undefined, tuneTitle: string): string {
  const title = fromFile?.trim() ?? '';
  return !title || /^untitled\b/i.test(title) ? tuneTitle : title;
}

function drawnBarsPerLine(osmd: ScoreLayout): number[] {
  const lines = osmd.GraphicSheet?.MusicPages.flatMap((page) => page.MusicSystems) ?? [];
  return lines.map((line) => line.GraphicalMeasures.length);
}

/**
 * Draws the lines the way the score was saved, or four bars per line when the
 * file has no line breaks, shrinking the notes until the fullest line fits.
 * Phones, and scores that never fit, get automatic line breaks.
 */
export function renderScoreToWidth(osmd: ScoreLayout, width: number) {
  const rules = osmd.EngravingRules;
  const measures = osmd.Sheet?.SourceMeasures ?? [];
  const saved = savedBarsPerLine(measures);

  if (width >= NARROWEST_FIXED_LINES) {
    rules.NewSystemAtXMLNewSystemAttribute = saved !== null;
    rules.NewSystemAtXMLNewPageAttribute = saved !== null;
    rules.RenderXMeasuresPerLineAkaSystem = saved ? 0 : BARS_PER_LINE;
    const wanted = (saved ?? evenBarsPerLine(measures.length)).join();
    const steps = Math.floor((Math.min(1, width / 700) - SMALLEST_ZOOM) / 0.05);
    for (let step = steps; step >= 0; step -= 1) {
      osmd.Zoom = SMALLEST_ZOOM + step * 0.05;
      osmd.render();
      if (drawnBarsPerLine(osmd).join() === wanted) return;
    }
  }

  rules.NewSystemAtXMLNewSystemAttribute = false;
  rules.NewSystemAtXMLNewPageAttribute = false;
  rules.RenderXMeasuresPerLineAkaSystem = 0;
  osmd.Zoom = 0.7;
  osmd.render();
}
