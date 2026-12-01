export function scoreCompression(
  psi,
  modelMinimum,
  scores
) {

  if (
    psi === null ||
    psi === undefined ||
    modelMinimum === null ||
    modelMinimum === undefined ||
    !Number.isFinite(psi) ||
    !Number.isFinite(modelMinimum) ||
    modelMinimum <= 0
  ) {
    return;
  }

  if (psi < modelMinimum) {
    scores.lowCompression += 30;
  }
}
