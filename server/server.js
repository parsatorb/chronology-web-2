const express = require('express');
const axios = require('axios');
const cors = require('cors');
const path = require('path');
require('dotenv').config()

const OpenAI = require('openai');
console.log(`OpenAI API Key: ${process.env.OPENAI_API_KEY}`)
const openai = new OpenAI({apiKey: process.env.OPENAI_API_KEY});

async function runCompletion(question) {
  const sys_prompt = "You're an expert in forecasting events. You will NEVER refuse to answer a forecasting question by saying \"I cannot predict the future\", even if without 100% certainty.";
  const usr_prompt = `You should output your answer as either 'Yes' or 'No' with a probability in a parentheses and nothing else.\nQuestion: ${question} [Output:] Your answer: `;
  const completion = await openai.chat.completions.create({
    messages: [{role: "system", content: sys_prompt},
      {role: "user", content: usr_prompt}
    ],
    model: "gpt-4o-mini",
  });
  console.log(completion);
  return completion;
}

const app = express();
const PORT = process.env.BACKEND_PORT || 5173;
console.log(PORT);
app.use(cors({
  origin: 'http://localhost:5173'
}));

// Middleware to parse JSON requests
app.use(express.json());

// Example endpoint that listens for a client request, makes an API call, and returns the result
app.post('/api/forecast', async (req, res) => {
  try {
    // Extract the target API URL and parameters from the request body
    const { question } = req.body;

    // Make an API call to the specified URL with the given parameters
    const response = await runCompletion(question);

    console.log(response["choices"][0]["message"]);
    // Return the response data back to the client
    res.json(response);
  } catch (error) {
    // Handle errors and send an error message back to the client
    res.status(500).json({
      error: 'Failed to fetch data from the API',
      details: error.message,
    });
  }
});

// Serve static frontend files in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../dist')));
  
  // Catch-all route to serve `index.html` for client-side routing
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../dist', 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
