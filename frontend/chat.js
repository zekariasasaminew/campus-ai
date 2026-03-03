(() => {
  // ── Session ID ──────────────────────────────────────────────────────────────

  let sessionId = localStorage.getItem("campus-ai-session");
  if (!sessionId) {
    sessionId = crypto.randomUUID();
    localStorage.setItem("campus-ai-session", sessionId);
  }

  // ── Element refs ────────────────────────────────────────────────────────────

  const messagesEl = document.getElementById("messages");
  const inputEl = document.getElementById("input");
  const sendBtn = document.getElementById("sendBtn");
  const resetBtn = document.getElementById("resetBtn");

  // ── State ───────────────────────────────────────────────────────────────────

  let isLoading = false;

  // ── Auto-resize textarea ────────────────────────────────────────────────────

  inputEl.addEventListener("input", () => {
    inputEl.style.height = "auto";
    inputEl.style.height = inputEl.scrollHeight + "px";
  });

  // ── Send on Enter (not Shift+Enter) ─────────────────────────────────────────

  inputEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });

  sendBtn.addEventListener("click", sendMessage);

  // ── Core functions ───────────────────────────────────────────────────────────

  function scrollToBottom() {
    messagesEl.scrollTo({ top: messagesEl.scrollHeight, behavior: "smooth" });
  }

  function appendMessage(role, text) {
    const wrapper = document.createElement("div");
    wrapper.className = `message ${role}`;

    const bubble = document.createElement("div");
    bubble.className = "bubble";
    bubble.textContent = text;

    wrapper.appendChild(bubble);
    messagesEl.appendChild(wrapper);
    return wrapper;
  }

  function appendLoadingBubble() {
    const wrapper = document.createElement("div");
    wrapper.className = "message assistant";

    const bubble = document.createElement("div");
    bubble.className = "bubble loading";

    for (let i = 0; i < 3; i++) {
      bubble.appendChild(document.createElement("span"));
    }

    wrapper.appendChild(bubble);
    messagesEl.appendChild(wrapper);
    return wrapper;
  }

  async function sendMessage() {
    const message = inputEl.value.trim();
    if (!message || isLoading) return;

    // Append user bubble
    appendMessage("user", message);

    // Clear and reset textarea
    inputEl.value = "";
    inputEl.style.height = "auto";

    // Show loading indicator
    const loadingEl = appendLoadingBubble();
    scrollToBottom();

    // Disable send button
    isLoading = true;
    sendBtn.disabled = true;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, message }),
      });

      loadingEl.remove();

      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const data = await res.json();
      const reply = data.response ?? data.message ?? JSON.stringify(data);
      appendMessage("assistant", reply);
    } catch {
      loadingEl.remove();
      appendMessage("error", "Something went wrong. Please try again.");
    } finally {
      isLoading = false;
      sendBtn.disabled = false;
      scrollToBottom();
    }
  }

  // ── Reset / new chat ─────────────────────────────────────────────────────────

  resetBtn.addEventListener("click", async () => {
    if (!confirm("Start a new chat?")) return;

    try {
      await fetch("/api/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
    } catch {
      // Best-effort reset — continue even if the server call fails
    }

    // Generate a fresh session ID
    sessionId = crypto.randomUUID();
    localStorage.setItem("campus-ai-session", sessionId);

    // Clear messages and restore welcome bubble
    messagesEl.innerHTML = "";
    appendMessage(
      "assistant",
      "Hey, I'm your campus assistant. Ask me anything about student life, marketplace tips, housing, or anything else. 👋"
    );
  });
})();
