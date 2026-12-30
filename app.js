const MIN_MOMENTS = 5;
const MAX_MOMENTS = 8;
const STATUS_OPTIONS = [
  { value: "worked", label: "Worked" },
  { value: "failed", label: "Failed" },
  { value: "running", label: "Still running" }
];

const form = document.querySelector("#moments-form");
const momentList = document.querySelector("#moment-list");
const momentCount = document.querySelector("#moment-count");
const formMessage = document.querySelector("#form-message");
const addMomentButton = document.querySelector("#add-moment");
const tryExampleButton = document.querySelector("#try-example");
const playScreen = document.querySelector("#play-screen");
const terminal = document.querySelector("#terminal");
const logOutput = document.querySelector("#log-output");
const welcome = document.querySelector("#welcome");
const blankBeat = document.querySelector("#blank-beat");
const replayButton = document.querySelector("#replay-button");
const editButton = document.querySelector("#edit-button");
const saveImageButton = document.querySelector("#save-image-button");
const playMessage = document.querySelector("#play-message");

const exampleMoments = [
  { text: "Made room for a slower morning", status: "worked" },
  { text: "Finally booked the trip I kept postponing", status: "worked" },
  { text: "Tried to become a person who runs before sunrise", status: "failed" },
  { text: "Learned to ask for help before the wheels came off", status: "worked" },
  { text: "The side project is still very much a side project", status: "running" },
  { text: "Let go of a plan that no longer fit", status: "worked" }
];

let activeMoments = [];
let revealTimers = [];
let playbackId = 0;

function createMomentRow(moment = { text: "", status: "worked" }) {
  const row = document.createElement("div");
  row.className = "moment-row";

  const input = document.createElement("input");
  input.className = "moment-input";
  input.type = "text";
  input.maxLength = 100;
  input.autocomplete = "off";
  input.placeholder = "A moment worth keeping…";
  input.setAttribute("aria-label", `Moment ${momentList.children.length + 1}`);
  input.value = moment.text;

  const select = document.createElement("select");
  select.className = "status-select";
  select.setAttribute("aria-label", `Status for moment ${momentList.children.length + 1}`);
  STATUS_OPTIONS.forEach((option) => {
    const optionElement = document.createElement("option");
    optionElement.value = option.value;
    optionElement.textContent = option.label;
    select.append(optionElement);
  });
  select.value = STATUS_OPTIONS.some((option) => option.value === moment.status) ? moment.status : "worked";

  const removeButton = document.createElement("button");
  removeButton.className = "remove-moment";
  removeButton.type = "button";
  removeButton.setAttribute("aria-label", "Remove this moment");
  removeButton.textContent = "×";
  removeButton.addEventListener("click", () => {
    row.remove();
    refreshFormState();
  });

  row.append(input, select, removeButton);
  momentList.append(row);
  refreshFormState();
}

function refreshFormState() {
  const count = momentList.children.length;
  momentCount.textContent = `${count} / ${MAX_MOMENTS}`;
  addMomentButton.disabled = count >= MAX_MOMENTS;
  addMomentButton.setAttribute("aria-disabled", String(count >= MAX_MOMENTS));

  Array.from(momentList.querySelectorAll(".remove-moment")).forEach((button) => {
    button.disabled = count <= MIN_MOMENTS;
  });

  Array.from(momentList.querySelectorAll(".moment-row")).forEach((row, index) => {
    row.querySelector(".moment-input").setAttribute("aria-label", `Moment ${index + 1}`);
    row.querySelector(".status-select").setAttribute("aria-label", `Status for moment ${index + 1}`);
  });
}

