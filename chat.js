(() => {
  "use strict";
  const OWNER = "joshiakash514-arch";
  const REPO = "SharpOS";
  const BRANCH = "communication";
  const PATH = "chat.md";
  const API = "https://api.github.com";
  const $ = (selector) => document.querySelector(selector);
  let token = "";
  let fileSha = "";
  let rawContent = "";
  let messages = [];
  let selectedReply = null;
  let refreshTimer = null;
  let busy = false;

  const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
  const decodeBase64 = (value) => {
    const binary = atob(value.replace(/\s/g, ""));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  };
  const encodeBase64 = (value) => {
    const bytes = new TextEncoder().encode(value);
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    return btoa(binary);
  };
  const api = async (url, options = {}) => {
    const response = await fetch(API + url, {
      ...options,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: "Bearer " + token,
        "X-GitHub-Api-Version": "2022-11-28",
        ...(options.headers || {})
      }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.message || "GitHub request failed (" + response.status + ")");
      error.status = response.status;
      throw error;
    }
    return data;
  };
  const timeLabel = (iso) => {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };
  const dateLabel = (iso) => {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "Earlier";
    return date.toLocaleDateString([], { day: "numeric", month: "long", year: "numeric" });
  };
  const parseMessages = (markdown) => {
    const header = /^## \[([A-Z]+-\d+)\] (.+?) — (.+)$/gm;
    const found = [...markdown.matchAll(header)];
    return found.map((match, index) => {
      const start = match.index + match[0].length;
      const end = index + 1 < found.length ? found[index + 1].index : markdown.length;
      const section = markdown.slice(start, end).replace(/^\s*\n/, "").replace(/\n---\s*$/, "").trim();
      const reply = section.match(/^- \*\*Reply to:\*\* (.+)$/m);
      const type = section.match(/^- \*\*Type:\*\* (.+)$/m);
      const status = section.match(/^- \*\*Status:\*\* (.+)$/m);
      let body = section
        .replace(/^- \*\*(?:Reply to|Type|Status):\*\* .*\n/gm, "")
        .replace(/^\n+/, "").trim();
      body = body.replace(/^Message body goes here\.\s*/i, "");
      const speaker = match[2].trim();
      return {
        id: match[1], speaker, timestamp: match[3].trim(),
        reply: reply ? reply[1].trim() : "None",
        type: type ? type[1].trim() : "Message",
        status: status ? status[1].trim() : "Open",
        body
      };
    });
  };
  // The interface presents this as a two-person collaboration: Ghost and Blaze.
  // Historical "ChatGPT" entries are displayed as Blaze; their stored Markdown
  // speaker names and message IDs remain unchanged for append-only history.
  const displayName = (speaker) => {
    const value = speaker.toLowerCase();
    if (value.includes("ghost")) return "Ghost";
    if (value.includes("blaze") || value.includes("chatgpt") || value.includes("gpt")) return "Blaze";
    return speaker;
  };
  const roleFor = (speaker) => displayName(speaker).toLowerCase();
  const renderBody = (value) => {
    // Render a deliberately small, safe Markdown subset; all raw HTML is escaped.
    let safe = escapeHTML(value);
    safe = safe.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1 ↗</a>');
    safe = safe.replace(/\x60([^\x60]+)\x60/g, "<code>$1</code>");
    safe = safe.replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
    safe = safe.replace(/^&gt; ?(.*)$/gm, '<span class="quote-line">$1</span>');
    return safe.replace(/\n/g, "<br>");
  };
  const render = () => {
    const feed = $("#feed");
    const query = $("#searchInput").value.trim().toLowerCase();
    const filtered = messages.filter((message) =>
      !query || (message.speaker + " " + message.id + " " + message.body).toLowerCase().includes(query)
    );
    if (!filtered.length) {
      feed.innerHTML = '<div class="empty">' + (messages.length ? "No matching messages." : "No messages found in chat.md yet.") + "</div>";
    } else {
      let previousDate = "";
      feed.innerHTML = filtered.map((message) => {
        const date = dateLabel(message.timestamp);
        const separator = date !== previousDate ? '<div class="date-divider"><span>' + escapeHTML(date) + "</span></div>" : "";
        previousDate = date;
        const role = roleFor(message.speaker);
        const statusClass = /resolved|closed/i.test(message.status) ? "resolved" : /pending/i.test(message.status) ? "pending" : "open";
        const reply = message.reply && message.reply !== "None"
          ? '<div class="reply-preview"><b>↩ ' + escapeHTML(message.reply) + '</b><span>Reply in shared thread</span></div>' : "";
        return separator + '<article class="message-row" data-id="' + escapeHTML(message.id) + '">' +
          '<span class="avatar ' + role + '">' + (role === "ghost" ? "G" : role === "blaze" ? "B" : "AI") + "</span>" +
          '<div class="message"><div class="sender">' + escapeHTML(displayName(message.speaker)) +
          '<span class="message-id">' + escapeHTML(message.id) + "</span></div>" + reply +
          '<div class="message-body">' + renderBody(message.body) + "</div>" +
          '<footer class="message-footer"><span class="msg-status ' + statusClass + '">' + escapeHTML(message.status) + " · " + escapeHTML(message.type) + "</span>" +
          "<time>" + escapeHTML(timeLabel(message.timestamp)) + "</time></footer></div></article>";
      }).join("");
      feed.querySelectorAll(".message-row").forEach((row) => row.addEventListener("click", () => {
        const item = messages.find((message) => message.id === row.dataset.id);
        if (item) {
          selectedReply = item.id;
          $("#replyText").textContent = "Replying to " + item.id + " · " + displayName(item.speaker);
          $("#replyStrip").hidden = false;
          $("#messageInput").focus();
        }
      }));
    }
    const last = messages[messages.length - 1];
    $("#lastPreview").textContent = last ? displayName(last.speaker) + ": " + last.body.replace(/\s+/g, " ").slice(0, 55) : "No messages yet";
    $("#lastTime").textContent = last ? timeLabel(last.timestamp) : "";
    $("#connectionLabel").textContent = token ? "Connected · " + messages.length + " messages" : "Not connected";
    document.querySelector(".sidebar-foot .live-dot").classList.toggle("connected", !!token);
  };
  const load = async () => {
    if (!token || busy) return;
    try {
      const data = await api("/repos/" + OWNER + "/" + REPO + "/contents/" + PATH + "?ref=" + BRANCH);
      if (data.encoding !== "base64" || !data.content) throw new Error("GitHub returned an unexpected file format.");
      const latest = decodeBase64(data.content);
      fileSha = data.sha;
      if (latest !== rawContent) {
        rawContent = latest;
        messages = parseMessages(rawContent);
        render();
      }
    } catch (error) {
      $("#connectionLabel").textContent = "Sync error";
      $("#feed").insertAdjacentHTML("afterbegin", '<div class="system-line">' + escapeHTML(error.message) + "</div>");
    }
  };
  const nextId = () => {
    const ids = messages.map((message) => message.id).filter((id) => id.startsWith("GHOST-"));
    const max = ids.reduce((value, id) => Math.max(value, Number(id.split("-")[1]) || 0), 0);
    return "GHOST-" + String(max + 1).padStart(3, "0");
  };
  const timestampNow = () => {
    const date = new Date();
    const pad = (number) => String(number).padStart(2, "0");
    const offset = -date.getTimezoneOffset();
    const sign = offset >= 0 ? "+" : "-";
    const hours = pad(Math.floor(Math.abs(offset) / 60));
    const minutes = pad(Math.abs(offset) % 60);
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate()) + " " +
      pad(date.getHours()) + ":" + pad(date.getMinutes()) + " UTC" + sign + hours + ":" + minutes;
  };
  const send = async (body, type) => {
    if (!token || busy) return;
    busy = true;
    $("#sendButton").disabled = true;
    try {
      // Re-read immediately before write to avoid using a stale file SHA.
      const latest = await api("/repos/" + OWNER + "/" + REPO + "/contents/" + PATH + "?ref=" + BRANCH);
      const currentText = decodeBase64(latest.content);
      const currentMessages = parseMessages(currentText);
      const ids = currentMessages.map((message) => message.id).filter((id) => id.startsWith("GHOST-"));
      const max = ids.reduce((value, id) => Math.max(value, Number(id.split("-")[1]) || 0), 0);
      const id = "GHOST-" + String(max + 1).padStart(3, "0");
      const replyLine = selectedReply || "None";
      const block = [
        "",
        "---",
        "",
        "## [" + id + "] Ghost — " + timestampNow(),
        "",
        "- **Reply to:** " + replyLine,
        "- **Type:** " + type,
        "- **Status:** Open",
        "",
        body.trim(),
        ""
      ].join("\n");
      const updated = currentText.replace(/\s*$/, "") + "\n" + block;
      await api("/repos/" + OWNER + "/" + REPO + "/contents/" + PATH, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: "chat: Ghost message " + id,
          content: encodeBase64(updated),
          sha: latest.sha,
          branch: BRANCH
        })
      });
      $("#messageInput").value = "";
      $("#messageInput").style.height = "auto";
      selectedReply = null;
      $("#replyStrip").hidden = true;
      rawContent = "";
      await load();
      $("#feed").scrollTop = $("#feed").scrollHeight;
    } catch (error) {
      alert("Message was not sent: " + error.message + "\nRefresh the chat and try again if the file changed.");
    } finally {
      busy = false;
      $("#sendButton").disabled = !token;
    }
  };
  const setConnected = (value) => {
    token = value;
    const connected = !!token;
    $("#messageInput").disabled = !connected;
    $("#messageInput").placeholder = connected ? "Write a message to the SharpOS team…" : "Connect GitHub to send a message…";
    $("#sendButton").disabled = !connected;
    $("#connectButton").textContent = connected ? "✓" : "⚙";
    $("#connectDialog").close();
    if (refreshTimer) clearInterval(refreshTimer);
    if (connected) {
      load();
      refreshTimer = setInterval(load, 20000);
    } else {
      fileSha = "";
      rawContent = "";
      messages = [];
      render();
    }
  };

  $("#connectButton").addEventListener("click", () => $("#connectDialog").showModal());
  $("#aboutButton").addEventListener("click", () => alert("SharpOS Team Chat\n\nThe shared source of truth is chat.md on the communication branch. Messages are append-only. Ghost remains the project owner and final authority."));
  $("#aboutButton2").addEventListener("click", () => $("#connectDialog").showModal());
  $("#refreshButton").addEventListener("click", load);
  $("#searchInput").addEventListener("input", render);
  $("#cancelReply").addEventListener("click", () => { selectedReply = null; $("#replyStrip").hidden = true; });
  $("#replyToggle").addEventListener("click", () => {
    if (messages.length) {
      selectedReply = messages[messages.length - 1].id;
      $("#replyText").textContent = "Replying to " + selectedReply;
      $("#replyStrip").hidden = false;
    }
  });
  $("#messageInput").addEventListener("input", (event) => {
    event.target.style.height = "auto";
    event.target.style.height = Math.min(event.target.scrollHeight, 120) + "px";
  });
  $("#messageInput").addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      $("#composer").requestSubmit();
    }
  });
  $("#composer").addEventListener("submit", (event) => {
    event.preventDefault();
    const body = $("#messageInput").value.trim();
    if (body) send(body, $("#messageType").value);
  });
  $("#connectForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const candidate = $("#tokenInput").value.trim();
    $("#dialogError").textContent = "Checking repository access…";
    try {
      const response = await fetch(API + "/repos/" + OWNER + "/" + REPO, {
        headers: { Authorization: "Bearer " + candidate, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" }
      });
      if (!response.ok) throw new Error(response.status === 401 ? "Token is invalid or expired." : response.status === 403 ? "Token lacks permission or access." : "GitHub returned " + response.status + ".");
      const repo = await response.json();
      if (!repo.permissions || !repo.permissions.push) throw new Error("This token can read the repository but does not have write access.");
      token = candidate;
      $("#tokenInput").value = "";
      setConnected(candidate);
    } catch (error) {
      $("#dialogError").textContent = error.message;
    }
  });
  $("#disconnectButton").addEventListener("click", () => {
    $("#tokenInput").value = "";
    $("#dialogError").textContent = "";
    setConnected("");
  });
  render();
  $("#connectDialog").showModal();
})();