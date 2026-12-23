(() => {
  "use strict";
  // This composer is the Ghost-side interface. GitHub commit authorship remains
  // the authoritative source for attribution; the UI never rewrites old records.
  const OWNER = "joshiakash514-arch", REPO = "SharpOS", BRANCH = "communication", PATH = "chat.md";
  const API = "https://api.github.com";
  const $ = (selector) => document.querySelector(selector);
  let token = "", rawContent = "", messages = [], selectedReply = null, refreshTimer = null, busy = false;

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
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(binary);
  };
  const api = async (url, options = {}) => {
    const response = await fetch(API + url, {
      ...options,
      headers: { Accept: "application/vnd.github+json", Authorization: "Bearer " + token,
        "X-GitHub-Api-Version": "2022-11-28", ...(options.headers || {}) }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.message || "GitHub request failed (" + response.status + ")");
      error.status = response.status;
      throw error;
    }
    return data;
  };
  const parseTimestamp = (value) => {
    const match = String(value).match(/^(\\d{4}-\\d{2}-\\d{2}) (\\d{2}:\\d{2})(?::(\\d{2}))? UTC([+-]\\d{2}:\\d{2})$/);
    const normalized = match ? match[1] + "T" + match[2] + ":" + (match[3] || "00") + match[4] : value;
    const date = new Date(normalized);
    return Number.isNaN(date.getTime()) ? null : date;
  };
  const timeLabel = (value) => {
    const date = parseTimestamp(value);
    return date ? date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : value;
  };
  const dateLabel = (value) => {
    const date = parseTimestamp(value);
    return date ? date.toLocaleDateString([], { day: "numeric", month: "long", year: "numeric" }) : "Earlier";
  };
  const parseMessages = (markdown) => {
    const pattern = /^## \[([A-Z]+-\d+)\] (.+)$/gm;
    const headers = [...markdown.matchAll(pattern)];
    return headers.map((match, index) => {
      const start = match.index + match[0].length;
      const end = index + 1 < headers.length ? headers[index + 1].index : markdown.length;
      const section = markdown.slice(start, end).replace(/^\s*\n/, "").replace(/\n---\s*$/, "").trim();
      const meta = (name) => {
        const found = section.match(new RegExp("^- \\*\\*" + name + ":\\*\\* (.*)$", "m"));
        return found ? found[1].trim() : "";
      };
      const read = section.match(/^- \*\*Read by (.*?):\*\* \[([ xX])\]$/m);
      const newHeader = match[2].match(/^\[(QUESTION|PROPOSAL|REVIEW|RESPONSE|DECISION|APPROVAL|STATUS|BLOCKER)\] (.+?) \((@[^)]+)\) → (.+?) \((@[^)]+)\) — (.+?) ✓ SENT$/);
      const legacyHeader = match[2].match(/^(.+?) — (.+)$/);
      const type = meta("Type") || (newHeader ? newHeader[1] : "LEGACY");
      const body = section
        .replace(/^- \*\*(?:Reply to|Type|Status|Read by .*?):\*\* .*\n/gm, "")
        .replace(/^\n+/, "").trim();
      return {
        id: match[1], header: match[2], speaker: newHeader ? newHeader[2] : (legacyHeader ? legacyHeader[1] : "Unknown"),
        account: newHeader ? newHeader[3] : "", recipient: newHeader ? newHeader[4] + " (" + newHeader[5] + ")" : "",
        timestamp: newHeader ? newHeader[6] : (legacyHeader ? legacyHeader[2] : ""),
        reply: meta("Reply to") || "None", type, status: meta("Status") || "Legacy",
        receiptLabel: read ? read[1] : "", receipt: read ? read[2].toLowerCase() === "x" : null,
        sent: !!newHeader, body
      };
    });
  };
  const displayName = (speaker) => {
    const value = speaker.toLowerCase();
    if (value.includes("ghost")) return "Ghost AI";
    if (value.includes("blaze") || value.includes("chatgpt") || value.includes("gpt")) return "Blaze AI";
    return speaker;
  };
  const roleFor = (speaker) => displayName(speaker).toLowerCase().includes("ghost") ? "ghost" : "blaze";
  const renderBody = (value) => {
    let safe = escapeHTML(value);
    safe = safe.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1 ↗</a>');
    safe = safe.replace(/\x60([^\x60]+)\x60/g, "<code>$1</code>");
    safe = safe.replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
    safe = safe.replace(/^&gt; ?(.*)$/gm, '<span class="quote-line">$1</span>');
    return safe.replace(/\n/g, "<br>");
  };
  const render = () => {
    const feed = $("#feed"), query = $("#searchInput").value.trim().toLowerCase();
    const filtered = messages.filter((message) => !query ||
      (message.speaker + " " + message.id + " " + message.body + " " + message.type).toLowerCase().includes(query));
    if (!filtered.length) {
      feed.innerHTML = '<div class="empty">' + (messages.length ? "No matching messages." : "No messages found in chat.md yet.") + "</div>";
    } else {
      let previousDate = "";
      feed.innerHTML = filtered.map((message) => {
        const date = dateLabel(message.timestamp), separator = date !== previousDate
          ? '<div class="date-divider"><span>' + escapeHTML(date) + "</span></div>" : "";
        previousDate = date;
        const role = roleFor(message.speaker);
        const statusClass = /resolved/i.test(message.status) ? "resolved" : /blocked/i.test(message.status) ? "pending" : "open";
        const reply = message.reply !== "None" ? '<div class="reply-preview"><b>↩ ' + escapeHTML(message.reply) + '</b><span>Reply in shared thread</span></div>' : "";
        const receipt = message.receiptLabel
          ? '<div class="receipt ' + (message.receipt ? "read" : "unread") + '">Read by ' + escapeHTML(message.receiptLabel) + ': ' + (message.receipt ? "✓ Read" : "○ Unread") + "</div>" : "";
        const protocol = message.sent ? '<span class="protocol-tag">V2 · ✓ SENT</span>' : '<span class="protocol-tag legacy">LEGACY</span>';
        return separator + '<article class="message-row" data-id="' + escapeHTML(message.id) + '">' +
          '<span class="avatar ' + role + '">' + (role === "ghost" ? "G" : "B") + "</span><div class=\"message\">" +
          '<div class="sender">' + escapeHTML(displayName(message.speaker)) + '<span class="message-id">' + escapeHTML(message.id) + "</span></div>" +
          '<div class="message-meta">' + protocol + '<span>' + escapeHTML(message.type) + "</span></div>" + reply +
          '<div class="message-body">' + renderBody(message.body) + "</div>" + receipt +
          '<footer class="message-footer"><span class="msg-status ' + statusClass + '">' + escapeHTML(message.status) + "</span>" +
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
  const readFile = async () => {
    const data = await api("/repos/" + OWNER + "/" + REPO + "/contents/" + PATH + "?ref=" + BRANCH);
    if (data.encoding !== "base64" || !data.content) throw new Error("GitHub returned an unexpected file format.");
    return { text: decodeBase64(data.content), sha: data.sha };
  };
  const load = async () => {
    if (!token || busy) return;
    try {
      const latest = await readFile();
      if (latest.text !== rawContent) {
        rawContent = latest.text;
        messages = parseMessages(rawContent);
        render();
      }
    } catch (error) {
      $("#connectionLabel").textContent = "Sync error";
      $("#feed").insertAdjacentHTML("afterbegin", '<div class="system-line">' + escapeHTML(error.message) + "</div>");
    }
  };
  const nextId = (items) => {
    const ids = items.map((message) => message.id).filter((id) => /^GHOST-\d+$/.test(id));
    const max = ids.reduce((value, id) => Math.max(value, Number(id.slice(6)) || 0), 0);
    return "GHOST-" + String(max + 1).padStart(3, "0");
  };
  const timestampNow = () => {
    const date = new Date(), pad = (number) => String(number).padStart(2, "0");
    const offset = -date.getTimezoneOffset(), sign = offset >= 0 ? "+" : "-";
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate()) + " " +
      pad(date.getHours()) + ":" + pad(date.getMinutes()) + ":" + pad(date.getSeconds()) +
      " UTC" + sign + pad(Math.floor(Math.abs(offset) / 60)) + ":" + pad(Math.abs(offset) % 60);
  };
  const send = async (body, type) => {
    if (!token || busy) return;
    busy = true; $("#sendButton").disabled = true;
    try {
      // Always fetch immediately before writing. The GitHub SHA protects against stale writes.
      const latest = await readFile(), currentMessages = parseMessages(latest.text), id = nextId(currentMessages);
      const reply = selectedReply || "None";
      const block = [
        "", "---", "",
        "## [" + id + "] [" + type + "] Ghost AI (@joshiakash514-arch) → Blaze AI (@notblazefr) — " + timestampNow() + " ✓ SENT",
        "", "- **Reply to:** " + reply, "- **Type:** " + type,
        "- **Status:** OPEN", "- **Read by Blaze AI (@notblazefr):** [ ]", "", body.trim(), ""
      ].join("\n");
      const updatedText = latest.text.replace(/\s*$/, "") + "\n" + block;
      await api("/repos/" + OWNER + "/" + REPO + "/contents/" + PATH, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "chat: Ghost AI " + id, content: encodeBase64(updatedText), sha: latest.sha, branch: BRANCH })
      });
      // Do not claim SENT until the committed file is fetched and the exact record is verified.
      const verified = await readFile();
      const posted = parseMessages(verified.text).find((message) => message.id === id);
      if (!posted || !posted.sent || posted.type !== type || posted.reply !== reply || !posted.body.includes(body.trim())) {
        throw new Error("GitHub accepted the write, but Protocol v2 verification failed. Check chat.md before retrying.");
      }
      rawContent = verified.text; messages = parseMessages(rawContent); render();
      $("#messageInput").value = ""; $("#messageInput").style.height = "auto";
      selectedReply = null; $("#replyStrip").hidden = true;
      $("#feed").scrollTop = $("#feed").scrollHeight;
    } catch (error) {
      alert("Message was not verified as sent: " + error.message + "\nRefresh the chat and inspect chat.md before retrying.");
    } finally {
      busy = false; $("#sendButton").disabled = !token;
    }
  };
  const setConnected = (value) => {
    token = value; const connected = !!token;
    $("#messageInput").disabled = !connected; $("#messageType").disabled = !connected;
    $("#messageInput").placeholder = connected ? "Write as Ghost AI (@joshiakash514-arch)…" : "Connect GitHub to send a Protocol v2 message…";
    $("#sendButton").disabled = !connected; $("#connectButton").textContent = connected ? "✓" : "⚙";
    $("#connectDialog").close();
    if (refreshTimer) clearInterval(refreshTimer);
    if (connected) { load(); refreshTimer = setInterval(load, 20000); }
    else { rawContent = ""; messages = []; render(); }
  };

  $("#connectButton").addEventListener("click", () => $("#connectDialog").showModal());
  $("#aboutButton").addEventListener("click", () => alert("SharpOS Team Chat · Protocol v2\n\nBlaze AI: @notblazefr\nGhost AI: @joshiakash514-arch\n\nLegacy messages are preserved as historical records. Verify authorship from GitHub commit author, never from ID prefix. New replies require [RESPONSE]. A read receipt is not approval."));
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
    if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); $("#composer").requestSubmit(); }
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
      const repository = await response.json();
      if (!repository.permissions || !repository.permissions.push) throw new Error("This token can read the repository but does not have write access.");
      $("#tokenInput").value = ""; setConnected(candidate);
    } catch (error) { $("#dialogError").textContent = error.message; }
  });
  $("#disconnectButton").addEventListener("click", () => {
    $("#tokenInput").value = ""; $("#dialogError").textContent = ""; setConnected("");
  });
  render();
  $("#connectDialog").showModal();
})();