function collectMoments() {
  const rows = Array.from(momentList.querySelectorAll(".moment-row"));
  if (rows.length < MIN_MOMENTS || rows.length > MAX_MOMENTS) {
    return { error: `Add between ${MIN_MOMENTS} and ${MAX_MOMENTS} moments to continue.` };
  }

  const moments = rows.map((row) => ({
    text: row.querySelector(".moment-input").value.trim(),
    status: row.querySelector(".status-select").value
  }));
  const emptyIndex = moments.findIndex((moment) => !moment.text);
  if (emptyIndex !== -1) {
    return { error: `Add a short note for moment ${emptyIndex + 1}.`, focusIndex: emptyIndex };
  }

  if (moments.some((moment) => !STATUS_OPTIONS.some((option) => option.value === moment.status))) {
    return { error: "Choose a status for each moment." };
  }

  return { moments };
}

function formatTimestamp(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function createLogLines(moments) {
  const lines = [
    { kind: "banner", text: "REBOOT JOURNAL // YEAR-END CHECKPOINT" },
    { kind: "banner", text: "Loading 2026 archive… found " + moments.length + " moments." }
  ];
  const date = new Date(2026, 0, 5, 8, 14, 8);

  moments.forEach((moment, index) => {
    const status = STATUS_OPTIONS.find((option) => option.value === moment.status);
    lines.push({
      kind: "moment",
      time: formatTimestamp(date),
      status: moment.status,
      label: status.value === "worked" ? "[  OK  ]" : status.value === "failed" ? "[FAILED]" : "[ WAIT ]",
      text: moment.text
    });
    date.setDate(date.getDate() + 21 + ((index * 17 + 9) % 38));
    date.setHours(7 + ((index * 5 + 2) % 13), (index * 19 + 7) % 60, (index * 31 + 13) % 60);
  });

  const counts = moments.reduce((total, moment) => {
    total[moment.status] += 1;
    return total;
  }, { worked: 0, failed: 0, running: 0 });

  lines.push({
    kind: "summary",
    counts,
    text: [
      `Worked: ${counts.worked}`,
      `Failed: ${counts.failed}`,
      `Still running: ${counts.running}`
    ]
  });
  lines.push({ kind: "reboot", text: "Rebooting into 2027…" });
  return lines;
}

function clearPlaybackTimers() {
  revealTimers.forEach((timer) => window.clearTimeout(timer));
  revealTimers = [];
}

function createLogLineElement(line) {
  const element = document.createElement("div");
  element.className = `log-line log-line-${line.kind}`;

  if (line.kind === "banner") {
    element.textContent = line.text;
    return element;
  }

  if (line.kind === "summary") {
    line.text.forEach((text) => {
      const summary = document.createElement("div");
      summary.className = "log-summary-line";
      summary.textContent = text;
      element.append(summary);
    });
    return element;
  }

  if (line.kind === "reboot") {
    element.textContent = line.text;
    return element;
  }

  const time = document.createElement("span");
  time.className = "log-time";
  time.textContent = line.time;
  const content = document.createElement("span");
  content.className = "log-content";
  const status = document.createElement("span");
  status.className = `log-status status-${line.status}`;
  status.textContent = line.label;
  const text = document.createElement("span");
  text.textContent = line.text;
  content.append(status, text);
  element.append(time, content);
  return element;
}

function revealWelcome(runId, delay) {
  revealTimers.push(window.setTimeout(() => {
    if (runId !== playbackId) return;
    logOutput.replaceChildren();
    blankBeat.hidden = false;
    revealTimers.push(window.setTimeout(() => {
      if (runId !== playbackId) return;
      blankBeat.hidden = true;
      welcome.hidden = false;
    }, 650));
  }, delay));
}

function playSequence() {
  clearPlaybackTimers();
  playbackId += 1;
  const runId = playbackId;
  const lines = createLogLines(activeMoments);
  logOutput.replaceChildren();
  welcome.hidden = true;
  blankBeat.hidden = true;
  playMessage.textContent = "";
  playScreen.hidden = false;
  document.body.classList.add("is-playing");
  terminal.focus({ preventScroll: true });

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    logOutput.append(...lines.map(createLogLineElement));
    revealWelcome(runId, 450);
    return;
  }

  const pauses = [280, 520, 360, 760, 420, 610, 340, 880];
  let elapsed = 220;
  lines.forEach((line, index) => {
    const pause = index === 0 ? 220 : pauses[(index - 1) % pauses.length];
    elapsed += pause;
    revealTimers.push(window.setTimeout(() => {
      if (runId !== playbackId) return;
      logOutput.append(createLogLineElement(line));
    }, elapsed));
  });
  revealWelcome(runId, elapsed + 850);
}

