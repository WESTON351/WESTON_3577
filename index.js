const express = require("express");
const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());

// Serves the blue AI chat interface
app.get("/", (req, res) => {
  res.send(`<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>AI Chat</title>
  <style>
    * { box-sizing: border-box; font-family: system-ui, sans-serif; }
    body { background: #0b132b; color: #ffffff; margin: 0; display: flex; flex-direction: column; height: 100vh; }
    #top-bar { background: #1c2541; padding: 12px 16px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #3a506b; }
    select { background: #0b132b; color: #ffffff; border: 1px solid #3b82f6; padding: 8px 12px; border-radius: 6px; font-size: 0.95rem; outline: none; }
    #chat { flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 12px; }
    .msg { padding: 12px 16px; border-radius: 12px; max-width: 82%; line-height: 1.5; word-wrap: break-word; white-space: pre-wrap; }
    .user { background: #2563eb; align-self: flex-end; }
    .bot { background: #1c2541; border: 1px solid #3a506b; align-self: flex-start; }
    #form { display: flex; padding: 12px; background: #1c2541; gap: 8px; border-top: 1px solid #3a506b; }
    input { flex: 1; padding: 12px; border-radius: 8px; border: 1px solid #3b82f6; background: #0b132b; color: white; outline: none; font-size: 1rem; }
    button { padding: 12px 20px; background: #2563eb; color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: bold; }
  </style>
</head>
<body>
  <div id="top-bar">
    <strong>AI Assistant</strong>
    <select id="model">
      <option value="openai">GPT (Default)</option>
      <option value="deepseek">DeepSeek</option>
      <option value="mistral">Mistral</option>
      <option value="llama">Llama</option>
    </select>
  </div>
  <div id="chat"><div class="msg bot">Hello! Ask me anything.</div></div>
  <form id="form">
    <input id="input" placeholder="Ask anything..." required autocomplete="off" />
    <button type="submit">Send</button>
  </form>
  <script>
    const chat = document.getElementById("chat");
    const form = document.getElementById("form");
    const input = document.getElementById("input");
    const modelSelect = document.getElementById("model");

    form.onsubmit = async (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      input.value = "";

      const userDiv = document.createElement("div");
      userDiv.className = "msg user";
      userDiv.textContent = text;
      chat.appendChild(userDiv);

      const botDiv = document.createElement("div");
      botDiv.className = "msg bot";
      botDiv.textContent = "Thinking...";
      chat.appendChild(botDiv);
      chat.scrollTop = chat.scrollHeight;

      try {
        const res = await fetch("/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: text, model: modelSelect.value })
        });
        const data = await res.json();
        botDiv.textContent = data.reply;
      } catch (err) {
        botDiv.textContent = "Server error. Wait 30 seconds for Render to wake up and try again.";
      }
      chat.scrollTop = chat.scrollHeight;
    };
  </script>
</body>
</html>`);
});

// Fetches the AI response on Render's server (bypasses school Wi-Fi blocks)
app.post("/chat", async (req, res) => {
  const { prompt, model } = req.body;
  try {
    const url = "https://text.pollinations.ai/" + encodeURIComponent(prompt) + "?model=" + encodeURIComponent(model || "openai");
    const response = await fetch(url);
    const reply = await response.text();
    res.json({ reply });
  } catch (err) {
    res.json({ reply: "Could not reach AI provider." });
  }
});

app.listen(PORT, () => console.log("AI server running on port " + PORT));
