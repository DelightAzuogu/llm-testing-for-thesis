const express = require("express");
const { callGeminiModel } = require("../services/geminiService");
const { readCSV, saveResultsToCSV } = require("../utils/csvUtils");
const { calculateMetrics } = require("../utils/metricsUtils");
const { processInBatches } = require("../utils/batchProcessor");
const { TEST_DATA_LIMIT, getGeminiApiKeyCount } = require("../config");

const router = express.Router();

router.post("/gemini", async (req, res) => {
  const overallStartTime = Date.now();
  const modelName = "gemini";
  const CONCURRENCY_LIMIT = 350;

  try {
    console.log(`Starting test with model: ${modelName}`);
    const testData = await readCSV();
    const limitedData = testData.slice(0, TEST_DATA_LIMIT);
    if (limitedData.length === 0) {
      return res.status(400).json({ error: "No valid test data in CSV" });
    }

    const { results, failedURLs } = await processInBatches(
      limitedData,
      CONCURRENCY_LIMIT,
      callGeminiModel,
      getGeminiApiKeyCount()
    );

    const totalTime = Date.now() - overallStartTime;
    const metrics = calculateMetrics(results, totalTime);
    await saveResultsToCSV(results, `${modelName}.csv`);

    if (failedURLs.length > 0) {
      const failedHeader = [
        { id: "url", title: "URL" },
        { id: "actualLabel", title: "Actual_Label" },
        { id: "prediction", title: "Prediction" },
        { id: "responseTime", title: "Response_Time_ms" },
        { id: "error", title: "Error" },
      ];

      await saveResultsToCSV(
        failedURLs,
        `${modelName}_failed.csv`,
        failedHeader
      );
      console.log(
        `Stored ${failedURLs.length} failed/undecisive URLs in ${modelName}_failed.csv`
      );
    }

    console.log(
      `Model ${modelName} finished. Accuracy: ${metrics.accuracy}%, Time: ${metrics.totalTime}s`
    );
    res.json({
      model: modelName,
      metrics,
      failedCount: failedURLs.length,
    });
  } catch (err) {
    console.error(`Error in ${modelName} test:`, err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
