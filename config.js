require("dotenv").config();

// Configuration - Constants
const OLLAMA_BASE_URL = "http://localhost:11434";

const Models = {
  qwen3: "qwen3-1B",
  qwen3FineTuned: "qwen3-1B-finetuned",
  gemma2B: "gemma-2B",
  phi3FineTuned: "phi3-finetuned",
  phi3: "phi3-normal",
  gemma3: "gemma3:1B",
  gemma3FineTuned: "gemma3-1B-finetuned",
  llama3: "llama3",
};

const OPENAI_API_KEY = process.env.CHATGPT_API_KEY || "";

const CSV_FILE_PATH = "./phishing_site_urls.csv";
const OUTPUT_DIR = "./results";
const TEST_DATA_LIMIT = 100000;
const GENERATIVE_AI_ERROR = "[GoogleGenerativeAI Error]";

// Ajv schema validation
const predictionSchema = {
  type: "object",
  properties: {
    classification: {
      type: "string",
      enum: ["phishing", "legitimate"],
    },
  },
  required: ["classification"],
  additionalProperties: false,
};

// Global variable to hold the parsed API keys
let GEMINI_API_KEYS = [];
// Global variable to track the index of the last used API key
let currentGeminiApiKeyIndex = -1;

function initializeApiKeys() {
  console.log("Initializing Gemini API keys...");
  if (process.env.GEMINI_API_KEY) {
    GEMINI_API_KEYS = process.env.GEMINI_API_KEY.split(",")
      .map((key) => key.trim())
      .filter((key) => key.length > 0);
  }

  console.log(GEMINI_API_KEYS);

  if (GEMINI_API_KEYS.length === 0) {
    throw new Error(
      "GEMINI_API_KEY environment variable is missing or empty after parsing."
    );
  }
}

function fetchNextGeminiApiKey() {
  currentGeminiApiKeyIndex =
    (currentGeminiApiKeyIndex + 1) % GEMINI_API_KEYS.length;

  return GEMINI_API_KEYS[currentGeminiApiKeyIndex];
}

function getGeminiApiKeyCount() {
  return GEMINI_API_KEYS.length;
}

module.exports = {
  OLLAMA_BASE_URL,
  Models,
  CSV_FILE_PATH,
  OUTPUT_DIR,
  TEST_DATA_LIMIT,
  GENERATIVE_AI_ERROR,
  predictionSchema,
  initializeApiKeys,
  fetchNextGeminiApiKey,
  getGeminiApiKeyCount,
  OPENAI_API_KEY,
};
