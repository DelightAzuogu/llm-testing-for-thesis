const { GoogleGenerativeAI } = require("@google/generative-ai");
const { GENERATIVE_AI_ERROR } = require("../config");

async function callGeminiModel(url, apiKey) {
  const startTime = Date.now();

  try {
    const genAI = new GoogleGenerativeAI(apiKey);

    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      temperature: 0.1,
    });

    const prompt = `Classify the following URL as either "phishing" or "legitimate".
Only respond with one word: either "phishing" or "legitimate".

URL: ${url}`;

    const result = await model.generateContent(prompt);

    const response = result.response;

    const textOutput =
      response?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || "")
        .join(" ")
        .trim()
        .toLowerCase() || "";

    if (textOutput.includes(GENERATIVE_AI_ERROR.toLowerCase())) {
      console.error(
        `Gemini call for ${url} returned a fulfillment error: ${textOutput}`
      );

      return {
        prediction: "error",
        responseTime: Date.now() - startTime,
        success: false,
        error: textOutput,
      };
    }

    let prediction = "undecisive";
    if (textOutput.includes("phishing")) prediction = "bad";
    else if (textOutput.includes("legitimate")) prediction = "good";

    return {
      prediction,
      responseTime: Date.now() - startTime,
      success: prediction !== "undecisive",
    };
  } catch (error) {
    console.error("Error calling Gemini API (rejection):", error.message);
    throw error;
  }
}

module.exports = { callGeminiModel };
