export function computeRecallAtK(
  expectedTitles: string[],
  retrievedTitles: string[],
  k: number
): number {
  if (expectedTitles.length === 0) return 1;
  const topK = new Set(
    retrievedTitles.slice(0, k).map((t) => t.toLowerCase().trim())
  );
  let hits = 0;
  for (const exp of expectedTitles) {
    if (topK.has(exp.toLowerCase().trim())) {
      hits++;
    }
  }
  return hits / expectedTitles.length;
}

export function computeMrr(
  expectedTitles: string[],
  retrievedTitles: string[]
): number {
  const expectedSet = new Set(
    expectedTitles.map((t) => t.toLowerCase().trim())
  );
  for (let i = 0; i < retrievedTitles.length; i++) {
    if (expectedSet.has(retrievedTitles[i].toLowerCase().trim())) {
      return 1 / (i + 1);
    }
  }
  return 0;
}

export function computeMae(predicted: number[], targetMidpoints: number[]): number {
  if (predicted.length === 0 || predicted.length !== targetMidpoints.length) {
    return 0;
  }
  const totalAbsError = predicted.reduce(
    (sum, pred, idx) => sum + Math.abs(pred - targetMidpoints[idx]),
    0
  );
  return Number((totalAbsError / predicted.length).toFixed(3));
}

export function computeBandAccuracy(
  cases: Array<{ predicted: number; minExpected: number; maxExpected: number }>
): number {
  if (cases.length === 0) return 0;
  const hits = cases.filter(
    (c) => c.predicted >= c.minExpected && c.predicted <= c.maxExpected
  ).length;
  return Number(((hits / cases.length) * 100).toFixed(1));
}
