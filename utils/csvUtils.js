const fs = require("fs");
const csv = require("csv-parser");
const createCsvWriter = require("csv-writer").createObjectCsvWriter;
const { CSV_FILE_PATH, OUTPUT_DIR } = require("../config");

// Read CSV
function readCSV() {
  return new Promise((resolve, reject) => {
    const results = [];
    fs.createReadStream(CSV_FILE_PATH)
      .pipe(csv())
      .on("data", (data) => {
        const url = data.URL || data.url || data.Url;
        const label = (data.Label || data.label || data.LABEL || "")
          .toLowerCase()
          .trim();

        if (url && label) results.push({ url, label });
      })
      .on("end", () => resolve(results))
      .on("error", (err) => reject(err));
  });
}

// Save results to CSV
async function saveResultsToCSV(results, filename, customHeader = null) {
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  const defaultHeader = [
    { id: "url", title: "URL" },
    { id: "actualLabel", title: "Actual_Label" },
    { id: "prediction", title: "Prediction" },
    { id: "correct", title: "Correct" },
    { id: "responseTime", title: "Response_Time_ms" },
  ];

  const csvWriter = createCsvWriter({
    path: `${OUTPUT_DIR}/${filename}`,
    header: customHeader || defaultHeader,
  });

  const records = results.map((r) => ({
    url: r.url,
    actualLabel: r.label,
    prediction: r.prediction,
    correct: r.prediction === r.label && r.success,
    responseTime: r.responseTime,
    error: r.error || "",
  }));

  await csvWriter.writeRecords(records);
  console.log(`Results saved to ${OUTPUT_DIR}/${filename}`);
}

module.exports = { readCSV, saveResultsToCSV };
