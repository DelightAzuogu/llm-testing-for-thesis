const OpenAI = require("openai");
const Ajv = require("ajv");
const { predictionSchema, OPENAI_API_KEY } = require("../config");

const client = new OpenAI({ apiKey: OPENAI_API_KEY });
const ajv = new Ajv();
const validate = ajv.compile(predictionSchema);

async function callChatGPT(url, retries = 3) {
  const startTime = Date.now();

  const prompt = `You are a URL classification model. Your task is to classify a URL as either "phishing" or "legitimate".

The response must be a JSON object with a single key "classification". 
The value for this key must be a string, either "phishing" or "legitimate". 
Do not include any other text or explanation.

URL: ${url}`;

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const response = await client.chat.completions.create({
        model: "gpt-5-mini",
        messages: [
          {
            role: "system",
            content: `The ONLY valid output is a JSON object conforming to this schema: ${JSON.stringify(
              predictionSchema
            )}`,
          },
          { role: "user", content: prompt },
        ],
        response_format: { type: "json_object" },
      });

      const endTime = Date.now();
      const responseTime = endTime - startTime;

      let predictionData;
      try {
        predictionData = JSON.parse(response.choices[0].message.content);
      } catch (err) {
        if (attempt === retries) {
          return {
            prediction: "undecisive",
            responseTime,
            success: false,
            error: "Invalid JSON from model",
          };
        }
        continue;
      }

      if (!validate(predictionData)) {
        if (attempt === retries) {
          return {
            prediction: "undecisive",
            responseTime,
            success: false,
            error: "Schema mismatch",
          };
        }
        continue;
      }

      let prediction = predictionData.classification;
      if (prediction === "phishing") prediction = "bad";
      if (prediction === "legitimate") prediction = "good";

      return { prediction, responseTime, success: true };
    } catch (error) {
      console.error("Error calling ChatGPT API:", error.message);

      if (attempt === retries) {
        return {
          prediction: "error",
          responseTime: Date.now() - startTime,
          success: false,
          error: error.message,
        };
      }
    }
  }
}

module.exports = { callChatGPT };
