const { callChatGPT } = require("../services/chatgptService");

async function processBatch(urls) {
  const promises = urls.map(({ url, label }) =>
    callChatGPT(url).then((result) => ({
      url,
      label,
      ...result,
    }))
  );

  const settled = await Promise.allSettled(promises);

  const results = [];
  const failed = [];

  settled.forEach((res, i) => {
    if (res.status === "fulfilled") {
      console.log(
        `Result for ${res.value.url}: Prediction=${res.value.prediction}, label=${res.value.label}, Success=${res.value.success}`
      );
      results.push(res.value);
      if (!res.value.success || res.value.prediction === "undecisive") {
        failed.push(res.value);
      }
    } else {
      console.error(
        `Error processing ${urls[i].url}:`,
        res.reason.message || res.reason
      );
      const { url, label } = urls[i];
      failed.push({
        url,
        label,
        prediction: "error",
        success: false,
        error: res.reason.message || String(res.reason),
      });
    }
  });

  return { results, failed };
}

module.exports = { processBatch };
