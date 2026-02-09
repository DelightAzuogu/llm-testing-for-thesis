const fs = require("fs");
const csv = require("csv-parser");

const csvFiles = [
  "c:\\Users\\delig\\Documents\\thesis\\results20000\\chatgpt.csv",
  "c:\\Users\\delig\\Documents\\thesis\\results20000\\gemini.csv",
  "C:\\Users\\delig\\Documents\\thesis\\results20000\\gemma3____1B.csv",
  "c:\\Users\\delig\\Documents\\thesis\\results20000\\gemma3-1B-finetuned.csv",
  "c:\\Users\\delig\\Documents\\thesis\\results20000\\qwen3-1B.csv",
  "c:\\Users\\delig\\Documents\\thesis\\results20000\\qwen3-1B-finetuned.csv",
];

// Function to process a single CSV
function processCSV(filePath) {
  return new Promise((resolve) => {
    let TP = 0,
      FP = 0,
      TN = 0,
      FN = 0,
      count = 0;
    let totalTime = 0; // Track response time

    fs.createReadStream(filePath)
      .pipe(
        csv({
          headers: [
            "URL",
            "Actual_Label",
            "Prediction",
            "Correct",
            "Response_Time_ms",
          ],
        })
      )
      .on("data", (row) => {
        const actual = row["Actual_Label"].trim().toLowerCase();
        const predicted = row["Prediction"].trim().toLowerCase();
        const responseTime = parseFloat(row["Response_Time_ms"]) || 0;
        totalTime += responseTime;
        count++;

        const actualLabel = actual === "bad" ? "phishing" : "legitimate";
        const predictedLabel = predicted === "bad" ? "phishing" : "legitimate";

        if (actualLabel === "phishing" && predictedLabel === "phishing") TP++;
        else if (actualLabel === "phishing" && predictedLabel === "legitimate")
          FN++;
        else if (actualLabel === "legitimate" && predictedLabel === "phishing")
          FP++;
        else if (
          actualLabel === "legitimate" &&
          predictedLabel === "legitimate"
        )
          TN++;
      })
      .on("end", () => {
        const accuracy = ((TP + TN) / (TP + TN + FP + FN)).toFixed(4);
        const precision = (TP / (TP + FP) || 0).toFixed(4);
        const recall = (TP / (TP + FN) || 0).toFixed(4);
        const f1 = (
          (2 * (precision * recall)) /
            (parseFloat(precision) + parseFloat(recall)) || 0
        ).toFixed(4);

        resolve({
          filePath,
          TP,
          FP,
          TN,
          FN,
          count,
          totalTime,
          avgTime: (totalTime / count).toFixed(2),
          accuracy,
          precision,
          recall,
          f1,
        });
      });
  });
}

// Process all CSV files
(async () => {
  let totalTP = 0,
    totalFP = 0,
    totalTN = 0,
    totalFN = 0,
    totalCount = 0,
    grandTotalTime = 0;

  console.log("\n=== Individual File Results ===");

  for (const file of csvFiles) {
    const result = await processCSV(file);

    console.log(`\nFile: ${file}`);
    console.log(
      `TP: ${result.TP}, FN: ${result.FN}, FP: ${result.FP}, TN: ${result.TN}`
    );
    console.log(`Accuracy: ${result.accuracy}`);
    console.log(`Precision: ${result.precision}`);
    console.log(`Recall: ${result.recall}`);
    console.log(`F1-Score: ${result.f1}`);
    console.log(`Total URLs: ${result.count}`);
    console.log(`Total Response Time (ms): ${result.totalTime}`);
    console.log(`Average Time per URL (ms): ${result.avgTime}`);

    totalTP += result.TP;
    totalFP += result.FP;
    totalTN += result.TN;
    totalFN += result.FN;
    totalCount += result.count;
    grandTotalTime += result.totalTime;
  }

  // Combined metrics
  const combinedAccuracy = (
    (totalTP + totalTN) /
    (totalTP + totalTN + totalFP + totalFN)
  ).toFixed(4);
  const combinedPrecision = (totalTP / (totalTP + totalFP) || 0).toFixed(4);
  const combinedRecall = (totalTP / (totalTP + totalFN) || 0).toFixed(4);
  const combinedF1 = (
    (2 * (combinedPrecision * combinedRecall)) /
      (parseFloat(combinedPrecision) + parseFloat(combinedRecall)) || 0
  ).toFixed(4);

  console.log("\n\n=== Combined Results Across All Files ===");
  console.log(`TP: ${totalTP}, FN: ${totalFN}, FP: ${totalFP}, TN: ${totalTN}`);
  console.log(`Accuracy: ${combinedAccuracy}`);
  console.log(`Precision: ${combinedPrecision}`);
  console.log(`Recall: ${combinedRecall}`);
  console.log(`F1-Score: ${combinedF1}`);
  console.log(`Total URLs: ${totalCount}`);
  console.log(`Total Response Time (ms): ${grandTotalTime}`);
  console.log(
    `Average Time per URL (ms): ${(grandTotalTime / totalCount).toFixed(2)}`
  );
})();
