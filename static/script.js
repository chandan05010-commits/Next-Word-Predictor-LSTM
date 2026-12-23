const seedInput = document.getElementById("seedInput");
const wordCount = document.getElementById("wordCount");
const wordCountVal = document.getElementById("wordCountVal");
const predictBtn = document.getElementById("predictBtn");
const generateBtn = document.getElementById("generateBtn");
const suggestionsBox = document.getElementById("suggestionsBox");
const suggestionsList = document.getElementById("suggestionsList");
const resultBox = document.getElementById("resultBox");
const generatedText = document.getElementById("generatedText");
const copyBtn = document.getElementById("copyBtn");

let latestFullText = "";

wordCount.addEventListener("input", () => {
  wordCountVal.textContent = wordCount.value;
});

document.querySelectorAll(".chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    seedInput.value = chip.dataset.text;
    seedInput.focus();
  });
});

predictBtn.addEventListener("click", async () => {
  const text = seedInput.value.trim();
  if (!text) return;

  predictBtn.disabled = true;
  predictBtn.textContent = "Predicting...";

  try {
    const res = await fetch("/api/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    const data = await res.json();

    if (data.suggestions && data.suggestions.length > 0) {
      suggestionsList.innerHTML = data.suggestions
        .map(
          (item) => `
          <div class="suggestion-card" data-word="${item.word}">
            <div class="suggestion-word">${item.word}</div>
            <div class="suggestion-conf">${item.confidence}% confidence</div>
            <div class="conf-bar">
              <div class="conf-fill" style="width: ${Math.min(item.confidence, 100)}%"></div>
            </div>
          </div>`
        )
        .join("");

      suggestionsBox.classList.remove("hidden");

      document.querySelectorAll(".suggestion-card").forEach((card) => {
        card.addEventListener("click", () => {
          seedInput.value = `${seedInput.value.trim()} ${card.dataset.word}`;
          predictBtn.click();
        });
      });
    }
  } finally {
    predictBtn.disabled = false;
    predictBtn.textContent = "Predict Next Word";
  }
});

generateBtn.addEventListener("click", async () => {
  const text = seedInput.value.trim();
  if (!text) return;

  generateBtn.disabled = true;
  generateBtn.textContent = "Generating...";

  try {
    const res = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, n_words: Number(wordCount.value) }),
    });
    const data = await res.json();

    if (data.full_text) {
      latestFullText = data.full_text;
      const addedHtml = (data.added_words || [])
        .map((w) => `<span class="generated-word">${w}</span>`)
        .join(" ");
      generatedText.innerHTML = `${text} ${addedHtml}`;
      resultBox.classList.remove("hidden");
    }
  } finally {
    generateBtn.disabled = false;
    generateBtn.textContent = "Generate Sentence";
  }
});

copyBtn.addEventListener("click", () => {
  if (!latestFullText) return;
  navigator.clipboard.writeText(latestFullText);
  copyBtn.textContent = "Copied!";
  setTimeout(() => (copyBtn.textContent = "Copy"), 1500);
});