
/*
 * GolfMate AI — KGPA Round Tracker
 * Course data and Round Setup screen
 */

(function () {
  "use strict";

  const KGPA_COURSE = {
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

    tees: ["Blue", "White", "Red"],
    strokeIndexes: {}
  };

  function getAvailableSecondNines(firstNine) {
    if (!KGPA_COURSE.nines[firstNine]) return [];

    return Object.keys(KGPA_COURSE.nines)
      .filter(nine => nine !== firstNine);
  }

  function buildScorecard(firstNine, secondNine, tee) {
    if (!KGPA_COURSE.nines[firstNine]) {
      throw new Error("Invalid first nine selected.");
    }

    if (!KGPA_COURSE.nines[secondNine]) {
      throw new Error("Invalid second nine selected.");
    }

    if (firstNine === secondNine) {
      throw new Error("Please select two different nines.");
    }

    if (!KGPA_COURSE.tees.includes(tee)) {
      throw new Error("Invalid tee selected.");
    }

    return [
      ...KGPA_COURSE.nines[firstNine],
      ...KGPA_COURSE.nines[secondNine]
    ].map((hole, index) => ({
      roundHole: index + 1,
      courseHole: hole.hole,
      nine: index < 9 ? firstNine : secondNine,
      par: hole.par,
      distance: hole[tee.toLowerCase()],
      strokeIndex: null
    }));
  }

  window.GolfMateRoundTracker = {
    course: KGPA_COURSE,
    getAvailableSecondNines,
    buildScorecard
  };

  // Build the Round Tracker screen inside the existing app.
  const main = document.querySelector("main");
  const nav = document.querySelector("nav");

  if (!main || !nav) return;

  const roundSection = document.createElement("section");
  roundSection.id = "roundTracker";
  roundSection.className = "hidden";

  roundSection.innerHTML = `
    <h1>Round Tracker</h1>
    <div class="sub">Set up your round before teeing off.</div>

    <div class="card">
      <div class="section-title">Course Selection</div>
      <label>Golf Course</label>
      <select disabled>
        <option>Kelab Golf Perkhidmatan Awam (KGPA)</option>
      </select>
      <div class="note">More golf courses can be added in future versions.</div>
    </div>

    <div class="card">
      <div class="section-title">Choose Your First Nine</div>
      <label for="roundFirstNine">Starting Nine</label>
      <select id="roundFirstNine">
        <option value="">Select first nine</option>
        <option value="Hills">Hills</option>
        <option value="Lakes">Lakes</option>
        <option value="Forest">Forest</option>
      </select>

      <label for="roundSecondNine">Second Nine</label>
      <select id="roundSecondNine" disabled>
        <option value="">Choose first nine first</option>
      </select>
      <div class="note">Choose any two different nines in either order.</div>
    </div>

    <div class="card">
      <div class="section-title">Select Tee</div>
      <label for="roundTee">Tee Box</label>
      <select id="roundTee" disabled>
        <option value="">Select tee</option>
        <option value="Blue">Blue</option>
        <option value="White">White</option>
        <option value="Red">Red</option>
      </select>
    </div>

    <div id="roundPreview" class="hidden">
      <div class="card">
        <div class="section-title">Your 18-Hole Course</div>
        <div id="roundSummary" class="note"></div>
        <div id="roundScorecard"></div>
        <div class="note" style="margin-top:14px">
          Stroke indexes are not yet verified for every nine-hole
          combination. Handicap calculations will remain disabled
          until the correct allocations are confirmed.
        </div>
      </div>
    </div>
  `;

  main.insertBefore(roundSection, main.firstElementChild);

  const roundButton = document.createElement("button");
  roundButton.type = "button";
  roundButton.textContent = "Round";
  roundButton.onclick = showRoundTracker;
  nav.insertBefore(roundButton, nav.lastElementChild);

  function showRoundTracker() {
    main.querySelectorAll(":scope > section").forEach(section => {
      section.classList.add("hidden");
    });

    nav.querySelectorAll("button").forEach(button => {
      button.classList.remove("active");
    });

    roundSection.classList.remove("hidden");
    roundButton.classList.add("active");
    window.scrollTo(0, 0);
  }

  // Hide the Round screen when another existing tab is selected.
  nav.addEventListener("click", event => {
    if (event.target !== roundButton &&
        event.target.closest("button") &&
        !roundSection.classList.contains("hidden")) {
      roundSection.classList.add("hidden");
      roundButton.classList.remove("active");
    }
  }, true);

  const firstSelect = roundSection.querySelector("#roundFirstNine");
  const secondSelect = roundSection.querySelector("#roundSecondNine");
  const teeSelect = roundSection.querySelector("#roundTee");
  const preview = roundSection.querySelector("#roundPreview");

  firstSelect.addEventListener("change", () => {
    secondSelect.innerHTML =
      '<option value="">Select second nine</option>';

    teeSelect.value = "";
    teeSelect.disabled = true;
    preview.classList.add("hidden");

    if (!firstSelect.value) {
      secondSelect.disabled = true;
      return;
    }

    getAvailableSecondNines(firstSelect.value).forEach(nine => {
      const option = document.createElement("option");
      option.value = nine;
      option.textContent = nine;
      secondSelect.appendChild(option);
    });

    secondSelect.disabled = false;
  });

  secondSelect.addEventListener("change", () => {
    teeSelect.value = "";
    teeSelect.disabled =
      !firstSelect.value || !secondSelect.value;
    preview.classList.add("hidden");
  });

  teeSelect.addEventListener("change", () => {
    preview.classList.add("hidden");

    if (!firstSelect.value ||
        !secondSelect.value ||
        !teeSelect.value) return;

    const holes = buildScorecard(
      firstSelect.value,
      secondSelect.value,
      teeSelect.value
    );

    const totalPar = holes.reduce(
      (sum, hole) => sum + hole.par, 0
    );

    const totalDistance = holes.reduce(
      (sum, hole) => sum + hole.distance, 0
    );

    roundSection.querySelector("#roundSummary").textContent =
      firstSelect.value + " / " + secondSelect.value +
      " · " + teeSelect.value + " Tee · Par " +
      totalPar + " · " + totalDistance + " metres";

    roundSection.querySelector("#roundScorecard").innerHTML = `
      <div style="overflow-x:auto;margin-top:15px">
        <table style="width:100%;border-collapse:collapse;
          font-size:12px;text-align:center">
          <thead>
            <tr style="color:var(--muted);
              border-bottom:1px solid var(--line)">
              <th style="padding:10px 5px">Hole</th>
              <th style="padding:10px 5px">Nine</th>
              <th style="padding:10px 5px">Par</th>
              <th style="padding:10px 5px">Distance</th>
            </tr>
          </thead>
          <tbody>
            ${holes.map(hole => `
              <tr style="border-bottom:1px solid var(--line)">
                <td style="padding:10px 5px">${hole.roundHole}</td>
                <td style="padding:10px 5px">${hole.nine}</td>
                <td style="padding:10px 5px">${hole.par}</td>
                <td style="padding:10px 5px">${hole.distance}m</td>
              </tr>
            `).join("")}
            <tr style="font-weight:750;color:var(--gold)">
              <td style="padding:12px 5px">Total</td>
              <td>18 holes</td>
              <td>${totalPar}</td>
              <td>${totalDistance}m</td>
            </tr>
          </tbody>
        </table>
      </div>
    `;

    preview.classList.remove("hidden");
  });

})();
