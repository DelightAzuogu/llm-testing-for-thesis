const express = require("express");
const {
  Models,
  CSV_FILE_PATH,
  OUTPUT_DIR,
  initializeApiKeys,
} = require("./config");
const {
  router: ollamaRouter,
  createModelEndpoint,
} = require("./routes/ollamaRoutes");
const geminiRouter = require("./routes/geminiRoutes");
const chatgptRouter = require("./routes/chatgptRoutes");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());

Object.entries(Models).forEach(([route, modelName]) => {
  createModelEndpoint(route, modelName);
});
app.use("/", ollamaRouter);

// Register Gemini endpoint
app.use("/", geminiRouter);

// Register ChatGPT endpoint
app.use("/", chatgptRouter);

// Start server
app.listen(PORT, () => {
  try {
    initializeApiKeys();
  } catch (e) {
    console.error(e.message);
  }

  console.log(`Server running on port ${PORT}`);
  console.log(`CSV File Path: ${CSV_FILE_PATH}`);
  console.log(`Output Directory: ${OUTPUT_DIR}`);
  console.log(`Endpoints:`);
  Object.entries(Models).forEach(([route, modelName]) => {
    console.log(` - POST /${route} (Model: ${modelName})`);
    console.log(
      ` - POST /${route}-v2 (Model: ${modelName} - simplified prompt)`,
    );
  });
  console.log(` - POST /gemini (Model: gemini-2.5-flash)`);
  console.log(` - POST /chatgpt (Model: gpt-5-mini)`);
});