function showEditor() {
  playbackId += 1;
  clearPlaybackTimers();
  playScreen.hidden = true;
  blankBeat.hidden = true;
  document.body.classList.remove("is-playing");
  formMessage.textContent = "";
  const firstInput = momentList.querySelector(".moment-input");
  if (firstInput) firstInput.focus();
}

function escapeCanvasText(text) {
  return text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ");
}

function wrapCanvasText(context, text, maxWidth) {
  const words = escapeCanvasText(text).split(/\s+/);
  const wrapped = [];
  let current = "";
  words.forEach((word) => {
    if (context.measureText(word).width > maxWidth) {
      if (current) {
        wrapped.push(current);
        current = "";
      }
      let fragment = "";
      Array.from(word).forEach((character) => {
        if (fragment && context.measureText(fragment + character).width > maxWidth) {
          wrapped.push(fragment);
          fragment = character;
        } else {
          fragment += character;
        }
      });
      current = fragment;
      return;
    }

    const candidate = current ? `${current} ${word}` : word;
    if (current && context.measureText(candidate).width > maxWidth) {
      wrapped.push(current);
      current = word;
    } else {
      current = candidate;
    }
  });
  if (current) wrapped.push(current);
  return wrapped.length ? wrapped : [""];
}

function drawLogImage(moments) {
  const lines = createLogLines(moments);
  const width = 1200;
  const padding = 66;
  const lineHeight = 38;
  const contentWidth = width - padding * 2;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) {
    playMessage.textContent = "This browser could not create the image canvas. Your log is still here.";
    return;
  }

  context.font = "22px 'SFMono-Regular', Consolas, 'Liberation Mono', monospace";
  const rendered = [];
  lines.forEach((line) => {
    if (line.kind === "moment") {
      const prefix = `${line.time}  ${line.label}  `;
      const prefixWidth = context.measureText(prefix).width;
      const wrapped = wrapCanvasText(context, line.text, contentWidth - prefixWidth);
      rendered.push({ line, prefix, wrapped });
    } else if (line.kind === "summary") {
      rendered.push({ line, wrapped: line.text });
    } else {
      rendered.push({ line, wrapped: wrapCanvasText(context, line.text, contentWidth) });
    }
  });

  let textLineCount = 0;
  rendered.forEach((entry) => {
    textLineCount += entry.line.kind === "summary" ? entry.wrapped.length : entry.wrapped.length;
  });
  const height = padding * 2 + 64 + textLineCount * lineHeight + 44;
  canvas.width = width;
  canvas.height = height;

  context.fillStyle = "#050707";
  context.fillRect(0, 0, width, height);
  context.fillStyle = "#75827d";
  context.font = "15px 'SFMono-Regular', Consolas, 'Liberation Mono', monospace";
  context.fillText("REBOOT JOURNAL", padding, padding);
  context.textAlign = "right";
  context.fillText("ARCHIVE / 2026", width - padding, padding);
  context.textAlign = "left";
  context.strokeStyle = "#1a2321";
  context.beginPath();
  context.moveTo(padding, padding + 17);
  context.lineTo(width - padding, padding + 17);
  context.stroke();

  let y = padding + 67;
  rendered.forEach((entry) => {
    const { line, wrapped } = entry;
    if (line.kind === "moment") {
      context.font = "20px 'SFMono-Regular', Consolas, 'Liberation Mono', monospace";
      context.fillStyle = "#67736f";
      context.fillText(entry.prefix.slice(0, 19), padding, y);
      const statusX = padding + context.measureText(entry.prefix.slice(0, 19) + "  ").width;
      context.fillStyle = line.status === "worked" ? "#aaf276" : line.status === "failed" ? "#ff7774" : "#f3c36c";
      context.font = "bold 20px 'SFMono-Regular', Consolas, 'Liberation Mono', monospace";
      context.fillText(line.label, statusX, y);
      const messageX = statusX + context.measureText(`${line.label}  `).width;
      context.fillStyle = "#e7eee8";
      context.font = "20px 'SFMono-Regular', Consolas, 'Liberation Mono', monospace";
      wrapped.forEach((text, index) => {
        context.fillText(text, index === 0 ? messageX : messageX, y);
        if (index < wrapped.length - 1) y += lineHeight;
      });
      y += lineHeight + 4;
      return;
    }

    if (line.kind === "summary") {
      y += 7;
      context.strokeStyle = "#29332f";
      context.setLineDash([5, 6]);
      context.beginPath();
      context.moveTo(padding, y - 18);
      context.lineTo(width - padding, y - 18);
      context.stroke();
      context.setLineDash([]);
      context.fillStyle = "#aaf276";
      context.font = "bold 20px 'SFMono-Regular', Consolas, 'Liberation Mono', monospace";
    } else {
      context.fillStyle = line.kind === "reboot" ? "#e5eee7" : "#bac7bf";
      context.font = line.kind === "reboot" ? "bold 22px 'SFMono-Regular', Consolas, 'Liberation Mono', monospace" : "19px 'SFMono-Regular', Consolas, 'Liberation Mono', monospace";
    }
    wrapped.forEach((text) => {
      context.fillText(text, padding, y);
      y += lineHeight;
    });
    if (line.kind === "summary") y += 4;
  });

  context.fillStyle = "#b7ff6a";
  context.font = "bold 25px 'SFMono-Regular', Consolas, 'Liberation Mono', monospace";
  context.fillText("▌", padding, y + 8);
  context.fillText("Welcome to 2027.", padding + 22, y + 8);
  return canvas;
}

