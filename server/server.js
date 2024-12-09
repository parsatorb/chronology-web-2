const express = require('express');
const axios = require('axios');
const cors = require('cors');
const path = require('path');
require('dotenv').config()

const OpenAI = require('openai');
const Anthropic = require('@anthropic-ai/sdk')
console.log(`OpenAI API Key: ${process.env.OPENAI_API_KEY}`)
const openai = new OpenAI({apiKey: process.env.OPENAI_API_KEY});
console.log(`Anthropic API Key: ${process.env.ANTHROPIC_API_KEY}`)
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY, // This is the default and can be omitted
});


function formatPrompt(question, articles) {
  const sys_prompt =`You're an expert in forecasting events. You will NEVER refuse to answer a forecasting question by saying "I cannot predict the future", even if without 100% certainty. When answering questions, always provide the probability of "Yes" and "No" in percentage form, ensuring they sum to 100%. Your response must strictly follow this format: "Yes: X%, No: Y%".`;
  var usr_prompt = ""
  if (articles) {
    const n_articles = articles.length;
    // articles.forEach(item => console.log(item));
    var article_snippets = "";
    for (var i = 0; i < n_articles; i++) {
      const d = new Date(Date.parse(articles[i].date_publish));
      console.log(d);
      const datestr = d.getFullYear() + "-" + (d.getMonth()+1) + "-" + d.getDate();
      article_snippets += `Article ${i} (${datestr}): ${articles[i].title}\n`;
    }
    usr_prompt = `You should output the probability of "Yes" and "No" as percentages summing to 100%. Below are the top ${n_articles} relevant news article fragments retrieved for the question, which may or may not assist you in making a forecast.
${article_snippets}

Question: ${question}
Provide your answer in the following format:
[Output:] Yes: X%, No: Y%`;
  }
  else{
    usr_prompt = `You should output the probability of "Yes" and "No" as percentages summing to 100%. 

Question: ${question}
Provide your answer in the following format:
[Output:] Yes: X%, No: Y%"""`
  }
  console.log(sys_prompt)
  console.log(usr_prompt)
  return {'sys_prompt': sys_prompt, 
    'usr_prompt': usr_prompt};
}

async function runCompletion(sys_prompt, usr_prompt) {
  // const sys_prompt = "You're an expert in forecasting events. You will NEVER refuse to answer a forecasting question by saying \"I cannot predict the future\", even if without 100% certainty.";
  // const usr_prompt = `You should output your answer as either 'Yes' or 'No' with a probability in a parentheses and nothing else.\nQuestion: ${question} [Output:] Your answer: `;
  const provider = "anthropic";
  // const provider = "openai";
  var completion = "";
  if (provider === "openai"){
    completion = await openai.chat.completions.create({
      messages: [{role: "system", content: sys_prompt},
        {role: "user", content: usr_prompt}
      ],
      model: "gpt-4o-mini",
    });
    return completion["choices"][0]["message"]["content"]
  } else if (provider === "anthropic") {
    //
    completion = await anthropic.messages.create({
      max_tokens: 1024,
      system: sys_prompt,
      messages: [{ 
        role: 'user',
        content:  [{type: "text", text: usr_prompt}]
      }],
      model: 'claude-3-5-sonnet-20240620',
    });
    return completion["content"][0]["text"];
  // console.log(message.content);
  }
}

// Search for news articles.
async function runSearch(question) {
  // Define the API endpoint and payload
  const url = 'http://mengyer.ddns.net:22444/search'; // Replace with your API URL
  const payload = {
      query: question,
      start_date: "2024-04-01",
      end_date: "2024-11-20",
      top_k: 20
  };

  try {
    const response = await axios.post(url, payload);
    // Log the response data
    console.log('Response from API:');
    console.log(response.data);
    return response.data;
  } catch (error) {
    console.error('Error calling API:');
    if (error.response) {
        console.error(`Status: ${error.response.status}`);
        console.error(`Data: ${error.response.data}`);
    } else {
        console.error(error.message);
    }
    return null;
  }
}

const app = express();
const PORT = process.env.PORT || 5173;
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
    const {sys_prompt, usr_prompt} = formatPrompt(question);
    const response = await runCompletion(sys_prompt, usr_prompt);

    // console.log(response["choices"][0]["message"]);
    // Return the response data back to the client
    res.json({forecast: response});
  } catch (error) {
    // Handle errors and send an error message back to the client
    res.status(500).json({
      error: 'Failed to fetch data from the API',
      details: error.message,
    });
  }
});

// Example endpoint that listens for a client request, makes an API call, and returns the result
app.post('/api/forecastv2', async (req, res) => {
  try {
    // Extract the target API URL and parameters from the request body
    const { question } = req.body;

    const searchResult = await runSearch(question);
    // console.log(searchResult);
    const {sys_prompt, usr_prompt} = formatPrompt(question, searchResult['results'])

    console.log(sys_prompt)
    console.log(usr_prompt)
    // Make an API call to the specified URL with the given parameters
    const response = await runCompletion(sys_prompt, usr_prompt);

    console.log(response);
    // Return the response data back to the client
    res.json({
      forecast: response, 
      search_result: searchResult
    });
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
