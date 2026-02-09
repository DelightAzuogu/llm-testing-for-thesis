const express = require("express");
const { callOllamaModel } = require("../services/ollamaService");
const { readCSV, saveResultsToCSV } = require("../utils/csvUtils");
const { calculateMetrics } = require("../utils/metricsUtils");
const { TEST_DATA_LIMIT } = require("../config");

const router = express.Router();

// Create endpoint generator for Ollama models
function createModelEndpoint(route, modelName) {
  router.post(`/${route}`, async (req, res) => {
    const overallStartTime = Date.now();
    const failedURLs = [];

    try {
      console.log(`Starting test with model: ${modelName}`);
      const testData = await readCSV();
      if (testData.length === 0) {
        return res.status(400).json({ error: "No valid test data in CSV" });
      }

      const results = [];
      const limit = Math.min(TEST_DATA_LIMIT, testData.length);

      for (let i = 0; i < limit; i++) {
        const { url, label } = testData[i];
        console.log(`Processing ${i + 1}/${limit}`);
        const result = await callOllamaModel(modelName, url);
        results.push({ url, label, ...result });

        // Collect failed or undecisive
        if (!result.success || result.prediction === "undecisive") {
          failedURLs.push({ url, label, ...result });
        }
      }

      const totalTime = Date.now() - overallStartTime;
      const metrics = calculateMetrics(results, totalTime);
      await saveResultsToCSV(
        results,
        `${`${modelName.split(":").join("____")}.csv`}`,
      );

      // Save failed URLs separately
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
          `${modelName.split(":").join("____")}_failed.csv`,
          failedHeader,
        );
        console.log(
          `Stored ${failedURLs.length} failed/undecisive URLs in ${modelName
            .split(":")
            .join("_")}_failed.csv`,
        );
      }

      console.log(
        `Model ${modelName} finished. Accuracy: ${metrics.accuracy}%, Time: ${metrics.totalTime}s`,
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
}

module.exports = { router, createModelEndpoint };
