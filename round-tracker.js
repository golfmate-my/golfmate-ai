
/*
 * GolfMate AI — Multi-Course Round Tracker
 * Development branch only.
 * Uses gm_round_tracker_* storage keys.
 * Does not modify Practice / History storage.
 */
(function () {
  "use strict";

  const STORAGE_KEY = "gm_round_tracker_sessions_v1";
  const DRAFT_KEY = "gm_round_tracker_draft_v1";
  const $ = id => document.getElementById(id);

  let round = null;
  let rounds = [];
  let currentHole = 0;
  let expandedPlayerId = null;
  let agreementDraft = [];

  const metres = "m";

  const COURSES = {
    kgpa: {
      name: "Kelab Golf Perkhidmatan Awam (KGPA)",
      layouts: ["27-hole course"],
      nines: {
        Hills: [
          [1,4,0,361,345,267],[2,5,0,464,450,426],[3,4,0,324,303,283],
          [4,3,0,133,130,115],[5,4,0,367,347,333],[6,5,0,536,494,446],
          [7,3,0,175,155,125],[8,3,0,180,162,151],[9,5,0,435,415,390]
        ],
        Lakes: [
          [10,4,0,355,340,330],[11,3,0,177,164,153],[12,5,0,520,499,406],
          [13,4,0,323,300,258],[14,4,0,404,383,356],[15,3,0,168,143,127],
          [16,4,0,363,341,321],[17,5,0,461,421,365],[18,4,0,363,342,326]
        ],
        Forest: [
          [19,4,0,344,318,297],[20,4,0,274,256,243],[21,5,0,497,462,441],
          [22,3,0,158,132,115],[23,4,0,362,331,278],[24,4,0,281,260,204],
          [25,5,0,448,420,381],[26,3,0,146,135,121],[27,4,0,317,302,278]
        ]
      },
      tees: ["Blue","White","Red"],
      teeIndex: {Blue:3,White:4,Red:5},
      verified: "Existing KGPA scorecard data in the app"
    },

    seriselangor: {
      name: "Kelab Golf Seri Selangor",
      layouts: ["18-hole course"],
      nines: {
        "Menteri Besar": [
          [1,4,1,yd(358),yd(335),yd(300)],[2,4,3,yd(439),yd(408),yd(387)],[3,3,5,yd(166),yd(145),yd(115)],
          [4,4,7,yd(357),yd(333),yd(290)],[5,5,9,yd(474),yd(427),yd(400)],[6,5,11,yd(475),yd(455),yd(371)],
          [7,4,13,yd(383),yd(348),yd(330)],[8,3,15,yd(151),yd(131),yd(120)],[9,4,17,yd(399),yd(379),yd(343)]
        ],
        "PKNS": [
          [10,4,2,yd(357),yd(343),yd(289)],[11,4,4,yd(383),yd(278),yd(246)],[12,3,6,yd(144),yd(126),yd(108)],
          [13,5,8,yd(510),yd(468),yd(393)],[14,3,10,yd(193),yd(167),yd(151)],[15,4,12,yd(390),yd(371),yd(306)],
          [16,4,14,yd(384),yd(340),yd(302)],[17,4,16,yd(401),yd(360),yd(310)],[18,5,18,yd(490),yd(460),yd(405)]
        ]
      },
      tees: ["Blue","White","Red"],
      teeIndex: {Blue:3,White:4,Red:5},
      allowedSecondNines: {"Menteri Besar":["PKNS"],"PKNS":["Menteri Besar"]},
      provisional: true,
      verified: "Published scorecard data; confirm current tee placements with the club"
    },

    kgns: {
      name: "Kelab Golf Negara Subang (KGNS)",
      layouts: ["Agong Course","Sultan Course"],
      ninesByLayout: {
        "Agong Course": {
          Agong: [
            [1,5,9,508,486,457],[2,4,3,405,386,306],[3,4,11,331,319,299],
            [4,3,13,184,171,159],[5,4,1,396,355,319],[6,5,17,445,431,418],
            [7,3,15,170,150,136],[8,4,7,363,341,317],[9,4,5,394,371,358]
          ],
          Tunku: [
            [10,4,4,384,361,336],[11,5,14,515,501,486],[12,4,12,335,321,306],
            [13,3,16,166,136,124],[14,4,2,386,357,329],[15,3,10,180,162,128],
            [16,4,8,329,310,291],[17,5,18,453,433,422],[18,4,6,387,363,344]
          ]
        },
        "Sultan Course": {
          Sultan: [
            [1,4,5,yd(394),yd(366),yd(329)],[2,4,13,yd(317),yd(296),yd(265)],[3,4,3,yd(382),yd(361),yd(324)],
            [4,3,15,yd(188),yd(176),yd(131)],[5,5,1,yd(505),yd(458),yd(415)],[6,4,11,yd(340),yd(321),yd(281)],
            [7,4,9,yd(304),yd(281),yd(247)],[8,3,17,yd(138),yd(117),yd(97)],[9,4,7,yd(364),yd(332),yd(303)]
          ],
          Tun: [
            [10,4,14,yd(318),yd(298),yd(269)],[11,3,18,yd(154),yd(129),yd(105)],[12,5,4,yd(461),yd(437),yd(387)],
            [13,3,16,yd(142),yd(124),yd(91)],[14,4,10,yd(293),yd(274),yd(239)],[15,4,2,yd(408),yd(380),yd(339)],
            [16,5,6,yd(465),yd(449),yd(441)],[17,3,12,yd(194),yd(170),yd(114)],[18,4,8,yd(365),yd(341),yd(300)]
          ]
        }
      },
      allowedSecondNinesByLayout: {
        "Agong Course": {"Agong":["Tunku"],"Tunku":["Agong"]},
        "Sultan Course": {"Sultan":["Tun"],"Tun":["Sultan"]}
      },
      tees: ["Blue","White","Red"],
      teeIndex: {Blue:3,White:4,Red:5},
      provisional: true,
      verified: "Published scorecard data; confirm current tee placements with the club"
    }
  };

  function yd(value) {
    return Math.round(value * 0.9144);
  }

  COURSES.templer = {
    name: "Templer Park Country Club",
    layouts: ["18-hole course"],
    tees: ["Black","Blue","White","Red"],
    teeIndex: {Black:3,Blue:4,White:5,Red:6},
    fullCourse: [
      [5,11,544,535,505,440],[3,15,190,160,145,120],
      [4,1,430,400,370,350],[4,7,395,365,340,315],
      [4,5,430,410,385,335],[4,17,396,382,363,290],
      [5,13,567,554,542,440],[3,9,196,169,143,125],
      [4,3,420,395,370,320],[4,16,405,370,355,290],
      [3,12,200,180,155,120],[5,6,560,530,520,445],
      [4,10,420,385,360,340],[4,14,400,385,370,315],
      [5,2,575,540,535,445],[3,18,160,145,125,100],
      [4,4,440,425,380,340],[4,8,415,395,380,350]
    ].map((h,i)=>[i+1,h[0],h[1],...h.slice(2).map(yd)]),
    verified: "Official scorecard yardages converted to metres"
  };

  const bungaYards = [
    [5,15,523],[4,7,398],[4,3,447],[4,1,417],[4,9,423],[3,17,172],
    [5,11,557],[4,13,383],[4,5,430],[5,6,606],[4,18,363],[3,16,190],
    [4,2,387],[5,14,553],[3,8,227],[4,10,323],[3,12,180],[4,4,455]
  ];

  COURSES.saujana = {
    name: "Saujana Golf and Country Club",
    layouts: ["Palm Course","Bunga Raya Course"],
    tees: ["Club tee"],
    teeIndex: {"Club tee":3},
    fullLayouts: {
      "Bunga Raya Course": bungaYards.map((h,i)=>[i+1,h[0],h[1],yd(h[2])]),
      "Palm Course": [
        [1,4,null,360],[2,4,null,370],[3,5,null,490],
        [4,3,null,160],[5,4,null,375],[6,4,null,350],
        [7,5,null,500],[8,3,null,155],[9,4,null,365],
        [10,4,null,370],[11,5,null,490],[12,3,null,160],
        [13,4,null,380],[14,4,null,360],[15,5,null,500],
        [16,3,null,165],[17,4,null,370],[18,4,null,380]
      ]
    },
    provisionalLayouts: ["Palm"],
    verified: "Bunga Raya published yardages converted to metres; Palm provisional"
  };

  const tropNines = {
    "East 1": [
      [1,4,null,360],[2,4,null,350],[3,5,null,480],
      [4,3,null,155],[5,4,null,370],[6,4,null,340],
      [7,5,null,490],[8,3,null,160],[9,4,null,365]
    ],
    "East 2": [
      [10,4,null,360],[11,5,null,480],[12,4,null,350],
      [13,3,null,155],[14,4,null,370],[15,4,null,345],
      [16,5,null,490],[17,3,null,160],[18,4,null,365]
    ],
    "West 3": [
      [19,4,null,355],[20,4,null,360],[21,5,null,485],
      [22,3,null,155],[23,4,null,370],[24,4,null,350],
      [25,5,null,495],[26,3,null,160],[27,4,null,365]
    ]
  };

  COURSES.tropicana = {
    name: "Tropicana Golf & Country Resort",
    layouts: ["27-hole course"],
    tees: ["Club tee"],
    teeIndex: {"Club tee":3},
    allowedSecondNines: {
      "East 1":["East 2"],
      "East 2":["West 3"],
      "West 3":["East 1"]
    },
    nines: tropNines,
    provisional: true
  };

  const bukitBeruntungLayouts = {
    "East Course": [
      [5,5,525,466],[3,11,204,172],[4,15,352,283],[3,17,176,147],[4,13,355,311],
      [5,9,555,465],[4,3,409,343],[4,7,380,328],[4,1,448,386],[4,8,410,357],
      [4,2,420,371],[5,10,485,427],[5,6,550,462],[3,18,186,165],[4,16,345,302],
      [3,12,213,190],[4,4,426,370],[4,14,388,329]
    ],
    "West Course": [
      [4,5,383,350],[3,15,153,140],[4,7,373,341],[4,13,377,345],[3,17,139,127],
      [4,3,351,321],[5,11,523,478],[4,9,395,361],[5,1,499,456],[4,10,401,367],
      [4,4,351,321],[4,12,372,340],[3,18,172,157],[5,6,547,500],[4,14,328,300],
      [4,2,410,375],[3,16,170,155],[5,8,543,496]
    ]
  };

  COURSES.bukitberuntung = {
    name: "Bukit Beruntung Golf & Country Club",
    layouts: ["East Course","West Course"],
    tees: ["Black","Blue"],
    teeIndex: {Black:3,Blue:4},
    fullLayouts: Object.fromEntries(
      Object.entries(bukitBeruntungLayouts).map(([layout,holes])=>[
        layout,
        holes.map((h,i)=>[i+1,h[0],h[1],yd(h[2]),yd(h[3])])
      ])
    ),
    provisional: true,
    verified: "Published East and West scorecard data; Black and Blue tee distances converted from yards to metres. Confirm current club scorecards before relying on yardages."
  };

  function readStorage(key, fallback) {
    try {
      const v = JSON.parse(localStorage.getItem(key) || "null");
      return v == null ? fallback : v;
    } catch (e) { return fallback; }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.warn("GolfMate storage error",e);
      return false;
    }
  }

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g,c=>({
      "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
    }[c]));
  }

  function today() {
    const d=new Date();
    return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
  }

  function injectStyles() {
    if ($("gmRoundStyles")) return;
    const s=document.createElement("style");
    s.id="gmRoundStyles";
    s.textContent=`

      /* App-wide Round Tracker type, spacing and shape standards */
      #roundTracker .gm-card,#roundTracker .gm-player,#roundTracker .gm-agreement,
      #roundTracker .gm-hole-hero{
        border-radius:12px!important;
      }
      #roundTracker .gm-player h3,
      #roundTracker .gm-card>.section-title,
      #roundTracker .section-title{
        font-size:15px!important;line-height:1.3!important;font-weight:800!important;
      }
      #roundTracker button{
        border-radius:12px!important;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif!important;
        font-size:13px!important;line-height:1.25!important;min-height:40px;
      }
      #roundTracker input,#roundTracker select,#roundTracker textarea{
        border-radius:12px!important;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif!important;
        font-size:14px!important;min-height:44px;line-height:1.3!important;
      }
      #roundTracker label{font-size:12px!important;line-height:1.3!important;font-weight:650}
      /* Match the selected Round tab to the Home AI Coach green-and-gold theme */
      #roundTracker.gm-active-view .gm-card,
      #roundTracker.gm-active-view .gm-player,
      #roundTracker.gm-active-view .gm-agreement,
      #roundTracker.gm-active-view .gm-hole-hero{
        border-color:#8d8655!important;
        background:radial-gradient(ellipse at 100% 0%,rgba(93,151,79,.24),transparent 55%),linear-gradient(120deg,#173a36,#09251f 78%)!important;
        box-shadow:0 8px 20px rgba(0,0,0,.1);
      }
      #roundTracker.gm-active-view .section-title,
      #roundTracker.gm-active-view h1,
      #roundTracker.gm-active-view h2,
      #roundTracker.gm-active-view h3{color:#f1ca76}
      #roundTracker.gm-active-view .gm-muted,
      #roundTracker.gm-active-view label{color:#d6e4dc}
      #roundTracker.gm-active-view .gm-player-total{color:#f1ca76}

      /* Primary Round Setup actions use the same fairway green */
      #roundTracker.gm-active-view #gmAddPlayer,
      #roundTracker.gm-active-view #gmAddAgreement{
        background:var(--good)!important;
        border:1px solid var(--good)!important;
        color:#071A12!important;
        font-weight:850;
      }

      #roundTracker .gm-card{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:15px;margin:0 0 13px}
      #roundTracker .gm-muted{color:var(--muted);font-size:12px;line-height:1.5}
      #roundTracker .gm-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
      #roundTracker .gm-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
      #roundTracker .gm-player{background:var(--panel2);border:1px solid var(--line);border-radius:14px;padding:13px;margin:10px 0}
      #roundTracker .gm-player.open{border-color:var(--gold);background:var(--panel)}
      #roundTracker .gm-player-head{display:flex;align-items:center;justify-content:space-between;gap:10px;cursor:pointer}
      #roundTracker .gm-player-head h3{margin:0;font-size:16px}
      #roundTracker .gm-player-total{text-align:right;font-weight:800;font-size:19px;color:var(--gold)}
      #roundTracker .gm-score-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px;margin:12px 0}
      #roundTracker .gm-score-grid button{padding:11px 2px;min-width:0;background:var(--input);color:var(--text);border:1px solid var(--line)}
      #roundTracker .gm-score-grid button.selected{background:var(--gold);color:#17243a;border-color:var(--gold)}
      #roundTracker .gm-hole-hero{border:1px solid var(--gold);background:linear-gradient(145deg,var(--panel),var(--panel2));border-radius:18px;padding:17px;margin:12px 0}
      #roundTracker .gm-hole-title{font-size:27px;font-weight:850;line-height:1.15}
      #roundTracker .gm-now{display:inline-block;border-radius:20px;padding:4px 9px;background:var(--gold);color:#17243a;font-size:10px;font-weight:850;letter-spacing:.08em}
      #roundTracker .gm-hole-stats{display:flex;gap:22px;margin:13px 0}
      #roundTracker .gm-hole-stats strong{display:block;font-size:23px}
      #roundTracker .gm-hole-nav{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:14px}
      #roundTracker .gm-hole-nav button{padding:12px 8px}
      #roundTracker .gm-action{width:100%;margin-top:10px}
      #roundTracker .gm-small{font-size:11px;color:var(--muted)}
      #roundTracker .gm-leader{display:flex;justify-content:space-between;gap:12px;padding:11px 0;border-bottom:1px solid var(--line);font-size:13px}
      #roundTracker .gm-agreement{border:1px solid var(--line);border-radius:12px;padding:12px;margin:10px 0;background:var(--panel2)}

      /* Player and written-agreement sub-boxes use the same green treatment */
      #roundTracker.gm-active-view .gm-agreement{
        border:1px solid #8d8655!important;
        border-radius:14px;
        background:radial-gradient(ellipse at 100% 0%,rgba(93,151,79,.24),transparent 58%),linear-gradient(120deg,#173a36,#09251f 78%)!important;
        color:#edf3f0!important;
      }
      #roundTracker.gm-active-view .gm-agreement strong{color:#f1ca76}
      #roundTracker.gm-active-view .gm-agreement label{color:#d6e4dc}
      #roundTracker.gm-active-view .gm-agreement input,
      #roundTracker.gm-active-view .gm-agreement textarea{
        background:#0b211b!important;
        color:#edf3f0!important;
        border:1px solid #557b68!important;
      }
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-agreement{
        background:linear-gradient(125deg,#e2ede5,#d6e5da 85%)!important;
        border-color:#a5bdaa!important;
        color:#20382c!important;
      }
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-agreement strong,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-agreement label{
        color:#365b43!important;
      }
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-agreement input,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-agreement textarea{
        background:#f0f4f1!important;
        color:#20352b!important;
        border-color:#a5bdaa!important;
      }
      @media(prefers-color-scheme:light){
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-agreement{
          background:linear-gradient(125deg,#e2ede5,#d6e5da 85%)!important;
          border-color:#a5bdaa!important;
          color:#20382c!important;
        }
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-agreement strong,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-agreement label{color:#365b43!important}
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-agreement input,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-agreement textarea{
          background:#f0f4f1!important;color:#20352b!important;border-color:#a5bdaa!important;
        }
      }
      /* Light appearance keeps Round cards rich green with ivory text */
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-card,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-player,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-agreement,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-hole-hero{
        background:radial-gradient(ellipse at 100% 0%,rgba(93,151,79,.22),transparent 58%),linear-gradient(120deg,#173a36,#09251f 82%)!important;
        border-color:#8d8655!important;
        color:#edf3f0!important;
      }
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-card *,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-player *,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-agreement *,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-hole-hero *{color:#edf3f0}
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-card h1,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-card h2,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-card h3,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-player h3,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-agreement strong,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-player-total{color:#f1ca76!important}
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-muted,
      :root[data-theme="light"] #roundTracker.gm-active-view label,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-small{color:#c7d8ce!important}
      :root[data-theme="light"] #roundTracker.gm-active-view input,
      :root[data-theme="light"] #roundTracker.gm-active-view select,
      :root[data-theme="light"] #roundTracker.gm-active-view textarea{
        background:#f1f4f0!important;color:#263b30!important;border-color:#9db9a5!important;
      }
      :root[data-theme="light"] #roundTracker.gm-active-view input::placeholder,
      :root[data-theme="light"] #roundTracker.gm-active-view textarea::placeholder{color:#66796d!important;opacity:1}
      @media(prefers-color-scheme:light){
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-card,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-player,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-agreement,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-hole-hero{
          background:radial-gradient(ellipse at 100% 0%,rgba(93,151,79,.22),transparent 58%),linear-gradient(120deg,#173a36,#09251f 82%)!important;
          border-color:#8d8655!important;color:#edf3f0!important;
        }
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-card *,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-player *,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-agreement *,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-hole-hero *{color:#edf3f0}
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-card h1,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-card h2,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-card h3,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-player h3,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-agreement strong,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-player-total{color:#f1ca76!important}
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-muted,
        :root[data-theme="system"] #roundTracker.gm-active-view label,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-small{color:#c7d8ce!important}
        :root[data-theme="system"] #roundTracker.gm-active-view input,
        :root[data-theme="system"] #roundTracker.gm-active-view select,
        :root[data-theme="system"] #roundTracker.gm-active-view textarea{background:#f1f4f0!important;color:#263b30!important;border-color:#9db9a5!important}
      }
      /* FINAL contrast override — ivory text on every green Round card in Light mode */
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-card *,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-player *,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-agreement *,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-hole-hero *{
        color:#f1f5f2!important;
      }
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-card h1,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-card h2,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-card h3,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-player h3,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-player-total,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-agreement strong{color:#f1ca76!important}
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-muted,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-small,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-agreement label{color:#d4e3da!important}
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-card input,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-card select,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-card textarea,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-player input,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-player select,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-agreement input,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-agreement select,
      :root[data-theme="light"] #roundTracker.gm-active-view .gm-agreement textarea{
        background:#f1f4f0!important;color:#263b30!important;border-color:#9db9a5!important;
      }
      :root[data-theme="light"] #roundTracker.gm-active-view input::placeholder,
      :root[data-theme="light"] #roundTracker.gm-active-view textarea::placeholder{color:#66796d!important;opacity:1}
      @media(prefers-color-scheme:light){
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-card *,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-player *,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-agreement *,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-hole-hero *{color:#f1f5f2!important}
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-card h1,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-card h2,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-card h3,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-player h3,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-player-total,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-agreement strong{color:#f1ca76!important}
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-muted,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-small,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-agreement label{color:#d4e3da!important}
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-card input,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-card select,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-card textarea,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-player input,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-player select,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-agreement input,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-agreement select,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-agreement textarea{background:#f1f4f0!important;color:#263b30!important;border-color:#9db9a5!important}
      }
      /* Unified Dark appearance for every Round Tracker surface */
      :root[data-theme="dark"] #roundTracker.gm-active-view .gm-card,
      :root[data-theme="dark"] #roundTracker.gm-active-view .gm-player,
      :root[data-theme="dark"] #roundTracker.gm-active-view .gm-agreement,
      :root[data-theme="dark"] #roundTracker.gm-active-view .gm-hole-hero{
        background:radial-gradient(ellipse at 100% 0%,rgba(93,151,79,.22),transparent 58%),linear-gradient(120deg,#173a36,#09251f 82%)!important;
        border:1px solid #8d8655!important;color:#edf3f0!important;
      }
      :root[data-theme="dark"] #roundTracker.gm-active-view .gm-card *,
      :root[data-theme="dark"] #roundTracker.gm-active-view .gm-player *,
      :root[data-theme="dark"] #roundTracker.gm-active-view .gm-agreement *,
      :root[data-theme="dark"] #roundTracker.gm-active-view .gm-hole-hero *{color:#edf3f0}
      :root[data-theme="dark"] #roundTracker.gm-active-view h1,
      :root[data-theme="dark"] #roundTracker.gm-active-view h2,
      :root[data-theme="dark"] #roundTracker.gm-active-view h3,
      :root[data-theme="dark"] #roundTracker.gm-active-view .gm-player-total,
      :root[data-theme="dark"] #roundTracker.gm-active-view .gm-agreement strong{color:#f1ca76!important}
      :root[data-theme="dark"] #roundTracker.gm-active-view .gm-muted,
      :root[data-theme="dark"] #roundTracker.gm-active-view .gm-small,
      :root[data-theme="dark"] #roundTracker.gm-active-view label{color:#c7d8ce!important}
      :root[data-theme="dark"] #roundTracker.gm-active-view input,
      :root[data-theme="dark"] #roundTracker.gm-active-view select,
      :root[data-theme="dark"] #roundTracker.gm-active-view textarea{
        background:#0b211b!important;color:#edf3f0!important;border:1px solid #557b68!important;
      }
      :root[data-theme="dark"] #roundTracker.gm-active-view input::placeholder,
      :root[data-theme="dark"] #roundTracker.gm-active-view textarea::placeholder{color:#a9c0b2!important;opacity:1}
      :root[data-theme="dark"] #roundTracker.gm-active-view button.secondary{
        background:#17283a!important;border-color:#496176!important;color:#edf2f6!important;
      }
      @media(prefers-color-scheme:dark){
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-card,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-player,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-agreement,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-hole-hero{
          background:radial-gradient(ellipse at 100% 0%,rgba(93,151,79,.22),transparent 58%),linear-gradient(120deg,#173a36,#09251f 82%)!important;
          border:1px solid #8d8655!important;color:#edf3f0!important;
        }
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-card *,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-player *,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-agreement *,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-hole-hero *{color:#edf3f0}
        :root[data-theme="system"] #roundTracker.gm-active-view h1,
        :root[data-theme="system"] #roundTracker.gm-active-view h2,
        :root[data-theme="system"] #roundTracker.gm-active-view h3,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-player-total,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-agreement strong{color:#f1ca76!important}
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-muted,
        :root[data-theme="system"] #roundTracker.gm-active-view .gm-small,
        :root[data-theme="system"] #roundTracker.gm-active-view label{color:#c7d8ce!important}
        :root[data-theme="system"] #roundTracker.gm-active-view input,
        :root[data-theme="system"] #roundTracker.gm-active-view select,
        :root[data-theme="system"] #roundTracker.gm-active-view textarea{background:#0b211b!important;color:#edf3f0!important;border:1px solid #557b68!important}
        :root[data-theme="system"] #roundTracker.gm-active-view input::placeholder,
        :root[data-theme="system"] #roundTracker.gm-active-view textarea::placeholder{color:#a9c0b2!important;opacity:1}
        :root[data-theme="system"] #roundTracker.gm-active-view button.secondary{background:#17283a!important;border-color:#496176!important;color:#edf2f6!important}
      }
      #roundTracker .gm-stats{border-top:1px solid var(--line);margin-top:12px;padding-top:8px}
      #roundTracker .gm-card label{display:block;margin:14px 0 6px;font-size:13px;font-weight:650;line-height:1.3}
      #roundTracker input,#roundTracker select,#roundTracker textarea{display:block;max-width:100%;min-width:0;width:100%;box-sizing:border-box;margin:0;border-radius:11px;font:inherit;font-size:16px;line-height:normal}
      #roundTracker input:not([type="checkbox"]),#roundTracker select{min-height:48px;height:48px;padding:11px 12px}
      #roundTracker input[type="date"]{display:block;-webkit-appearance:none;appearance:none;width:100%;min-width:0;max-width:100%;height:48px;min-height:48px;padding:10px 12px;text-align:left;font-size:16px;line-height:normal}
      #roundTracker textarea{min-height:84px;padding:11px 12px}
      #roundTracker .gm-grid{align-items:start;row-gap:12px}
      #roundTracker .gm-grid>div{min-width:0}
      #roundTracker .gm-grid[hidden],#roundTracker [hidden]{display:none!important}
      #roundTracker .gm-stats summary{cursor:pointer;font-weight:700;padding:5px 0}
      #roundTracker .gm-provisional{border-left:3px solid var(--gold);padding:7px 10px;margin-top:10px}
      @media(max-width:420px){#roundTracker .gm-grid{grid-template-columns:1fr}#roundTracker .gm-hole-stats{gap:16px}#roundTracker .gm-card{padding:13px;border-radius:14px}}
      /* Global shape standard: rounded rectangles across Round Tracker too */
      #roundTracker .gm-card,
      #roundTracker .gm-player,
      #roundTracker .gm-agreement,
      #roundTracker .gm-hole-hero,
      #roundTracker .gm-score-grid button,
      #roundTracker .gm-hole-nav button,
      #roundTracker button,
      #roundTracker input,
      #roundTracker select,
      #roundTracker textarea,
      #roundTracker .gm-now{
        border-radius:12px!important;
      }
    `;
    document.head.appendChild(s);
  }

  function injectScreen() {
    const main=document.querySelector("main"),nav=document.querySelector("nav");
    if(!main||!nav)return false;
    injectStyles();
    if(!$("roundTracker")){
      const section=document.createElement("section");
      section.id="roundTracker";
      section.className="hidden";
      main.insertBefore(section,main.firstElementChild);
    }
    // Round navigation already exists in index.html; never inject a duplicate.
    return true;
  }

  function showRound() {
    const section=$("roundTracker"),main=document.querySelector("main"),nav=document.querySelector("nav");
    main.querySelectorAll(":scope > section").forEach(s=>{
      s.classList.add("hidden");
      s.classList.remove("gm-active-view");
    });
    nav.querySelectorAll("button").forEach(b=>b.classList.remove("active"));
    section.classList.remove("hidden");
    section.classList.add("gm-active-view");
    [...nav.querySelectorAll("button")].find(b=>b.textContent.trim()==="Round")?.classList.add("active");
    window.scrollTo(0,0);
  }

  function renderSetup() {
    round=null;
    currentHole=0;
    expandedPlayerId=null;
    agreementDraft=[];
    $("roundTracker").innerHTML=`
      <h1>Round Tracker</h1><div class="sub">Set up your game, add players and keep score.</div>
      <div id="gmResume"></div>
      <div class="gm-card">
        <div class="section-title">1. Course Setup</div>
        <label>Golf Club</label>
        <select id="gmClub"><option value="">Choose golf club</option>
          <option value="kgpa">Kelab Golf Perkhidmatan Awam (KGPA)</option>
          <option value="seriselangor">Kelab Golf Seri Selangor</option>
          <option value="kgns">Kelab Golf Negara Subang (KGNS)</option>
          <option value="templer">Templer Park Country Club</option>
          <option value="saujana">Saujana Golf and Country Club</option>
          <option value="tropicana">Tropicana Golf & Country Resort</option>
          <option value="bukitberuntung">Bukit Beruntung Golf &amp; Country Club</option>
        </select>
        <label>Course / Layout</label><select id="gmLayout" disabled><option value="">Select golf club first</option></select>
        <div id="gmNineFields" class="gm-grid" hidden>
          <div><label>First Nine</label><select id="gmFirst"><option value="">Choose first nine</option></select></div>
          <div><label>Second Nine</label><select id="gmSecond" disabled><option value="">Choose second nine</option></select></div>
        </div>
        <label>Tee Box</label><select id="gmTee" disabled><option value="">Select tee</option></select>
        <label>Round Date</label><input type="date" id="gmDate" value="${today()}">
        <div id="gmCoursePreview" class="gm-muted"></div>
        <div id="gmCourseNotice" class="gm-muted"></div>
      </div>
      <div class="gm-card">
        <div class="section-title">2. Players</div>
        <div class="gm-muted">Add 1–4 players. Enter a name to include that player. Handicap is optional.</div>
        <div id="gmPlayersSetup"></div>
        <button type="button" class="secondary gm-action" id="gmAddPlayer">+ Add Player</button>
      </div>
      <div class="gm-card">
        <div class="section-title">3. Custom Stroke Agreements (Optional)</div>
        <div class="gm-muted">Write down any agreement for reference. GolfMate will not calculate or apply strokes from these notes.</div>
        <div id="gmAgreementsSetup"></div>
        <button type="button" class="secondary gm-action" id="gmAddAgreement">+ Add Written Agreement</button>
      </div>
      <button class="gm-action" id="gmStart">Start Round</button><div id="gmSetupMessage" class="gm-muted"></div>
      <div class="gm-card" style="margin-top:18px"><div class="section-title">Previous Rounds</div><div id="gmPrevious"></div></div>
    `;
    renderPlayerSetup();
    renderPreviousRounds();
    renderResumeOption();
    $("gmClub").addEventListener("change",updateLayouts);
    $("gmLayout").addEventListener("change",updateLayoutFields);
    $("gmFirst").addEventListener("change",updateSecondNines);
    $("gmSecond").addEventListener("change",updateCoursePreview);
    $("gmTee").addEventListener("change",updateCoursePreview);
    $("gmAddPlayer").addEventListener("click",addPlayerInput);
    $("gmPlayersSetup").addEventListener("click",e=>{
      const b=e.target.closest("[data-remove-player]");
      if(b){
        const vals=playerSetupCards().filter(c=>c!==b.closest("[data-player-card]")).map(readPlayerCard);
        renderPlayerSetup(vals);
        renderAgreementSetup();
      }
    });
    $("gmAddAgreement").addEventListener("click",()=>{
      captureAgreements();
      agreementDraft.push("");
      renderAgreementSetup();
    });
    $("gmAgreementsSetup").addEventListener("click",e=>{
      const b=e.target.closest("[data-remove-agreement]");
      if(b){
        captureAgreements();
        agreementDraft.splice(Number(b.dataset.removeAgreement),1);
        renderAgreementSetup();
      }
    });
    $("gmStart").addEventListener("click",startRound);
  }

  function updateLayouts() {
    const id=$("gmClub").value,layout=$("gmLayout");
    layout.innerHTML='<option value="">Choose course / layout</option>';
    $("gmNineFields").hidden=true;
    $("gmTee").innerHTML='<option value="">Select tee</option>';
    $("gmTee").disabled=true;
    $("gmCoursePreview").textContent="";
    $("gmCourseNotice").textContent="";
    if(!id){layout.disabled=true;return;}
    COURSES[id].layouts.forEach(x=>layout.add(new Option(x,x)));
    layout.disabled=false;
  }

  function getNinesForSelection(c, layout) {
    if (c.ninesByLayout && c.ninesByLayout[layout]) return c.ninesByLayout[layout];
    if (c.nines) return c.nines;
    if (c.fullCourse) {
      return {
        "Front 9": c.fullCourse.slice(0,9),
        "Back 9": c.fullCourse.slice(9,18)
      };
    }
    if (c.fullLayouts && c.fullLayouts[layout]) {
      const rows = c.fullLayouts[layout];
      return {
        "Front 9": rows.slice(0,9),
        "Back 9": rows.slice(9,18)
      };
    }
    return {};
  }

  function getAllowedMap(c, layout) {
    if (c.allowedSecondNinesByLayout) return c.allowedSecondNinesByLayout[layout] || {};
    return c.allowedSecondNines || null;
  }

  function updateLayoutFields() {
    const id=$("gmClub").value,c=COURSES[id],layout=$("gmLayout").value;
    const fields=$("gmNineFields");
    fields.hidden=true;
    $("gmCoursePreview").textContent="";
    $("gmCourseNotice").textContent="";
    $("gmTee").innerHTML='<option value="">Select tee</option>';
    $("gmTee").disabled=true;
    if(!layout)return;

    const nines=getNinesForSelection(c,layout);
    fields.hidden=false;
    const first=$("gmFirst"),second=$("gmSecond");
    first.innerHTML='<option value="">Choose first nine</option>';
    second.innerHTML='<option value="">Choose second nine</option>';
    const allowed=getAllowedMap(c,layout);
    const firstChoices=allowed ? Object.keys(allowed) : Object.keys(nines);
    firstChoices.forEach(n=>first.add(new Option(n,n)));
    first.disabled=false;
    second.disabled=true;

    c.tees.forEach(t=>$("gmTee").add(new Option(t,t)));
    $("gmTee").disabled=false;
    $("gmCourseNotice").innerHTML=c.provisional
      ?'<div class="gm-provisional">Testing scorecard: some hole distances or stroke indexes are provisional and need verification.</div>'
      :'<div class="gm-muted">'+esc(c.verified||"Course scorecard loaded.")+'</div>';
    updateCoursePreview();
  }

  function updateSecondNines() {
    const id=$("gmClub").value,c=COURSES[id],layout=$("gmLayout").value;
    const first=$("gmFirst").value,second=$("gmSecond");
    second.innerHTML='<option value="">Choose second nine</option>';
    if(!first){second.disabled=true;updateCoursePreview();return;}
    const nines=getNinesForSelection(c,layout);
    const allowed=getAllowedMap(c,layout);
    const permitted=allowed ? (allowed[first]||[]) : Object.keys(nines).filter(n=>n!==first);
    permitted.forEach(n=>second.add(new Option(n,n)));
    second.disabled=permitted.length===0;
    updateCoursePreview();
  }

  function getSelectedNines() {
    return [$("gmFirst").value,$("gmSecond").value];
  }

  function buildScorecard() {
    const id=$("gmClub").value,c=COURSES[id],layout=$("gmLayout").value,tee=$("gmTee").value;
    if(!id||!layout||!tee)throw new Error("Please select a golf club, course/layout and tee.");
    const selected=getSelectedNines();
    const first=selected[0],second=selected[1];
    if(!first||!second)throw new Error("Please select both nines.");
    if(first===second)throw new Error("Please choose two different nines.");

    const nines=getNinesForSelection(c,layout);
    const allowed=getAllowedMap(c,layout);
    if(allowed && !(allowed[first]||[]).includes(second)) {
      throw new Error("Please choose a valid second nine for this course.");
    }
    if(!nines[first]||!nines[second])throw new Error("The selected nine-hole scorecard is unavailable.");

    const source=[...nines[first],...nines[second]];
    const ti=c.teeIndex[tee];
    return source.map((h,i)=>({
      roundHole:i+1,
      courseHole:h[0],
      nine:i<9?first:second,
      par:h[1],
      strokeIndex:h[2]||null,
      distance:Number(h[ti])||0
    }));
  }

  function updateCoursePreview() {
    try {
      if(!$("gmClub").value||!$("gmLayout").value||!$("gmTee").value)return;
      const holes=buildScorecard();
      $("gmCoursePreview").textContent=`${holes.length} holes · Par ${holes.reduce((s,h)=>s+h.par,0)} · ${$("gmTee").value} Tee · All distances in metres`;
    } catch(e){$("gmCoursePreview").textContent=e.message;}
  }

  function playerSetupCards(){return [...$("gmPlayersSetup").querySelectorAll("[data-player-card]")];}
  function readPlayerCard(c){return {name:c.querySelector("[data-player-name]").value,handicap:c.querySelector("[data-player-handicap]").value};}

  function renderPlayerSetup(values) {
    let savedProfile={};
    try{savedProfile=JSON.parse(localStorage.getItem("gm_player_profile_v1")||"{}")||{};}catch(e){}
    const list=values||[{name:savedProfile.name||"",handicap:savedProfile.handicap??""}];
    $("gmPlayersSetup").innerHTML=list.slice(0,4).map((p,i)=>`
      <div class="gm-agreement" data-player-card>
        <div class="gm-row"><strong>Player ${i+1}</strong>${i>0?'<button type="button" class="secondary" data-remove-player>Remove</button>':""}</div>
        <label>Name ${i===0?"(required)":""}</label><input data-player-name maxlength="30" placeholder="${i===0?"Your name":"Player name"}" value="${esc(p.name||"")}">
        <label>Handicap (optional)</label><input data-player-handicap type="number" min="0" max="54" step="0.1" placeholder="e.g. 28" value="${esc(p.handicap??"")}">
      </div>`).join("");
  }

  function addPlayerInput() {
    const vals=playerSetupCards().map(readPlayerCard);
    if(vals.length>=4)return;
    vals.push({name:"",handicap:""});
    renderPlayerSetup(vals);
  }

  function readPlayers() {
    const players=[];
    playerSetupCards().forEach((card,i)=>{
      const name=card.querySelector("[data-player-name]").value.trim();
      const raw=card.querySelector("[data-player-handicap]").value;
      if(!name)return;
      const handicap=raw===""?null:Number(raw);
      if(handicap!==null&&(!Number.isFinite(handicap)||handicap<0||handicap>54))throw new Error("Handicap must be between 0 and 54.");
      players.push({id:"player-"+(i+1),name,handicap});
    });
    if(!players.length)throw new Error("Please enter at least one player name.");
    if(new Set(players.map(p=>p.name.toLowerCase())).size!==players.length)throw new Error("Please use different names for each player.");
    return players;
  }

  function captureAgreements() {
    const box=$("gmAgreementsSetup");
    if(!box)return;
    agreementDraft=[...box.querySelectorAll("[data-agreement-text]")].map(x=>x.value);
  }

  function renderAgreementSetup() {
    const box=$("gmAgreementsSetup");
    if(!box)return;
    box.innerHTML=agreementDraft.map((v,i)=>`
      <div class="gm-agreement">
        <div class="gm-row"><strong>Written Agreement ${i+1}</strong><button type="button" class="secondary" data-remove-agreement="${i}">Delete</button></div>
        <label>Agreement / Notes</label>
        <textarea rows="3" data-agreement-text placeholder="">${esc(v)}</textarea>
      </div>`).join("");
  }

  function startRound() {
    try {
      const players=readPlayers(),holes=buildScorecard();
      captureAgreements();
      const id=$("gmClub").value,c=COURSES[id],layout=$("gmLayout").value;
      const n=getSelectedNines();
      round={
        id:"round-"+Date.now(),
        course:c.name,
        courseId:id,
        layout,
        firstNine:n?n[0]:"",
        secondNine:n?n[1]:"",
        tee:$("gmTee").value,
        unit:metres,
        date:$("gmDate").value||today(),
        players,
        agreements:agreementDraft.map(x=>String(x||"").trim()).filter(Boolean).map(text=>({text})),
        holes,
        scores:{},
        createdAt:new Date().toISOString(),
        updatedAt:new Date().toISOString(),
        completed:false
      };
      currentHole=0;
      expandedPlayerId=players[0].id;
      if(!saveDraft())throw new Error("Could not save this round on your device.");
      renderScoring();
    } catch(e){$("gmSetupMessage").textContent=e.message;}
  }

  function saveDraft() {
    if(!round)return false;
    round.updatedAt=new Date().toISOString();
    return writeStorage(DRAFT_KEY,{round,currentHole});
  }

  function renderResumeOption() {
    const saved=readStorage(DRAFT_KEY,null);
    if(!saved||!saved.round||saved.round.completed)return;
    $("gmResume").innerHTML=`<div class="gm-card"><strong>Unfinished round found</strong><div class="gm-muted">${esc(saved.round.course)} · ${esc(saved.round.date)}</div><button class="gm-action" id="gmResumeButton">Resume Round</button><button class="secondary gm-action" id="gmDiscardDraft">Discard Saved Round</button></div>`;
    $("gmResumeButton").addEventListener("click",()=>{
      round=saved.round;
      currentHole=Math.max(0,Math.min(17,Number(saved.currentHole)||0));
      expandedPlayerId=round.players[0]?.id||null;
      renderScoring();
    });
    $("gmDiscardDraft").addEventListener("click",()=>{
      if(confirm("Discard this unfinished round?")){
        localStorage.removeItem(DRAFT_KEY);
        $("gmResume").innerHTML="";
      }
    });
  }

  function getHoleScore(index,pid) {
    const key=String(index);
    if(!round.scores[key])round.scores[key]={};
    if(!round.scores[key][pid])round.scores[key][pid]={strokes:null,putts:"",penalties:0,ob:0,water:0,hazard:0,lostBall:0,unplayable:0,fairway:"N/A",gir:false};
    ["ob","water","hazard","lostBall","unplayable"].forEach(k=>{if(round.scores[key][pid][k]==null)round.scores[key][pid][k]=0;});
    return round.scores[key][pid];
  }

  function playerTotals(pid) {
    let strokes=0,par=0,holesPlayed=0,putts=0,penalties=0;
    round.holes.forEach((h,i)=>{
      const s=getHoleScore(i,pid);
      if(Number(s.strokes)>0){strokes+=Number(s.strokes);par+=h.par;holesPlayed++;}
      if(s.putts!==""&&Number.isFinite(Number(s.putts)))putts+=Number(s.putts);
      penalties+=Number(s.penalties)||0;
    });
    return {strokes,par,holesPlayed,relative:strokes-par,putts,penalties};
  }

  function relative(v){return v===0?"E":v>0?"+"+v:String(v);}

  function renderScoring() {
    if(!round)return;
    const h=round.holes[currentHole];
    $("roundTracker").innerHTML=`
      <h1>Round in Progress</h1><div class="sub">${esc(round.course)} · ${esc(round.date)} · ${esc(round.tee)} Tee</div>
      <div class="gm-hole-hero">
        <div class="gm-row"><div><div class="gm-muted">${esc(h.nine||round.layout)}</div><div class="gm-hole-title">Hole ${h.courseHole}</div></div><span class="gm-now">NOW PLAYING</span></div>
        <div class="gm-hole-stats">
          <div><strong>${h.par}</strong><span class="gm-muted">PAR</span></div>
          <div><strong>${h.distance}${metres}</strong><span class="gm-muted">TEE DISTANCE</span></div>
          <div><strong>${h.strokeIndex||"—"}</strong><span class="gm-muted">STROKE INDEX</span></div>
          <div><strong>${currentHole+1}/18</strong><span class="gm-muted">ROUND HOLE</span></div>
        </div>
        <div class="gm-hole-nav"><button class="secondary" id="gmPrev" ${currentHole===0?"disabled":""}>← Previous</button><button id="gmNext" ${currentHole===17?"disabled":""}>Next →</button></div>
      </div>
      <div class="gm-card"><div class="section-title">Player Scores</div><div class="gm-muted">Tap a player to enter or edit their score. Scores save automatically.</div><div id="gmScoreCards"></div><div id="gmSaveStatus" class="gm-muted">Saved on this device</div></div>
      <div class="gm-card"><div class="section-title">Live Leaderboard</div><div id="gmLeaderboard"></div></div>
      <div class="gm-card"><div class="section-title">Written Agreements</div><div id="gmMatchups"></div></div>
      <div class="gm-card"><div class="section-title">Round Controls</div><button class="secondary gm-action" id="gmBackSetup">Round Setup</button><button class="gm-action" id="gmFinish">Complete Round</button><div class="gm-muted">You can complete a round before all 18 holes are entered.</div></div>`;
    renderPlayerScoring();
    renderLeaderboard();
    renderMatchups();
    $("gmPrev").addEventListener("click",()=>changeHole(-1));
    $("gmNext").addEventListener("click",()=>changeHole(1));
    $("gmBackSetup").addEventListener("click",()=>{if(confirm("Return to setup? Your round will remain saved."))renderSetup();});
    $("gmFinish").addEventListener("click",finishRound);
  }

  function renderPlayerScoring() {
    const box=$("gmScoreCards");
    box.innerHTML=round.players.map(p=>{
      const s=getHoleScore(currentHole,p.id),t=playerTotals(p.id),open=expandedPlayerId===p.id,score=Number(s.strokes)||0;
      return `<div class="gm-player ${open?"open":""}">
        <div class="gm-player-head" data-toggle-player="${p.id}">
          <div><h3>${esc(p.name)}</h3><div class="gm-muted">${p.handicap==null?"Handicap not set":"Handicap "+esc(p.handicap)}</div></div>
          <div class="gm-player-total">${score||"—"}<div class="gm-small">${t.holesPlayed} holes · ${t.holesPlayed?relative(t.relative):"—"}</div></div>
        </div>
        ${open?`<div>
          <div class="gm-muted">Total round: ${t.holesPlayed?t.strokes+" strokes · "+relative(t.relative):"No scores yet"}</div>
          <div class="gm-score-grid">${[1,2,3,4,5,6,7,8,9,10].map(n=>`<button type="button" class="${score===n?"selected":""}" data-stroke="${n}" data-player="${p.id}">${n}</button>`).join("")}</div>
          <label>11+ · Higher score</label><input type="number" min="11" max="30" step="1" placeholder="Enter 11 or higher" data-high-score="${p.id}" value="${score>=11?score:""}">
          <details class="gm-stats"><summary>More Stats (optional)</summary>
            <div class="gm-grid">
              <div><label>Putts</label><input type="number" min="0" max="20" data-metric="putts" data-player="${p.id}" value="${esc(s.putts)}"></div>
              <div><label>Penalty strokes</label><input type="number" min="0" max="20" data-metric="penalties" data-player="${p.id}" value="${esc(s.penalties)}"></div>
              <div><label>OB incidents</label><input type="number" min="0" max="20" data-metric="ob" data-player="${p.id}" value="${esc(s.ob)}"></div>
              <div><label>Water balls</label><input type="number" min="0" max="20" data-metric="water" data-player="${p.id}" value="${esc(s.water)}"></div>
              <div><label>Hazard incidents</label><input type="number" min="0" max="20" data-metric="hazard" data-player="${p.id}" value="${esc(s.hazard)}"></div>
              <div><label>Lost balls</label><input type="number" min="0" max="20" data-metric="lostBall" data-player="${p.id}" value="${esc(s.lostBall)}"></div>
              <div><label>Unplayable lies</label><input type="number" min="0" max="20" data-metric="unplayable" data-player="${p.id}" value="${esc(s.unplayable)}"></div>
              <div><label>Fairway</label><select data-metric="fairway" data-player="${p.id}">${["N/A","Hit","Miss"].map(v=>`<option ${s.fairway===v?"selected":""}>${v}</option>`).join("")}</select></div>
              <div><label>Green in Regulation</label><select data-metric="gir" data-player="${p.id}"><option value="false" ${!s.gir?"selected":""}>No / Not recorded</option><option value="true" ${s.gir?"selected":""}>Yes</option></select></div>
            </div>
          </details>
        </div>`:""}
      </div>`;
    }).join("");

    box.querySelectorAll("[data-toggle-player]").forEach(el=>el.addEventListener("click",()=>{
      expandedPlayerId=expandedPlayerId===el.dataset.togglePlayer?null:el.dataset.togglePlayer;
      renderPlayerScoring();
    }));
    box.querySelectorAll("[data-stroke]").forEach(b=>b.addEventListener("click",()=>{
      getHoleScore(currentHole,b.dataset.player).strokes=Number(b.dataset.stroke);
      saveDraft();
      refreshScoringPanels();
    }));
    box.querySelectorAll("[data-high-score]").forEach(input=>input.addEventListener("change",()=>{
      const v=input.value===""?null:Number(input.value);
      if(v!==null&&(!Number.isInteger(v)||v<11||v>30)){alert("Enter a whole-number score from 11 to 30.");return;}
      getHoleScore(currentHole,input.dataset.highScore).strokes=v;
      saveDraft();
      refreshScoringPanels();
    }));
    box.querySelectorAll("[data-metric]").forEach(input=>input.addEventListener("change",()=>{
      const s=getHoleScore(currentHole,input.dataset.player),k=input.dataset.metric;
      if(k==="gir")s.gir=input.value==="true";
      else if(["putts","penalties","ob","water","hazard","lostBall","unplayable"].includes(k)){
        const v=input.value===""?0:Number(input.value);
        if(!Number.isInteger(v)||v<0||v>20){alert("Enter a whole number from 0 to 20.");return;}
        s[k]=input.value===""?0:v;
      } else s[k]=input.value;
      saveDraft();
      renderLeaderboard();
      renderMatchups();
    }));
  }

  function refreshScoringPanels(){
    renderPlayerScoring();
    renderLeaderboard();
    renderMatchups();
    $("gmSaveStatus").textContent="Saved automatically";
  }

  function changeHole(d){
    currentHole=Math.max(0,Math.min(17,currentHole+d));
    saveDraft();
    renderScoring();
  }

  function renderLeaderboard() {
    const box=$("gmLeaderboard");
    if(!box)return;
    const list=round.players.map(p=>({p,t:playerTotals(p.id)})).sort((a,b)=>{
      if(!a.t.holesPlayed)return 1;
      if(!b.t.holesPlayed)return -1;
      return a.t.relative-b.t.relative;
    });
    box.innerHTML=list.map((x,i)=>`<div class="gm-leader"><div><strong>${i+1}. ${esc(x.p.name)}</strong><div class="gm-small">${x.t.holesPlayed} holes played · ${x.t.putts} putts · ${x.t.penalties} penalties</div></div><div style="text-align:right"><strong>${x.t.holesPlayed?x.t.strokes:"—"}</strong><div class="gm-small">${x.t.holesPlayed?relative(x.t.relative):"Not started"}</div></div></div>`).join("");
  }

  function renderMatchups() {
    const box=$("gmMatchups");
    if(!box)return;
    box.innerHTML=round.agreements.length
      ?round.agreements.map(a=>`<div class="gm-agreement">${esc(a.text)}</div>`).join("")
      :'<div class="gm-muted">No written agreements for this round.</div>';
  }

  function finishRound() {
    if(!round)return;
    const incompletePlayers=round.players.filter(p=>
      round.holes.some((h,i)=>!Number.isInteger(Number(getHoleScore(i,p.id).strokes))||Number(getHoleScore(i,p.id).strokes)<1)
    );
    if(incompletePlayers.length){
      const missing=incompletePlayers.map(p=>p.name).join(", ");
      alert("This round cannot be completed yet. Please enter a valid score for all 18 holes for: "+missing+". Your draft has been kept.");
      return;
    }
    if(!confirm("Complete and save this round?"))return;
    round.completed=true;
    round.completedAt=new Date().toISOString();
    round.updatedAt=round.completedAt;
    rounds=readStorage(STORAGE_KEY,[]);
    if(!Array.isArray(rounds))rounds=[];
    rounds.unshift(round);
    if(!writeStorage(STORAGE_KEY,rounds)){
      rounds.shift();
      round.completed=false;
      alert("Could not save the completed round.");
      return;
    }
    try{localStorage.removeItem(DRAFT_KEY);}catch(e){}
    window.dispatchEvent(new CustomEvent("golfmate:data-updated",{detail:{key:STORAGE_KEY}}));
    renderRoundSummary();
  }

  function renderRoundSummary() {
    const standings=round.players.map(p=>({p,t:playerTotals(p.id)})).sort((a,b)=>a.t.relative-b.t.relative);
    $("roundTracker").innerHTML=`
      <h1>Round Summary</h1><div class="sub">${esc(round.course)} · ${esc(round.date)}${round.isTestData?" · TEST DATA":""}</div>
      <div class="gm-card"><div class="section-title">Final Gross Scores</div>
        ${standings.map((x,i)=>`<div class="gm-leader"><div><strong>${i+1}. ${esc(x.p.name)}</strong><div class="gm-small">${x.t.holesPlayed} holes played</div></div><div style="text-align:right"><strong>${x.t.holesPlayed?x.t.strokes:"—"}</strong><div class="gm-small">${x.t.holesPlayed?relative(x.t.relative):"No score"}</div></div></div>`).join("")}
      </div>
      <div class="gm-card"><div class="section-title">Round Details</div><div class="gm-muted">Course: ${esc(round.course)}<br>Layout: ${esc(round.layout)}<br>Course order: ${esc(round.firstNine)}${round.secondNine?" / "+esc(round.secondNine):""}<br>Tee: ${esc(round.tee)}<br>Unit: metres<br>Holes completed: ${round.holes.filter((h,i)=>round.players.every(p=>Number(getHoleScore(i,p.id).strokes)>0)).length} / 18</div></div>
      <div class="gm-card"><div class="section-title">Written Agreements</div>${round.agreements.map(a=>`<div class="gm-agreement">${esc(a.text)}</div>`).join("")||'<div class="gm-muted">None</div>'}</div>
      <button class="gm-action" id="gmNewRound">Start Another Round</button><button class="secondary gm-action" id="gmSetupAgain">Back to Round Setup</button>`;
    $("gmNewRound").addEventListener("click",renderSetup);
    $("gmSetupAgain").addEventListener("click",renderSetup);
    window.scrollTo(0,0);
  }

  function renderPreviousRounds() {
    const box=$("gmPrevious");
    if(!box)return;
    rounds=readStorage(STORAGE_KEY,[]);
    if(!Array.isArray(rounds))rounds=[];
    if(!rounds.length){
      box.innerHTML='<div class="gm-muted">No completed rounds saved yet.</div>';
      return;
    }
    const sorted=rounds.slice().sort((a,b)=>String(b.completedAt||b.date||"").localeCompare(String(a.completedAt||a.date||"")));
    const expanded=box.dataset.showAll==="true";
    const visible=expanded?sorted:sorted.slice(0,3);
    box.innerHTML=visible.map(r=>{
      const i=rounds.indexOf(r);
      const players=(r.players||[]).map(p=>{
        let strokes=0,holes=0;
        (r.holes||[]).forEach((h,hi)=>{
          const s=r.scores?.[String(hi)]?.[p.id];
          if(s&&Number(s.strokes)>0){strokes+=Number(s.strokes);holes++;}
        });
        return `${esc(p.name)}: ${holes?strokes:"—"}`;
      });
      return `<div class="gm-agreement"><strong>${esc(r.date)}</strong><div class="gm-muted">${esc(r.course||"")} · ${esc(r.layout||"")} · ${esc(r.tee)} Tee${r.isTestData?" · TEST DATA":""}</div><div class="gm-small">${players.join(" · ")}</div><button class="secondary gm-action" data-view-round="${i}">View Summary</button></div>`;
    }).join("");
    if(sorted.length>3){
      const toggle=document.createElement("button");
      toggle.type="button";toggle.className="secondary gm-action";
      toggle.textContent=expanded?"Show recent 3":"View more rounds";
      toggle.addEventListener("click",()=>{box.dataset.showAll=expanded?"false":"true";renderPreviousRounds();});
      box.appendChild(toggle);
    }
    box.querySelectorAll("[data-view-round]").forEach(b=>b.addEventListener("click",()=>{
      round=rounds[Number(b.dataset.viewRound)];
      renderRoundSummary();
    }));
  }

  function initialize() {
    if(!injectScreen())return;
    rounds=readStorage(STORAGE_KEY,[]);
    if(!Array.isArray(rounds))rounds=[];
    window.GolfMateRoundTracker={courses:COURSES,buildScorecard,refreshPreviousRounds:renderPreviousRounds};
    renderSetup();
  }

  initialize();
})();
