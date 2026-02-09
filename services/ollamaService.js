const ollama = require("ollama");
const Ajv = require("ajv");
const { OLLAMA_BASE_URL, predictionSchema } = require("../config");

const ollamaClient = new ollama.Ollama({ host: OLLAMA_BASE_URL });
const ajv = new Ajv();
const validate = ajv.compile(predictionSchema);

async function callOllamaModel(modelName, url) {
  const startTime = Date.now();

  try {
    const prompt = `You are a URL classification model. Your task is to classify a URL as either "phishing" or "legitimate".

The response must be a JSON object with a single key "classification". The value for this key must be a string, either "phishing" or "legitimate". Do not include any other text or explanation.

URL: ${url}
`;

    const response = await ollamaClient.chat({
      model: modelName,
      messages: [
        {
          role: "system",
          content: `You are a phishing URL detection model. The ONLY valid output is a JSON object conforming to this schema: ${JSON.stringify(
            predictionSchema,
          )}`,
        },
        { role: "user", content: prompt },
      ],
      options: { temperature: 0.1 },
      format: "json",
      stream: false,
    });

    const endTime = Date.now();
    const responseTime = endTime - startTime;

    let predictionData;

    try {
      predictionData = JSON.parse(response.message.content);
    } catch (err) {
      console.error("Failed to parse JSON:", response.message.content);
      return {
        prediction: "undecisive",
        responseTime,
        success: false,
        error: "Invalid JSON from model",
      };
    }

    console.log("predictionData:", predictionData);

    // Validate schema
    if (!validate(predictionData)) {
      console.error("Schema validation failed:", validate.errors);
      return {
        prediction: "undecisive",
        responseTime,
        success: false,
        error: "Schema mismatch",
      };
    }

    let prediction = predictionData.classification;
    if (prediction === "phishing") prediction = "bad";
    if (prediction === "legitimate") prediction = "good";

    return { prediction, responseTime, success: true };
  } catch (error) {
    console.log(error);
    const endTime = Date.now();
    return {
      prediction: "error",
      responseTime: endTime - startTime,
      success: false,
      error: error.message,
    };
  }
}

module.exports = { callOllamaModel };
