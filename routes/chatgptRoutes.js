const express = require("express");
const { readCSV, saveResultsToCSV } = require("../utils/csvUtils");
const { calculateMetrics } = require("../utils/metricsUtils");
const { TEST_DATA_LIMIT } = require("../config");
const { processBatch } = require("../utils/chatgptBatchService");

const router = express.Router();

router.post("/chatgpt", async (req, res) => {
  const overallStartTime = Date.now();
  const failedURLs = [];

  try {
    const testData = await readCSV();
    if (testData.length === 0) {
      return res.status(400).json({ error: "No valid test data in CSV" });
    }

    const results = [];
    const limit = Math.min(TEST_DATA_LIMIT, testData.length);
    const batchSize = 500;

    for (let i = 0; i < limit; i += batchSize) {
      const batch = testData.slice(i, i + batchSize);
      console.log(
        `Processing batch ${Math.floor(i / batchSize) + 1} (${
          batch.length
        } URLs)`
      );

      const { results: batchResults, failed: batchFailed } = await processBatch(
        batch
      );

      results.push(...batchResults);
      failedURLs.push(...batchFailed);

      // optional: throttle to respect RPM (if needed)
      if (i + batchSize < limit) {
        console.log("Waiting 60s before next batch to respect 500 RPM...");
        await new Promise((resolve) => setTimeout(resolve, 60000));
      }
    }

    const totalTime = Date.now() - overallStartTime;
    const metrics = calculateMetrics(results, totalTime);

    await saveResultsToCSV(results, `chatgpt.csv`);

    if (failedURLs.length > 0) {
      const failedHeader = [
        { id: "url", title: "URL" },
        { id: "label", title: "Actual_Label" },
        { id: "prediction", title: "Prediction" },
        { id: "responseTime", title: "Response_Time_ms" },
        { id: "error", title: "Error" },
      ];

      await saveResultsToCSV(failedURLs, `chatgpt_failed.csv`, failedHeader);
      console.log(`Stored ${failedURLs.length} failed/undecisive URLs`);
    }

    console.log(
      `ChatGPT finished. Accuracy: ${metrics.accuracy}%, Time: ${metrics.totalTime}s`
    );

    res.json({
      model: "chatgpt",
      metrics,
      failedCount: failedURLs.length,
    });
  } catch (err) {
    console.error("Error in ChatGPT test:", err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
