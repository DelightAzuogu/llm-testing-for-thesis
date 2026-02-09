// Calculate metrics
function calculateMetrics(results, totalTime) {
  const total = results.length;
  const correct = results.filter(
    (r) => r.prediction === r.label && r.success
  ).length;
  const wrong = results.filter(
    (r) =>
      r.prediction !== r.label && r.success && r.prediction !== "undecisive"
  ).length;
  const undecisive = results.filter(
    (r) => r.prediction === "undecisive" && !r.success
  ).length;
  const errors = results.filter((r) => !r.success).length;

  const validResponses = results.filter((r) => r.success);
  const avgResponseTime =
    validResponses.length > 0
      ? validResponses.reduce((sum, r) => sum + r.responseTime, 0) /
        validResponses.length
      : 0;

  const accuracy = total > 0 ? (correct / total) * 100 : 0;

  return {
    total,
    correct,
    wrong,
    undecisive,
    errors,
    accuracy: parseFloat(accuracy.toFixed(2)),
    avgResponseTime: parseFloat(avgResponseTime.toFixed(2)),
    totalTime: parseFloat((totalTime / 1000).toFixed(2)),
  };
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

module.exports = { calculateMetrics, delay };
