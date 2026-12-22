import assert from 'node:assert/strict';
import test from 'node:test';
import { evenBarsPerLine, renderScoreToWidth, savedBarsPerLine, scoreTitle, type ScoreLayout } from './layout';

const bars = (count: number, breaksBefore: number[], pageBreaksBefore: number[] = []) =>
  Array.from({ length: count }, (_, index) => ({
    printNewSystemXml: breaksBefore.includes(index + 1),
    printNewPageXml: pageBreaksBefore.includes(index + 1),
  }));

/** A stand-in for OSMD that fits a set number of bars per line at full size. */
function fakeScore(measures: ReturnType<typeof bars>, barsThatFit: number): ScoreLayout {
  const score: ScoreLayout = {
    Zoom: 1,
    EngravingRules: {
      RenderXMeasuresPerLineAkaSystem: 0,
      NewSystemAtXMLNewSystemAttribute: false,
      NewSystemAtXMLNewPageAttribute: false,
    },
    Sheet: { SourceMeasures: measures },
    render() {
      const rules = score.EngravingRules;
      const lines: { GraphicalMeasures: unknown[] }[] = [];
      measures.forEach((measure, index) => {
        const line = lines.at(-1)?.GraphicalMeasures;
        const asked =
          (rules.NewSystemAtXMLNewSystemAttribute && measure.printNewSystemXml) ||
          (rules.NewSystemAtXMLNewPageAttribute && measure.printNewPageXml) ||
          line?.length === rules.RenderXMeasuresPerLineAkaSystem;
        if (!line || asked || line.length >= Math.floor(barsThatFit / score.Zoom)) {
          lines.push({ GraphicalMeasures: [index] });
        } else line.push(index);
      });
      score.GraphicSheet = { MusicPages: [{ MusicSystems: lines }] };
    },
  };
  return score;
}

const drawn = (score: ScoreLayout) =>
  score.GraphicSheet?.MusicPages[0].MusicSystems.map((line) => line.GraphicalMeasures.length);

test('line and page breaks in the file decide the bars on each line', () => {
  assert.deepEqual(savedBarsPerLine(bars(18, [5, 10, 15])), [4, 5, 5, 4]);
  assert.deepEqual(savedBarsPerLine(bars(8, [1, 5])), [4, 4]);
  assert.deepEqual(savedBarsPerLine(bars(8, [], [5])), [4, 4]);
  assert.equal(savedBarsPerLine(bars(18, [])), null);
});

test('a file without breaks gets four bars per line', () => {
  assert.deepEqual(evenBarsPerLine(18), [4, 4, 4, 4, 2]);
  assert.deepEqual(evenBarsPerLine(8), [4, 4]);
});

test('notes shrink until the saved lines fit', () => {
  const score = fakeScore(bars(18, [5, 10, 15]), 3);
  renderScoreToWidth(score, 700);
  assert.deepEqual(drawn(score), [4, 5, 5, 4]);
  assert.ok(score.Zoom < 1);
});

test('phones and scores that never fit get automatic lines', () => {
  const phone = fakeScore(bars(6, [5]), 2);
  renderScoreToWidth(phone, 340);
  assert.deepEqual(drawn(phone), [2, 2, 2]);

  const crowded = fakeScore(bars(12, [11]), 2);
  renderScoreToWidth(crowded, 700);
  assert.deepEqual(drawn(crowded), [2, 2, 2, 2, 2, 2]);
});

test('the score keeps its own title unless the export left a placeholder', () => {
  assert.equal(scoreTitle('The Old Bush', 'Old Bush'), 'The Old Bush');
  assert.equal(scoreTitle('Untitled score', 'Old Bush'), 'Old Bush');
  assert.equal(scoreTitle('  ', 'Old Bush'), 'Old Bush');
  assert.equal(scoreTitle(undefined, 'Old Bush'), 'Old Bush');
});
