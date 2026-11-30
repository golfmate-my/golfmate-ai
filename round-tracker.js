
/*
 * GolfMate AI — Round Tracker
 * KGPA course data module
 *
 * Distances are stored in metres.
 * Stroke indexes are kept separate because they depend
 * on the selected nine-hole combination.
 */

(function () {
  "use strict";

  const KGPA_COURSE = {
    name: "Kuala Lumpur Golf & Country Club (KGPA)",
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

    /*
     * SI allocations will be added only after the relevant
     * combination and playing order have been verified.
     */
    strokeIndexes: {}
  };

  function getAvailableSecondNines(firstNine) {
    if (!KGPA_COURSE.nines[firstNine]) {
      return [];
    }

    return Object.keys(KGPA_COURSE.nines)
      .filter(function (nine) {
        return nine !== firstNine;
      });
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

    const selectedHoles = [
      ...KGPA_COURSE.nines[firstNine],
      ...KGPA_COURSE.nines[secondNine]
    ];

    return selectedHoles.map(function (hole, index) {
      return {
        roundHole: index + 1,
        courseHole: hole.hole,
        nine: index < 9 ? firstNine : secondNine,
        par: hole.par,
        distance: hole[tee.toLowerCase()],
        strokeIndex: null
      };
    });
  }

  window.GolfMateRoundTracker = {
    course: KGPA_COURSE,
    getAvailableSecondNines: getAvailableSecondNines,
    buildScorecard: buildScorecard
  };

})();