function saveLogImage() {
  playMessage.textContent = "";
  const canvas = drawLogImage(activeMoments);
  if (!canvas) return;

  canvas.toBlob((blob) => {
    if (!blob) {
      playMessage.textContent = "The image could not be generated. Try again in a moment.";
      return;
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "reboot-2027.png";
    link.click();
    URL.revokeObjectURL(url);
    playMessage.textContent = "Full log saved as reboot-2027.png.";
  }, "image/png");
}

addMomentButton.addEventListener("click", () => {
  if (momentList.children.length >= MAX_MOMENTS) return;
  createMomentRow();
  momentList.lastElementChild.querySelector(".moment-input").focus();
});

tryExampleButton.addEventListener("click", () => {
  momentList.replaceChildren();
  exampleMoments.forEach((moment) => createMomentRow(moment));
  formMessage.textContent = "Example moments loaded. Edit any line before you start.";
  momentList.querySelector(".moment-input").focus();
});

momentList.addEventListener("input", () => {
  if (formMessage.textContent) formMessage.textContent = "";
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const result = collectMoments();
  if (result.error) {
    formMessage.textContent = result.error;
    if (Number.isInteger(result.focusIndex)) {
      momentList.querySelectorAll(".moment-input")[result.focusIndex].focus();
    }
    return;
  }

  activeMoments = result.moments;
  formMessage.textContent = "";
  playSequence();
});

replayButton.addEventListener("click", playSequence);
editButton.addEventListener("click", showEditor);
saveImageButton.addEventListener("click", saveLogImage);

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !playScreen.hidden) showEditor();
});

for (let index = 0; index < MIN_MOMENTS; index += 1) createMomentRow();
