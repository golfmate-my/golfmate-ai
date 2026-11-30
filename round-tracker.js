
/*
 * GolfMate AI — Round Tracker
 * KGPA setup, players, live scoring, custom pairings and round recovery.
 *
 * This file is loaded by index.html.
 * It does not modify Practice or History storage.
 */

(function () {
  "use strict";

  const STORAGE_KEY = "gm_round_tracker_sessions_v1";
  const DRAFT_KEY = "gm_round_tracker_draft_v1";

  const COURSE = {
    name: "Kelab Golf Perkhidmatan Awam (KGPA)",
    id: "kgpa",
    unit: "metres",
    nines: {
      Hills: [
        { hole: 1, par: 4, blue: 361, white: 345, red: 267 },
        { hole: 2, par: 5, blue: 464, white: 450, red: 426 },
        { hole: 3, par: 4, blue: 324, white: 303, red: 283 },
        { hole: 4, par: 3, blue: 133, white: 130, red: 115 },
        { hole: 5, par: 4, blue: 367, white: 347, red: 333 },
        { hole: 6, par: 5, blue: 536, white: 494, red: 446 },
        { hole: 7, par: 3, blue: 175, white: 155, red: 125 },
        { hole: 8, par: 3, blue: 180, white: 162, red: 151 },
        { hole: 9, par: 5, blue: 435, white: 415, red: 390 }
      ],
      Lakes: [
        { hole: 10, par: 4, blue: 355, white: 340, red: 330 },
        { hole: 11, par: 3, blue: 177, white: 164, red: 153 },
        { hole: 12, par: 5, blue: 520, white: 499, red: 406 },
        { hole: 13, par: 4, blue: 323, white: 300, red: 258 },
        { hole: 14, par: 4, blue: 404, white: 383, red: 356 },
        { hole: 15, par: 3, blue: 168, white: 143, red: 127 },
        { hole: 16, par: 4, blue: 363, white: 341, red: 321 },
        { hole: 17, par: 5, blue: 461, white: 421, red: 365 },
        { hole: 18, par: 4, blue: 363, white: 342, red: 326 }
      ],
      Forest: [
        { hole: 19, par: 4, blue: 344, white: 318, red: 297 },
        { hole: 20, par: 4, blue: 274, white: 256, red: 243 },
        { hole: 21, par: 5, blue: 497, white: 462, red: 441 },
        { hole: 22, par: 3, blue: 158, white: 132, red: 115 },
        { hole: 23, par: 4, blue: 362, white: 331, red: 278 },
        { hole: 24, par: 4, blue: 281, white: 260, red: 204 },
        { hole: 25, par: 5, blue: 448, white: 420, red: 381 },
        { hole: 26, par: 3, blue: 146, white: 135, red: 121 },
        { hole: 27, par: 4, blue: 317, white: 302, red: 278 }
      ]
    },
    tees: ["Blue", "White", "Red"]
  };

  const $ = id => document.getElementById(id);

  let rounds = [];
  let round = null;
  let currentHole = 0;
  let setupAgreements = {};

  function readStorage(key, fallback) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || "null");
      return value == null ? fallback : value;
    } catch (error) {
      console.warn("GolfMate storage could not be read:", error);
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.warn("GolfMate storage could not be written:", error);
      return false;
    }
  }

  function escapeHTML(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[char]));
  }

  function localDate() {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
      .toISOString().slice(0, 10);
  }

  function getAvailableSecondNines(firstNine) {
    if (!COURSE.nines[firstNine]) return [];
    return Object.keys(COURSE.nines).filter(nine => nine !== firstNine);
  }

  function buildScorecard(firstNine, secondNine, tee) {
    if (!COURSE.nines[firstNine]) {
      throw new Error("Invalid first nine.");
    }

    if (!COURSE.nines[secondNine]) {
      throw new Error("Invalid second nine.");
    }

    if (firstNine === secondNine) {
      throw new Error("Please select two different nines.");
    }

    if (!COURSE.tees.includes(tee)) {
      throw new Error("Invalid tee.");
    }

    return [
      ...COURSE.nines[firstNine],
      ...COURSE.nines[secondNine]
    ].map((hole, index) => ({
      roundHole: index + 1,
      courseHole: hole.hole,
      nine: index < 9 ? firstNine : secondNine,
      par: hole.par,
      distance: hole[tee.toLowerCase()]
    }));
  }

  function injectStyles() {
    if ($("gmRoundStyles")) return;

    const style = document.createElement("style");
    style.id = "gmRoundStyles";
    style.textContent = `
      #roundTracker .gm-round-card {
        background:var(--panel);
        border:1px solid var(--line);
        border-radius:16px;
        padding:15px;
        margin-bottom:13px;
      }
      #roundTracker .gm-round-muted {
        color:var(--muted);
        font-size:12px;
        line-height:1.5;
      }
      #roundTracker .gm-round-row {
        display:flex;
        align-items:center;
        justify-content:space-between;
        gap:10px;
        flex-wrap:wrap;
      }
      #roundTracker .gm-round-grid {
        display:grid;
        grid-template-columns:1fr 1fr;
        gap:10px;
      }
      #roundTracker .gm-round-grid > div {min-width:0}
      #roundTracker .gm-round-player {
        background:var(--panel2);
        border:1px solid var(--line);
        border-radius:13px;
        padding:13px;
        margin:11px 0;
      }
      #roundTracker .gm-round-player h3 {
        font-size:15px;
        margin:0 0 10px;
      }
      #roundTracker .gm-round-scores {
        display:grid;
        grid-template-columns:repeat(7,minmax(0,1fr));
        gap:5px;
        margin:10px 0;
      }
      #roundTracker .gm-round-scores button {
        padding:10px 2px;
        min-width:0;
        background:#0d1b14;
        color:var(--white);
        border:1px solid var(--line);
      }
      #roundTracker .gm-round-scores button.selected {
        background:var(--gold);
        color:#182017;
        border-color:var(--gold);
      }
      #roundTracker .gm-round-small {
        font-size:11px;
        color:var(--muted);
      }
      #roundTracker .gm-round-pair {
        background:var(--panel2);
        border:1px solid var(--line);
        border-radius:11px;
        padding:12px;
        margin:9px 0;
      }
      #roundTracker .gm-round-total {
        font-size:22px;
        font-weight:800;
        color:var(--gold);
      }
      #roundTracker .gm-round-hole-nav {
        display:grid;
        grid-template-columns:1fr auto 1fr;
        gap:8px;
        align-items:center;
      }
      #roundTracker .gm-round-hole-nav button {
        padding:11px 8px;
      }
      #roundTracker .gm-round-table {
        width:100%;
        border-collapse:collapse;
        font-size:12px;
        text-align:center;
      }
      #roundTracker .gm-round-table th,
      #roundTracker .gm-round-table td {
        padding:9px 5px;
        border-bottom:1px solid var(--line);
      }
      #roundTracker .gm-round-table th {
        color:var(--muted);
        font-weight:600;
      }
      #roundTracker .gm-round-action {
        width:100%;
        margin-top:12px;
      }
      #roundTracker .gm-round-warning {
        color:#e5bd85;
        font-size:11px;
        line-height:1.5;
        margin-top:10px;
      }
      #roundTracker .gm-round-score-input {
        width:100%;
        padding:10px;
        font-size:14px;
      }
      #roundTracker .gm-round-player label {
        margin-top:10px;
      }
      #roundTracker .gm-round-leader {
        display:flex;
        justify-content:space-between;
        gap:12px;
        padding:11px 0;
        border-bottom:1px solid var(--line);
        font-size:13px;
      }
      #roundTracker .gm-round-leader:last-child {border:0}
      #roundTracker .gm-round-status {
        color:var(--green);
        font-size:12px;
        margin-top:9px;
      }
      #roundTracker .gm-round-hole-pills {
        display:flex;
        gap:5px;
        overflow-x:auto;
        padding:10px 0;
      }
      #roundTracker .gm-round-hole-pills button {
        flex:0 0 37px;
        padding:9px 3px;
        background:var(--panel2);
        color:var(--white);
        border:1px solid var(--line);
      }
      #roundTracker .gm-round-hole-pills button.current {
        background:var(--gold);
        color:#182017;
      }
      #roundTracker .gm-round-hole-pills button.done {
        border-color:var(--green);
      }
      #roundTracker .gm-round-check {
        display:flex;
        align-items:center;
        gap:8px;
        font-size:12px;
        color:var(--muted);
      }
      #roundTracker .gm-round-check input {
        width:auto;
      }
      @media(max-width:420px) {
        #roundTracker .gm-round-grid {grid-template-columns:1fr}
        #roundTracker .gm-round-scores {gap:4px}
        #roundTracker .gm-round-scores button {font-size:12px}
      }
    `;
    document.head.appendChild(style);
  }

  function injectScreen() {
    const main = document.querySelector("main");
    const nav = document.querySelector("nav");

    if (!main || !nav) return false;

    injectStyles();

    const section = document.createElement("section");
    section.id = "roundTracker";
    section.className = "hidden";
    main.insertBefore(section, main.firstElementChild);

    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Round";
    button.addEventListener("click", showRound);
    nav.insertBefore(button, nav.lastElementChild);

    nav.addEventListener("click", event => {
      const clicked = event.target.closest("button");
      if (clicked && clicked !== button) {
        section.classList.add("hidden");
        button.classList.remove("active");
      }
    }, true);

    return true;
  }

  function showRound() {
    const section = $("roundTracker");
    const main = document.querySelector("main");
    const nav = document.querySelector("nav");

    main.querySelectorAll(":scope > section").forEach(item => {
      item.classList.add("hidden");
    });

    nav.querySelectorAll("button").forEach(item => {
      item.classList.remove("active");
    });

    section.classList.remove("hidden");
    nav.querySelectorAll("button").forEach(item => {
      if (item.textContent.trim() === "Round") {
        item.classList.add("active");
      }
    });

    window.scrollTo(0, 0);
  }

  function renderSetup() {
    round = null;
    currentHole = 0;
    setupAgreements = {};

    const section = $("roundTracker");
    section.innerHTML = `
      <h1>Round Tracker</h1>
      <div class="sub">Set up your game, add your players and keep score.</div>

      <div id="gmResumeArea"></div>

      <div class="gm-round-card">
        <div class="section-title">1. Course Setup</div>

        <label>Golf Course</label>
        <select disabled>
          <option>Kelab Golf Perkhidmatan Awam (KGPA)</option>
        </select>
        <div class="gm-round-muted">More courses can be added in future versions.</div>

        <label for="gmRoundDate">Round Date</label>
        <input type="date" id="gmRoundDate" value="${localDate()}">

        <div class="gm-round-grid">
          <div>
            <label for="gmFirstNine">First Nine</label>
            <select id="gmFirstNine">
              <option value="">Choose first nine</option>
              <option>Hills</option>
              <option>Lakes</option>
              <option>Forest</option>
            </select>
          </div>
          <div>
            <label for="gmSecondNine">Second Nine</label>
            <select id="gmSecondNine" disabled>
              <option value="">Choose first nine first</option>
            </select>
          </div>
        </div>

        <label for="gmTee">Tee Box</label>
        <select id="gmTee" disabled>
          <option value="">Select tee</option>
          <option>Blue</option>
          <option>White</option>
          <option>Red</option>
        </select>
        <div id="gmCoursePreview" class="gm-round-muted"></div>
      </div>

      <div class="gm-round-card">
        <div class="section-title">2. Players</div>
        <div class="gm-round-muted">
          Add up to four players. Player 1 is required. Handicap is optional
          and is recorded for reference only.
        </div>
        <div id="gmPlayerInputs"></div>
      </div>

      <div class="gm-round-card">
        <div class="section-title">3. Optional Custom Stroke Agreements</div>
        <div class="gm-round-muted">
          Set an agreement for each player pairing. The receiving player
          gets the selected number of strokes on every hole of that par.
          Leave a pairing as No Agreement if you are not using it.
        </div>
        <div id="gmPairingInputs"></div>
        <div class="gm-round-warning">
          These are friendly-game agreements, not official handicap or
          stroke-index calculations.
        </div>
      </div>

      <button class="gm-round-action" id="gmStartRound">Start Round</button>
      <div id="gmSetupMessage" class="gm-round-muted"></div>

      <div class="gm-round-card" style="margin-top:18px">
        <div class="section-title">Previous Rounds</div>
        <div id="gmPreviousRounds"></div>
      </div>
    `;

    renderPlayerInputs();
    renderPairingInputs();
    renderPreviousRounds();
    renderResumeOption();

    $("gmFirstNine").addEventListener("change", updateSecondNines);
    $("gmSecondNine").addEventListener("change", updateCoursePreview);
    $("gmTee").addEventListener("change", updateCoursePreview);
    $("gmPlayerInputs").addEventListener("input", renderPairingInputs);
    $("gmPairingInputs").addEventListener("change", capturePairingInputs);
    $("gmStartRound").addEventListener("click", startRound);
  }

  function renderPlayerInputs() {
    const container = $("gmPlayerInputs");

    container.innerHTML = [0, 1, 2, 3].map(index => `
      <div class="gm-round-pair">
        <strong>Player ${index + 1}</strong>
        <label for="gmPlayerName${index}">Player Name ${index === 0 ? "(required)" : "(optional)"}</label>
        <input id="gmPlayerName${index}" maxlength="30"
          placeholder="${index === 0 ? "Your name" : "Add player"}"
          value="${index === 0 ? "Player 1" : ""}">
        <label for="gmPlayerHandicap${index}">Handicap (optional)</label>
        <input id="gmPlayerHandicap${index}" type="number"
          min="0" max="54" step="0.1" placeholder="e.g. 28">
      </div>
    `).join("");
  }

  function readPlayers() {
    const players = [];

    for (let index = 0; index < 4; index++) {
      const name = $(`gmPlayerName${index}`).value.trim();
      const handicapValue = $(`gmPlayerHandicap${index}`).value;

      if (!name) continue;

      const handicap = handicapValue === "" ? null : Number(handicapValue);

      if (handicap !== null && (!Number.isFinite(handicap) || handicap < 0 || handicap > 54)) {
        throw new Error("Please enter a valid handicap between 0 and 54.");
      }

      players.push({
        id: "player-" + (index + 1),
        name,
        handicap
      });
    }

    if (!players.length) {
      throw new Error("Please enter at least one player.");
    }

    if (new Set(players.map(player => player.name.toLowerCase())).size !== players.length) {
      throw new Error("Please use different names for each player.");
    }

    return players;
  }

  function renderPairingInputs() {
    const container = $("gmPairingInputs");
    if (!container) return;

    let players;

    try {
      players = readPlayers();
    } catch (error) {
      players = [];
      for (let index = 0; index < 4; index++) {
        const nameInput = $(`gmPlayerName${index}`);
        if (nameInput && nameInput.value.trim()) {
          players.push({
            id: "player-" + (index + 1),
            name: nameInput.value.trim()
          });
        }
      }
    }

    const oldValues = { ...setupAgreements };

    if (players.length < 2) {
      container.innerHTML = '<div class="gm-round-muted">Add at least two players to configure a pairing.</div>';
      return;
    }

    const pairs = [];

    for (let i = 0; i < players.length; i++) {
      for (let j = i + 1; j < players.length; j++) {
        const key = players[i].id + "_" + players[j].id;
        const saved = oldValues[key] || {
          direction: "none",
          par3: 0,
          par4: 0,
          par5: 0
        };

        pairs.push(`
          <div class="gm-round-pair" data-pair-key="${key}">
            <strong>${escapeHTML(players[i].name)} vs ${escapeHTML(players[j].name)}</strong>
            <label>Agreement</label>
            <select data-pair-direction="${key}">
              <option value="none" ${saved.direction === "none" ? "selected" : ""}>No Agreement</option>
              <option value="first" ${saved.direction === "first" ? "selected" : ""}>${escapeHTML(players[i].name)} gives strokes to ${escapeHTML(players[j].name)}</option>
              <option value="second" ${saved.direction === "second" ? "selected" : ""}>${escapeHTML(players[j].name)} gives strokes to ${escapeHTML(players[i].name)}</option>
            </select>
            <div class="gm-round-grid">
              <div>
                <label>Strokes per Par 3</label>
                <input type="number" min="0" max="5" step="1"
                  data-pair-par3="${key}" value="${saved.par3}">
              </div>
              <div>
                <label>Strokes per Par 4</label>
                <input type="number" min="0" max="5" step="1"
                  data-pair-par4="${key}" value="${saved.par4}">
              </div>
              <div>
                <label>Strokes per Par 5</label>
                <input type="number" min="0" max="5" step="1"
                  data-pair-par5="${key}" value="${saved.par5}">
              </div>
            </div>
          </div>
        `);
      }
    }

    container.innerHTML = pairs.join("");
  }

  function capturePairingInputs() {
    const container = $("gmPairingInputs");
    if (!container) return;

    container.querySelectorAll("[data-pair-direction]").forEach(select => {
      const key = select.dataset.pairDirection;
      const getValue = type => {
        const input = container.querySelector(`[data-pair-${type}="${key}"]`);
        const value = Number(input ? input.value : 0);
        return Number.isInteger(value) && value >= 0 && value <= 5 ? value : 0;
      };

      setupAgreements[key] = {
        direction: select.value,
        par3: getValue("par3"),
        par4: getValue("par4"),
        par5: getValue("par5")
      };
    });
  }

  function updateSecondNines() {
    const first = $("gmFirstNine").value;
    const second = $("gmSecondNine");
    const tee = $("gmTee");

    second.innerHTML = '<option value="">Select second nine</option>';

    tee.value = "";
    tee.disabled = true;
    $("gmCoursePreview").textContent = "";

    if (!first) {
      second.disabled = true;
      return;
    }

    getAvailableSecondNines(first).forEach(nine => {
      const option = document.createElement("option");
      option.value = nine;
      option.textContent = nine;
      second.appendChild(option);
    });

    second.disabled = false;
  }

  function updateCoursePreview() {
    const first = $("gmFirstNine").value;
    const second = $("gmSecondNine").value;
    const tee = $("gmTee");

    if (first && second && first !== second) {
      tee.disabled = false;
    } else {
      tee.disabled = true;
      tee.value = "";
    }

    if (!first || !second || !tee.value) {
      $("gmCoursePreview").textContent = "";
      return;
    }

    const holes = buildScorecard(first, second, tee.value);
    const par = holes.reduce((sum, hole) => sum + hole.par, 0);
    const distance = holes.reduce((sum, hole) => sum + hole.distance, 0);

    $("gmCoursePreview").textContent =
      `${first} / ${second} · ${tee.value} Tee · Par ${par} · ${distance} metres`;
  }

  function startRound() {
    try {
      capturePairingInputs();

      const date = $("gmRoundDate").value;
      const first = $("gmFirstNine").value;
      const second = $("gmSecondNine").value;
      const tee = $("gmTee").value;

      if (!date) throw new Error("Please select the round date.");
      if (!first || !second || !tee) {
        throw new Error("Please complete the course and tee selections.");
      }

      const players = readPlayers();
      const holes = buildScorecard(first, second, tee);

      const agreements = [];

      Object.keys(setupAgreements).forEach(key => {
        const setting = setupAgreements[key];
        if (!setting || setting.direction === "none") return;

        const ids = key.split("_");
        if (ids.length !== 2) return;

        agreements.push({
          playerA: ids[0],
          playerB: ids[1],
          giver: setting.direction === "first" ? ids[0] : ids[1],
          receiver: setting.direction === "first" ? ids[1] : ids[0],
          par3: Number(setting.par3) || 0,
          par4: Number(setting.par4) || 0,
          par5: Number(setting.par5) || 0
        });
      });

      round = {
        id: "round-" + Date.now(),
        date,
        course: COURSE.name,
        firstNine: first,
        secondNine: second,
        tee,
        players,
        agreements,
        holes,
        scores: {},
        completed: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      currentHole = 0;
      saveDraft();
      renderScoring();
      showRound();
    } catch (error) {
      $("gmSetupMessage").textContent = error.message;
    }
  }

  function renderResumeOption() {
    const draft = readStorage(DRAFT_KEY, null);
    const area = $("gmResumeArea");

    if (!draft || !draft.round || draft.round.completed) {
      area.innerHTML = "";
      return;
    }

    area.innerHTML = `
      <div class="gm-round-card">
        <strong>Unfinished round found</strong>
        <div class="gm-round-muted">
          ${escapeHTML(draft.round.date)} ·
          ${escapeHTML(draft.round.firstNine)} /
          ${escapeHTML(draft.round.secondNine)}
        </div>
        <button class="gm-round-action" id="gmResumeRound">Continue Saved Round</button>
        <button class="secondary gm-round-action" id="gmDiscardDraft">Discard Saved Round</button>
      </div>
    `;

    $("gmResumeRound").addEventListener("click", () => {
      round = draft.round;
      currentHole = Math.min(
        Math.max(Number(draft.currentHole) || 0, 0),
        round.holes.length - 1
      );
      renderScoring();
      showRound();
    });

    $("gmDiscardDraft").addEventListener("click", () => {
      if (!confirm("Discard this unfinished round?")) return;
      localStorage.removeItem(DRAFT_KEY);
      renderSetup();
    });
  }

  function saveDraft() {
    if (!round || round.completed) return;

    round.updatedAt = new Date().toISOString();

    const ok = writeStorage(DRAFT_KEY, {
      round,
      currentHole
    });

    const status = $("gmRoundSaveStatus");
    if (status) {
      status.textContent = ok
        ? "Automatically saved on this device"
        : "Save warning: browser storage may be full";
    }

    return ok;
  }

  function getHoleScore(holeIndex, playerId) {
    const key = String(holeIndex);
    if (!round.scores[key]) round.scores[key] = {};
    if (!round.scores[key][playerId]) {
      round.scores[key][playerId] = {
        strokes: null,
        putts: "",
        fairway: "N/A",
        gir: false,
        penalties: ""
      };
    }
    return round.scores[key][playerId];
  }

  function holeIsComplete(holeIndex) {
    return round.players.every(player => {
      const score = round.scores[String(holeIndex)] &&
        round.scores[String(holeIndex)][player.id];
      return score && Number(score.strokes) > 0;
    });
  }

  function playerTotals(playerId) {
    let strokes = 0;
    let par = 0;
    let holesPlayed = 0;
    let putts = 0;
    let puttHoles = 0;
    let penalties = 0;

    round.holes.forEach((hole, index) => {
      const score = round.scores[String(index)] &&
        round.scores[String(index)][playerId];

      if (score && Number(score.strokes) > 0) {
        strokes += Number(score.strokes);
        par += hole.par;
        holesPlayed++;
        if (score.putts !== "" && Number.isFinite(Number(score.putts))) {
          putts += Number(score.putts);
          puttHoles++;
        }
        penalties += Number(score.penalties) || 0;
      }
    });

    return {
      strokes,
      par,
      holesPlayed,
      relative: strokes - par,
      putts,
      puttHoles,
      penalties
    };
  }

  function formatRelative(value) {
    if (value === 0) return "E";
    return value > 0 ? "+" + value : String(value);
  }

  function renderScoring() {
    if (!round) return;

    const section = $("roundTracker");
    const hole = round.holes[currentHole];
    const allDone = round.holes.every((item, index) => holeIsComplete(index));

    section.innerHTML = `
      <h1>Round in Progress</h1>
      <div class="sub">
        ${escapeHTML(round.date)} ·
        ${escapeHTML(round.firstNine)} / ${escapeHTML(round.secondNine)} ·
        ${escapeHTML(round.tee)} Tee
      </div>

      <div class="gm-round-card">
        <div class="gm-round-row">
          <div>
            <div class="gm-round-muted">CURRENT HOLE</div>
            <div class="gm-round-total">${currentHole + 1} / 18</div>
          </div>
          <div style="text-align:right">
            <div class="gm-round-muted">COURSE HOLE</div>
            <strong>${hole.courseHole} · ${escapeHTML(hole.nine)}</strong>
          </div>
        </div>
        <div class="gm-round-grid" style="margin-top:12px">
          <div class="stat">
            <strong>${hole.par}</strong>
            <small>PAR</small>
          </div>
          <div class="stat">
            <strong>${hole.distance}m</strong>
            <small>TEE DISTANCE</small>
          </div>
        </div>
        <div class="gm-round-hole-nav" style="margin-top:13px">
          <button class="secondary" id="gmPreviousHole" ${currentHole === 0 ? "disabled" : ""}>← Previous</button>
          <strong>Hole ${currentHole + 1}</strong>
          <button class="secondary" id="gmNextHole" ${currentHole === 17 ? "disabled" : ""}>Next →</button>
        </div>
        <div class="gm-round-hole-pills">
          ${round.holes.map((item, index) => `
            <button class="${index === currentHole ? "current" : ""} ${holeIsComplete(index) ? "done" : ""}"
              data-hole="${index}" aria-label="Go to hole ${index + 1}">
              ${index + 1}
            </button>
          `).join("")}
        </div>
        <div class="gm-round-muted">
          Green outline = all players have entered a score for that hole.
        </div>
      </div>

      <div class="gm-round-card">
        <div class="section-title">Player Scores</div>
        <div class="gm-round-muted">
          Select a score from 1–7 or enter a higher score. Changes are saved automatically.
        </div>
        <div id="gmPlayerScoring"></div>
        <div id="gmRoundSaveStatus" class="gm-round-status">
          Automatically saved on this device
        </div>
      </div>

      <div class="gm-round-card">
        <div class="section-title">Live Leaderboard</div>
        <div id="gmLeaderboard"></div>
      </div>

      <div class="gm-round-card">
        <div class="section-title">Custom Matchups</div>
        <div id="gmMatchups"></div>
      </div>

      <div class="gm-round-card">
        <div class="section-title">Round Controls</div>
        <button class="secondary gm-round-action" id="gmBackToSetup">Round Setup</button>
        <button class="gm-round-action" id="gmFinishRound">
          ${allDone ? "Complete Round" : "Complete Round"}
        </button>
        <div class="gm-round-muted">
          You can complete a round before all 18 holes are entered.
          Unplayed holes will remain blank in the summary.
        </div>
      </div>
    `;

    renderPlayerScoring();
    renderLeaderboard();
    renderMatchups();

    $("gmPreviousHole").addEventListener("click", () => changeHole(-1));
    $("gmNextHole").addEventListener("click", () => changeHole(1));
    $("gmBackToSetup").addEventListener("click", () => {
      if (confirm("Return to setup? Your round will remain saved.")) {
        renderSetup();
      }
    });
    $("gmFinishRound").addEventListener("click", finishRound);

    section.querySelectorAll("[data-hole]").forEach(button => {
      button.addEventListener("click", () => {
        currentHole = Number(button.dataset.hole);
        renderScoring();
      });
    });
  }

  function renderPlayerScoring() {
    const container = $("gmPlayerScoring");
    const hole = round.holes[currentHole];

    container.innerHTML = round.players.map(player => {
      const score = getHoleScore(currentHole, player.id);
      const selected = Number(score.strokes);

      return `
        <div class="gm-round-player">
          <h3>${escapeHTML(player.name)}</h3>
          <div class="gm-round-muted">
            Total: ${playerTotals(player.id).strokes || "—"} strokes ·
            ${formatRelative(playerTotals(player.id).relative)}
          </div>

          <div class="gm-round-scores">
            ${[1, 2, 3, 4, 5, 6, 7].map(value => `
              <button type="button"
                class="${selected === value ? "selected" : ""}"
                data-score="${value}" data-player="${player.id}">
                ${value}
              </button>
            `).join("")}
          </div>

          <label for="gmMore${player.id}">More Scores (8 or above)</label>
          <input class="gm-round-score-input" id="gmMore${player.id}"
            type="number" min="1" max="30" step="1"
            placeholder="Enter score"
            value="${selected >= 8 ? selected : ""}"
            data-more-score="${player.id}">

          <div class="gm-round-grid">
            <div>
              <label for="gmPutts${player.id}">Putts</label>
              <input id="gmPutts${player.id}" type="number"
                min="0" max="20" step="1" placeholder="Optional"
                value="${escapeHTML(score.putts)}"
                data-metric="putts" data-player="${player.id}">
            </div>
            <div>
              <label for="gmPenalties${player.id}">Penalties</label>
              <input id="gmPenalties${player.id}" type="number"
                min="0" max="20" step="1" placeholder="0"
                value="${escapeHTML(score.penalties)}"
                data-metric="penalties" data-player="${player.id}">
            </div>
          </div>

          <label for="gmFairway${player.id}">Fairway</label>
          <select id="gmFairway${player.id}"
            data-metric="fairway" data-player="${player.id}">
            ${["N/A", "Hit", "Miss"].map(value => `
              <option ${score.fairway === value ? "selected" : ""}>${value}</option>
            `).join("")}
          </select>

          <label class="gm-round-check">
            <input type="checkbox" data-metric="gir"
              data-player="${player.id}" ${score.gir ? "checked" : ""}>
            Green in Regulation (GIR)
          </label>
        </div>
      `;
    }).join("");

    container.querySelectorAll("[data-score]").forEach(button => {
      button.addEventListener("click", () => {
        const score = getHoleScore(currentHole, button.dataset.player);
        score.strokes = Number(button.dataset.score);
        saveDraft();
        renderScoring();
      });
    });

    container.querySelectorAll("[data-more-score]").forEach(input => {
      input.addEventListener("change", () => {
        const value = input.value === "" ? null : Number(input.value);

        if (value !== null && (!Number.isInteger(value) || value < 1 || value > 30)) {
          alert("Please enter a score between 1 and 30.");
          input.value = "";
          return;
        }

        getHoleScore(currentHole, input.dataset.moreScore).strokes = value;
        saveDraft();
        renderScoring();
      });
    });

    container.querySelectorAll("[data-metric]").forEach(input => {
      const saveMetric = () => {
        const score = getHoleScore(currentHole, input.dataset.player);
        const key = input.dataset.metric;

        if (key === "gir") {
          score.gir = input.checked;
        } else if (key === "putts" || key === "penalties") {
          if (input.value !== "") {
            const value = Number(input.value);
            if (!Number.isInteger(value) || value < 0 || value > 20) {
              alert("Please enter a valid number between 0 and 20.");
              return;
            }
          }
          score[key] = input.value;
        } else {
          score[key] = input.value;
        }

        saveDraft();
        renderLeaderboard();
      };

      input.addEventListener("change", saveMetric);
    });
  }

  function changeHole(amount) {
    currentHole = Math.max(0, Math.min(17, currentHole + amount));
    saveDraft();
    renderScoring();
  }

  function renderLeaderboard() {
    const container = $("gmLeaderboard");
    if (!container) return;

    const standings = round.players.map(player => ({
      player,
      totals: playerTotals(player.id)
    })).sort((a, b) => {
      if (!a.totals.holesPlayed) return 1;
      if (!b.totals.holesPlayed) return -1;
      return a.totals.strokes - b.totals.strokes;
    });

    container.innerHTML = standings.map((item, index) => `
      <div class="gm-round-leader">
        <div>
          <strong>${index + 1}. ${escapeHTML(item.player.name)}</strong>
          <div class="gm-round-small">
            ${item.totals.holesPlayed} holes played ·
            ${item.totals.putts} putts recorded ·
            ${item.totals.penalties} penalties
          </div>
        </div>
        <div style="text-align:right">
          <strong>${item.totals.holesPlayed ? item.totals.strokes : "—"}</strong>
          <div class="gm-round-small">
            ${item.totals.holesPlayed ? formatRelative(item.totals.relative) : "Not started"}
          </div>
        </div>
      </div>
    `).join("");
  }

  function getAgreement(playerA, playerB) {
    return round.agreements.find(item =>
      (item.playerA === playerA && item.playerB === playerB) ||
      (item.playerA === playerB && item.playerB === playerA)
    );
  }

  function getStrokesForAgreement(agreement, hole) {
    if (!agreement) return 0;
    if (hole.par === 3) return agreement.par3;
    if (hole.par === 4) return agreement.par4;
    if (hole.par === 5) return agreement.par5;
    return 0;
  }

  function matchupTotals(playerA, playerB) {
    const agreement = getAgreement(playerA.id, playerB.id);
    let aTotal = 0;
    let bTotal = 0;
    let holes = 0;

    round.holes.forEach((hole, index) => {
      const scores = round.scores[String(index)] || {};
      const a = scores[playerA.id];
      const b = scores[playerB.id];

      if (!a || !b || !Number(a.strokes) || !Number(b.strokes)) return;

      let aScore = Number(a.strokes);
      let bScore = Number(b.strokes);

      if (agreement) {
        const strokes = getStrokesForAgreement(agreement, hole);
        if (agreement.receiver === playerA.id) aScore -= strokes;
        if (agreement.receiver === playerB.id) bScore -= strokes;
      }

      aTotal += aScore;
      bTotal += bScore;
      holes++;
    });

    return { aTotal, bTotal, holes, agreement };
  }

  function renderMatchups() {
    const container = $("gmMatchups");
    if (!container) return;

    if (round.players.length < 2) {
      container.innerHTML = '<div class="gm-round-muted">Add more players to see head-to-head matchups.</div>';
      return;
    }

    const rows = [];

    for (let i = 0; i < round.players.length; i++) {
      for (let j = i + 1; j < round.players.length; j++) {
        const a = round.players[i];
        const b = round.players[j];
        const result = matchupTotals(a, b);

        if (!result.agreement) continue;

        let outcome = "Level";
        if (result.aTotal < result.bTotal) outcome = a.name + " ahead";
        if (result.bTotal < result.aTotal) outcome = b.name + " ahead";

        rows.push(`
          <div class="gm-round-pair">
            <strong>${escapeHTML(a.name)} vs ${escapeHTML(b.name)}</strong>
            <div class="gm-round-muted">
              ${result.holes} holes compared · ${escapeHTML(outcome)}
            </div>
            <div style="margin-top:7px;font-weight:750">
              ${escapeHTML(a.name)}: ${result.holes ? result.aTotal : "—"}
              &nbsp; · &nbsp;
              ${escapeHTML(b.name)}: ${result.holes ? result.bTotal : "—"}
            </div>
          </div>
        `);
      }
    }

    container.innerHTML = rows.length
      ? rows.join("")
      : '<div class="gm-round-muted">No custom stroke agreements selected.</div>';
  }

  function finishRound() {
    if (!round) return;

    if (!confirm("Complete and save this round? You can still review the summary afterwards.")) {
      return;
    }

    round.completed = true;
    round.completedAt = new Date().toISOString();
    round.updatedAt = new Date().toISOString();

    rounds = readStorage(STORAGE_KEY, []);
    if (!Array.isArray(rounds)) rounds = [];

    rounds.unshift(round);

    if (!writeStorage(STORAGE_KEY, rounds)) {
      rounds.shift();
      round.completed = false;
      alert("The round could not be saved. Please check your browser storage and try again.");
      return;
    }

    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch (error) {
      console.warn("Could not clear completed round draft.", error);
    }

    renderRoundSummary();
  }

  function renderRoundSummary() {
    const section = $("roundTracker");

    const standings = round.players.map(player => ({
      player,
      totals: playerTotals(player.id)
    })).sort((a, b) => a.totals.strokes - b.totals.strokes);

    section.innerHTML = `
      <h1>Round Completed</h1>
      <div class="sub">
        ${escapeHTML(round.date)} ·
        ${escapeHTML(round.firstNine)} / ${escapeHTML(round.secondNine)}
      </div>

      <div class="gm-round-card">
        <div class="section-title">Final Gross Scores</div>
        ${standings.map((item, index) => `
          <div class="gm-round-leader">
            <div>
              <strong>${index + 1}. ${escapeHTML(item.player.name)}</strong>
              <div class="gm-round-small">
                ${item.totals.holesPlayed} holes completed
              </div>
            </div>
            <div style="text-align:right">
              <strong>${item.totals.holesPlayed ? item.totals.strokes : "—"}</strong>
              <div class="gm-round-small">
                ${item.totals.holesPlayed ? formatRelative(item.totals.relative) : "No score"}
              </div>
            </div>
          </div>
        `).join("")}
      </div>

      <div class="gm-round-card">
        <div class="section-title">Round Details</div>
        <div class="gm-round-muted">
          Course: ${escapeHTML(round.course)}<br>
          Course order: ${escapeHTML(round.firstNine)} / ${escapeHTML(round.secondNine)}<br>
          Tee: ${escapeHTML(round.tee)}<br>
          Holes completed: ${round.holes.filter((hole, index) => holeIsComplete(index)).length} / 18
        </div>
      </div>

      <div class="gm-round-card">
        <div class="section-title">Custom Matchups</div>
        <div id="gmFinalMatchups"></div>
      </div>

      <button class="gm-round-action" id="gmNewRound">Start Another Round</button>
      <button class="secondary gm-round-action" id="gmBackRoundHome">Back to Round Setup</button>
    `;

    $("gmFinalMatchups").innerHTML = renderFinalMatchups();

    $("gmNewRound").addEventListener("click", renderSetup);
    $("gmBackRoundHome").addEventListener("click", renderSetup);
    window.scrollTo(0, 0);
  }

  function renderFinalMatchups() {
    if (round.players.length < 2 || !round.agreements.length) {
      return '<div class="gm-round-muted">No custom matchups were configured.</div>';
    }

    const rows = [];

    for (let i = 0; i < round.players.length; i++) {
      for (let j = i + 1; j < round.players.length; j++) {
        const a = round.players[i];
        const b = round.players[j];
        const result = matchupTotals(a, b);

        if (!result.agreement) continue;

        rows.push(`
          <div class="gm-round-pair">
            <strong>${escapeHTML(a.name)} vs ${escapeHTML(b.name)}</strong>
            <div class="gm-round-muted">${result.holes} holes compared</div>
            <div style="margin-top:7px">
              ${escapeHTML(a.name)}: ${result.holes ? result.aTotal : "—"}
              · ${escapeHTML(b.name)}: ${result.holes ? result.bTotal : "—"}
            </div>
          </div>
        `);
      }
    }

    return rows.length ? rows.join("") :
      '<div class="gm-round-muted">No custom matchups.</div>';
  }

  function renderPreviousRounds() {
    const container = $("gmPreviousRounds");
    if (!container) return;

    rounds = readStorage(STORAGE_KEY, []);
    if (!Array.isArray(rounds)) rounds = [];

    if (!rounds.length) {
      container.innerHTML = '<div class="gm-round-muted">No completed rounds saved yet.</div>';
      return;
    }

    container.innerHTML = rounds.slice(0, 10).map((saved, index) => {
      const totals = (saved.players || []).map(player => {
        let strokes = 0;
        let holes = 0;

        (saved.holes || []).forEach((hole, holeIndex) => {
          const score = saved.scores &&
            saved.scores[String(holeIndex)] &&
            saved.scores[String(holeIndex)][player.id];

          if (score && Number(score.strokes) > 0) {
            strokes += Number(score.strokes);
            holes++;
          }
        });

        return `${escapeHTML(player.name)}: ${holes ? strokes : "—"}`;
      });

      return `
        <div class="gm-round-pair">
          <strong>${escapeHTML(saved.date)}</strong>
          <div class="gm-round-muted">
            ${escapeHTML(saved.firstNine)} / ${escapeHTML(saved.secondNine)}
            · ${escapeHTML(saved.tee)} Tee
          </div>
          <div style="font-size:12px;margin-top:7px">
            ${totals.join(" · ")}
          </div>
          <button class="secondary gm-round-action" data-view-round="${index}">
            View Summary
          </button>
        </div>
      `;
    }).join("");

    container.querySelectorAll("[data-view-round]").forEach(button => {
      button.addEventListener("click", () => {
        const saved = rounds[Number(button.dataset.viewRound)];
        if (!saved) return;
        round = saved;
        renderRoundSummary();
      });
    });
  }

  function initialize() {
    if (!injectScreen()) return;

    rounds = readStorage(STORAGE_KEY, []);
    if (!Array.isArray(rounds)) rounds = [];

    window.GolfMateRoundTracker = {
      course: COURSE,
      getAvailableSecondNines,
      buildScorecard
    };

    renderSetup();
  }

  initialize();

})();
