const express = require("express");
const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());

let generator = null;
let loadingStatus = "Initializing self-hosted AI model...";

// Load the open-source SmolLM2-135M model directly into Render's memory
(async () => {
  try {
    const { pipeline } = await import("@huggingface/transformers");
    loadingStatus = "Downloading SmolLM2-135M weights (~135MB)...";
    generator = await pipeline("text-generation", "HuggingFaceTB/SmolLM2-135M-Instruct", {
      dtype: "q4"
    });
    loadingStatus = "Ready";
    console.log("Self-hosted AI model loaded successfully!");
  } catch (err) {
    loadingStatus = "Model load failed: " + err.message;
    console.error(err);
  }
})();

app.get("/", (req, res) => {
  res.send(`<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>My Self-Hosted AI</title>
  <style>
    * { box-sizing: border-box; font-family: system-ui, sans-serif; }
    body { background: #0b132b; color: #ffffff; margin: 0; display: flex; flex-direction: column; height: 100vh; }
    #top-bar { background: #1c2541; padding: 14px 18px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #3a506b; }
    #badge { background: #1d4ed8; padding: 4px 10px; border-radius: 12px; font-size: 0.8rem; }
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
    <strong>Self-Hosted AI</strong>
    <span id="badge">SmolLM2-135M (100% Local)</span>
  </div>
  <div id="chat"><div class="msg bot">Running directly on your own server! Ask me anything.</div></div>
  <form id="form">
    <input id="input" placeholder="Type a message..." required autocomplete="off" />
    <button type="submit">Send</button>
  </form>
  <script>
    const chat = document.getElementById("chat");
    const form = document.getElementById("form");
    const input = document.getElementById("input");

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
      botDiv.textContent = "Generating on server CPU...";
      chat.appendChild(botDiv);
      chat.scrollTop = chat.scrollHeight;

      try {
        const res = await fetch("/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: text })
        });
        const data = await res.json();
        botDiv.textContent = data.reply;
      } catch (err) {
        botDiv.textContent = "Server is still starting up—wait 20 seconds and try again.";
      }
      chat.scrollTop = chat.scrollHeight;
    };
  </script>
</body>
</html>`);
});

app.post("/chat", async (req, res) => {
  if (!generator) {
    return res.json({ reply: "Model is still warming up (" + loadingStatus + "). Try again in 15 seconds!" });
  }
  try {
    const messages = [
      { role: "system", content: "You are a helpful, concise AI assistant." },
      { role: "user", content: req.body.prompt }
    ];
    const output = await generator(messages, { max_new_tokens: 150, temperature: 0.7 });
    const reply = output[0].generated_text.at(-1).content;
    res.json({ reply });
  } catch (err) {
    res.json({ reply: "Generation error: " + err.message });
  }
});

app.listen(PORT, () => console.log("Self-hosted AI listening on port " + PORT));
