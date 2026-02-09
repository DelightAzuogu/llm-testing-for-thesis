const { fetchNextGeminiApiKey } = require("../config");

async function processInBatches(data, batchSize, callModel, apiKeyCount) {
  const results = [];
  const allFailedURLs = [];
  const totalItems = data.length;
  const ONE_HOUR_MS = 60 * 60 * 1000;

  for (let i = 0; i < totalItems; i += batchSize) {
    let batch = data.slice(i, i + batchSize);
    let batchSucceeded = false;
    let attempt = 0;

    console.log(
      `Processing batch ${Math.floor(i / batchSize) + 1} of ${Math.ceil(
        totalItems / batchSize
      )} with ${batch.length} items.`
    );

    do {
      attempt++;
      const apiKey = fetchNextGeminiApiKey();

      console.log(
        `-> Attempt ${attempt} with API Key #${apiKey} (${
          attempt - 1
        } retries on this batch).`
      );

      const promises = batch.map(({ url, label }) => {
        return callModel(url, apiKey).then((result) => ({
          url,
          label,
          ...result,
        }));
      });

      const batchResults = await Promise.allSettled(promises);
      const batchFailedURLs = [];
      let shouldRetry = false;

      batchResults.forEach((settledResult) => {
        if (settledResult.status === "fulfilled") {
          const result = settledResult.value;

          // Check for logical failure (a fulfillment error from callGeminiModel)
          if (!result.success) {
            console.log(
              `Result for ${result.url}: Prediction=${result.prediction}, Success=${result.success}`
            );

            batchFailedURLs.push(result);

            if (result.prediction !== "undecisive") {
              shouldRetry = true;
            }
          }
        } else {
          // Promise rejected (e.g., network error, major API error)
          const failedUrlObject = {
            url: "unknown_url",
            label: "unknown_label",
            prediction: "error",
            success: false,
            error: settledResult.reason.message,
          };
          batchFailedURLs.push(failedUrlObject);
          shouldRetry = true;
        }
      });

      if (!shouldRetry) {
        batchSucceeded = true;

        batchResults.forEach((settledResult) => {
          if (settledResult.status === "fulfilled") {
            results.push(settledResult.value);
          }
        });
        console.log(
          `-> Batch ${
            Math.floor(i / batchSize) + 1
          } succeeded on attempt ${attempt}.`
        );
      } else {
        console.warn(
          `-> Batch ${
            Math.floor(i / batchSize) + 1
          } failed on attempt ${attempt}. Retrying...`
        );

        if (attempt % apiKeyCount === 0) {
          console.error(
            `-> All ${apiKeyCount} keys failed for this batch. Waiting for 1 hour.`
          );
          batchFailedURLs.forEach((f) => {
            allFailedURLs.push(f);
          });
          await new Promise((resolve) => setTimeout(resolve, ONE_HOUR_MS));
        }
      }
    } while (!batchSucceeded);
  }

  return { results, failedURLs: allFailedURLs };
}

module.exports = { processInBatches };
