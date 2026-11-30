/*
 * GolfMate AI — Round Tracker
 * Consolidated KGPA-first round tracker.
 * Preserves Practice/History storage; uses only gm_round_tracker_* keys.
 */
(function () {
  "use strict";

  const STORAGE_KEY = "gm_round_tracker_sessions_v1";
  const DRAFT_KEY = "gm_round_tracker_draft_v1";
  const COURSE = {
    name: "Kelab Golf Perkhidmatan Awam (KGPA)",
    id: "kgpa",
    unit: "metres",
    tees: ["Blue", "White", "Red"],
    nines: {
      Hills: [
        [1,4,361,345,267],[2,5,464,450,426],[3,4,324,303,283],
        [4,3,133,130,115],[5,4,367,347,333],[6,5,536,494,446],
        [7,3,175,155,125],[8,3,180,162,151],[9,5,435,415,390]
      ],
      Lakes: [
        [10,4,355,340,330],[11,3,177,164,153],[12,5,520,499,406],
        [13,4,323,300,258],[14,4,404,383,356],[15,3,168,143,127],
        [16,4,363,341,321],[17,5,461,421,365],[18,4,363,342,326]
      ],
      Forest: [
        [19,4,344,318,297],[20,4,274,256,243],[21,5,497,462,441],
        [22,3,158,132,115],[23,4,362,331,278],[24,4,281,260,204],
        [25,5,448,420,381],[26,3,146,135,121],[27,4,317,302,278]
      ]
    }
  };

  const $ = id => document.getElementById(id);
  let rounds = [];
  let round = null;
  let currentHole = 0;
  let expandedPlayerId = null;
  let setupAgreementDraft = [];

  function readStorage(key, fallback) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || "null");
      return value == null ? fallback : value;
    } catch (error) {
      console.warn("GolfMate storage read failed:", error);
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.warn("GolfMate storage write failed:", error);
      return false;
    }
  }

  function escapeHTML(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, c => ({
      "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
    }[c]));
  }

  function today() {
    const d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0,10);
  }

  function getAvailableSecondNines(first) {
    if (!COURSE.nines[first]) return [];
    return Object.keys(COURSE.nines).filter(name => name !== first);
  }

  function buildScorecard(first, second, tee) {
    if (!COURSE.nines[first] || !COURSE.nines[second] || first === second) {
      throw new Error("Choose two different KGPA nines.");
    }
    if (!COURSE.tees.includes(tee)) throw new Error("Choose a valid tee.");
    return [...COURSE.nines[first], ...COURSE.nines[second]].map((h, i) => ({
      roundHole:i+1, courseHole:h[0], nine:i<9?first:second,
      par:h[1], distance:h[tee==="Blue"?2:tee==="White"?3:4]
    }));
  }

  function injectStyles() {
    if ($("gmRoundStyles")) return;
    const style = document.createElement("style");
    style.id = "gmRoundStyles";
    style.textContent = `
      #roundTracker .gm-card{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:15px;margin:0 0 13px}
      #roundTracker .gm-muted{color:var(--muted);font-size:12px;line-height:1.5}
      #roundTracker .gm-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
      #roundTracker .gm-grid>div{min-width:0}
      #roundTracker .gm-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
      #roundTracker .gm-player{background:var(--panel2);border:1px solid var(--line);border-radius:14px;padding:13px;margin:10px 0}
      #roundTracker .gm-player.open{border-color:var(--gold);background:var(--panel)}
      #roundTracker .gm-player-head{display:flex;align-items:center;justify-content:space-between;gap:10px;cursor:pointer}
      #roundTracker .gm-player-head h3{margin:0;font-size:16px}
      #roundTracker .gm-player-total{text-align:right;font-weight:800;font-size:19px;color:var(--gold)}
      #roundTracker .gm-score-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px;margin:12px 0}
      #roundTracker .gm-score-grid button{padding:11px 2px;min-width:0;background:#102039;color:var(--white);border:1px solid var(--line)}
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
      #roundTracker .gm-leader:last-child{border:0}
      #roundTracker .gm-agreement{border:1px solid var(--line);border-radius:12px;padding:12px;margin:10px 0;background:var(--panel2)}
      #roundTracker .gm-stats{border-top:1px solid var(--line);margin-top:12px;padding-top:8px}
      #roundTracker .gm-warning{font-size:11px;color:#d9a96c;line-height:1.5;margin-top:8px}
      #roundTracker label{display:block;margin:10px 0 5px}
      #roundTracker input,#roundTracker select,#roundTracker textarea{max-width:100%;box-sizing:border-box}
      #roundTracker .gm-stats summary{cursor:pointer;font-weight:700;padding:5px 0}
      @media(max-width:420px){#roundTracker .gm-grid{grid-template-columns:1fr}#roundTracker .gm-hole-stats{gap:16px}}
    `;
    document.head.appendChild(style);
  }

  function injectScreen() {
    const main = document.querySelector("main");
    const nav = document.querySelector("nav");
    if (!main || !nav) return false;
    injectStyles();
    if (!$("roundTracker")) {
      const section = document.createElement("section");
      section.id = "roundTracker";
      section.className = "hidden";
      main.insertBefore(section, main.firstElementChild);
    }
    if (![...nav.querySelectorAll("button")].some(b => b.textContent.trim() === "Round")) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "Round";
      button.addEventListener("click", showRound);
      nav.insertBefore(button, nav.lastElementChild);
      nav.addEventListener("click", event => {
        const clicked = event.target.closest("button");
        if (clicked && clicked !== button) {
          $("roundTracker").classList.add("hidden");
          button.classList.remove("active");
        }
      }, true);
    }
    return true;
  }

  function showRound() {
    const section = $("roundTracker");
    const main = document.querySelector("main");
    const nav = document.querySelector("nav");
    main.querySelectorAll(":scope > section").forEach(s => s.classList.add("hidden"));
    nav.querySelectorAll("button").forEach(b => b.classList.remove("active"));
    section.classList.remove("hidden");
    [...nav.querySelectorAll("button")].find(b => b.textContent.trim()==="Round")?.classList.add("active");
    window.scrollTo(0,0);
  }

  function renderSetup() {
    round = null;
    currentHole = 0;
    expandedPlayerId = null;
    setupAgreementDraft = [];
    const section = $("roundTracker");
    section.innerHTML = `
      <h1>Round Tracker</h1><div class="sub">Set up your game, add players and keep score.</div>
      <div id="gmResume"></div>
      <div class="gm-card">
        <div class="section-title">1. Course Setup</div>
        <label>Golf Course</label><select disabled><option>Kelab Golf Perkhidmatan Awam (KGPA)</option></select>
        <div class="gm-muted">More courses can be added later.</div>
        <label for="gmDate">Round Date</label><input type="date" id="gmDate" value="${today()}">
        <div class="gm-grid">
          <div><label for="gmFirst">First Nine</label><select id="gmFirst"><option value="">Choose first nine</option><option>Hills</option><option>Lakes</option><option>Forest</option></select></div>
          <div><label for="gmSecond">Second Nine</label><select id="gmSecond" disabled><option value="">Choose first nine first</option></select></div>
        </div>
        <label for="gmTee">Tee Box</label><select id="gmTee" disabled><option value="">Select tee</option><option>Blue</option><option>White</option><option>Red</option></select>
        <div id="gmCoursePreview" class="gm-muted"></div>
      </div>
      <div class="gm-card">
        <div class="section-title">2. Players</div>
        <div class="gm-muted">Add 1–4 players. Enter a name to include that player. Names appear throughout scoring, leaderboard and summary.</div>
        <div id="gmPlayersSetup"></div>
        <button type="button" class="secondary gm-action" id="gmAddPlayer">+ Add Player</button>
      </div>
      <div class="gm-card">
        <div class="section-title">3. Custom Stroke Agreements (Optional)</div>
        <div class="gm-muted">Add multiple written agreements. Set structured rules when you want GolfMate to calculate the agreed strokes. Written wording is saved for reference; it is not automatically interpreted.</div>
        <div id="gmAgreementsSetup"></div>
        <button type="button" class="secondary gm-action" id="gmAddAgreement">+ Add Custom Agreement</button>
        <div class="gm-warning">For automatic matchup calculations, choose giver, receiver and either strokes per hole by par or a total-round allowance. Unstructured text is saved but never silently applied.</div>
      </div>
      <button class="gm-action" id="gmStart">Start Round</button><div id="gmSetupMessage" class="gm-muted"></div>
      <div class="gm-card" style="margin-top:18px"><div class="section-title">Previous Rounds</div><div id="gmPrevious"></div></div>
    `;
    renderPlayerSetup();
    renderAgreementSetup();
    renderPreviousRounds();
    renderResumeOption();
    $("gmFirst").addEventListener("change", updateSecondNines);
    $("gmSecond").addEventListener("change", updateCoursePreview);
    $("gmTee").addEventListener("change", updateCoursePreview);
    $("gmAddPlayer").addEventListener("click", addPlayerInput);
    $("gmPlayersSetup").addEventListener("click", event => {
      const btn = event.target.closest("[data-remove-player]");
      if (btn) { btn.closest(".gm-agreement").remove(); renumberPlayers(); renderAgreementSetup(); }
    });
    $("gmAddAgreement").addEventListener("click", () => {
      captureAgreementSetup();
      setupAgreementDraft.push(newAgreementDraft());
      renderAgreementSetup();
    });
    $("gmAgreementsSetup").addEventListener("click", event => {
      const btn = event.target.closest("[data-remove-agreement]");
      if (btn) { captureAgreementSetup(); setupAgreementDraft.splice(Number(btn.dataset.removeAgreement),1); renderAgreementSetup(); }
    });
    $("gmStart").addEventListener("click", startRound);
  }

  function playerSetupCards() {
    return [...$("gmPlayersSetup").querySelectorAll("[data-player-card]")];
  }

  function renderPlayerSetup(values) {
    const list = values || [{name:"",handicap:""}];
    $("gmPlayersSetup").innerHTML = list.map((p,i)=>`
      <div class="gm-agreement" data-player-card>
        <div class="gm-row"><strong>Player ${i+1}</strong>${i>0?`<button type="button" class="secondary" data-remove-player>Remove</button>`:""}</div>
        <label>Name ${i===0?"(required)":""}</label><input data-player-name maxlength="30" placeholder="${i===0?"Your name":"Player name"}" value="${escapeHTML(p.name||"")}">
        <label>Handicap (optional)</label><input data-player-handicap type="number" min="0" max="54" step="0.1" placeholder="e.g. 28" value="${escapeHTML(p.handicap??"")}">
      </div>`).join("");
  }

  function addPlayerInput() {
    const cards = playerSetupCards();
    if (cards.length >= 4) return;
    const values = cards.map(c=>({name:c.querySelector("[data-player-name]").value,handicap:c.querySelector("[data-player-handicap]").value}));
    values.push({name:"",handicap:""});
    renderPlayerSetup(values);
    renderAgreementSetup();
  }

  function renumberPlayers() {
    const values = playerSetupCards().map(c=>({name:c.querySelector("[data-player-name]").value,handicap:c.querySelector("[data-player-handicap]").value}));
    renderPlayerSetup(values);
  }

  function readPlayers() {
    const players=[];
    playerSetupCards().forEach((card,i)=>{
      const name=card.querySelector("[data-player-name]").value.trim();
      const h=card.querySelector("[data-player-handicap]").value;
      if(!name) return;
      const handicap=h===""?null:Number(h);
      if(handicap!==null&&(!Number.isFinite(handicap)||handicap<0||handicap>54)) throw new Error("Handicap must be between 0 and 54.");
      players.push({id:"player-"+(i+1),name,handicap});
    });
    if(!players.length) throw new Error("Please enter at least one player name.");
    if(new Set(players.map(p=>p.name.toLowerCase())).size!==players.length) throw new Error("Please use different names for each player.");
    return players;
  }

  function newAgreementDraft() {
    return {text:"",giver:"",receiver:"",mode:"perPar",par3:0,par4:1,par5:1,total:0};
  }

  function captureAgreementSetup() {
    const container=$("gmAgreementsSetup");
    if(!container) return;
    setupAgreementDraft=[...container.querySelectorAll("[data-agreement-card]")].map(card=>({
      text:card.querySelector("[data-agreement-text]").value,
      giver:card.querySelector("[data-giver]").value,
      receiver:card.querySelector("[data-receiver]").value,
      mode:card.querySelector("[data-mode]").value,
      par3:Number(card.querySelector("[data-par3]").value)||0,
      par4:Number(card.querySelector("[data-par4]").value)||0,
      par5:Number(card.querySelector("[data-par5]").value)||0,
      total:Number(card.querySelector("[data-total]").value)||0
    }));
  }

  function renderAgreementSetup() {
    const container=$("gmAgreementsSetup");
    if(!container) return;
    const players=playerSetupCards().map((c,i)=>({id:"player-"+(i+1),name:c.querySelector("[data-player-name]").value.trim()})).filter(p=>p.name);
    if(players.length<2) {
      container.innerHTML='<div class="gm-muted">Add at least two named players to create agreements.</div>';
      return;
    }
    container.innerHTML=setupAgreementDraft.map((a,i)=>{
      const opts=players.map(p=>`<option value="${p.id}">${escapeHTML(p.name)}</option>`).join("");
      return `<div class="gm-agreement" data-agreement-card>
        <div class="gm-row"><strong>Agreement ${i+1}</strong><button type="button" class="secondary" data-remove-agreement="${i}">Delete</button></div>
        <label>Written agreement / notes</label><textarea rows="2" data-agreement-text placeholder="e.g. Joe gives Michael one stroke on every par 4 and par 5.">${escapeHTML(a.text)}</textarea>
        <div class="gm-grid">
          <div><label>Giver</label><select data-giver><option value="">Select player</option>${opts}</select></div>
          <div><label>Receiver</label><select data-receiver><option value="">Select player</option>${opts}</select></div>
        </div>
        <label>Calculation type</label><select data-mode><option value="perPar">Strokes on every hole by par</option><option value="total">Total strokes for the round</option></select>
        <div class="gm-grid" data-par-fields>
          <div><label>Par 3 strokes</label><input data-par3 type="number" min="0" max="5" step="1" value="${a.par3}"></div>
          <div><label>Par 4 strokes</label><input data-par4 type="number" min="0" max="5" step="1" value="${a.par4}"></div>
          <div><label>Par 5 strokes</label><input data-par5 type="number" min="0" max="5" step="1" value="${a.par5}"></div>
        </div>
        <div data-total-field><label>Total strokes for the round</label><input data-total type="number" min="0" max="36" step="1" value="${a.total}"></div>
        <div class="gm-muted">Automatic calculation is only used when giver, receiver and calculation settings are complete.</div>
      </div>`;
    }).join("");
    [...container.querySelectorAll("[data-agreement-card]")].forEach((card,i)=>{
      const a=setupAgreementDraft[i];
      card.querySelector("[data-giver]").value=a.giver||"";
      card.querySelector("[data-receiver]").value=a.receiver||"";
      card.querySelector("[data-mode]").value=a.mode||"perPar";
      const sync=()=>{card.querySelector("[data-par-fields]").hidden=card.querySelector("[data-mode]").value!=="perPar";card.querySelector("[data-total-field]").hidden=card.querySelector("[data-mode]").value!=="total";};
      card.querySelector("[data-mode]").addEventListener("change",sync);sync();
    });
  }

  function updateSecondNines() {
    const first=$("gmFirst").value, second=$("gmSecond"), tee=$("gmTee");
    second.innerHTML='<option value="">Select second nine</option>';
    tee.value="";tee.disabled=true;$("gmCoursePreview").textContent="";
    if(!first){second.disabled=true;return;}
    getAvailableSecondNines(first).forEach(n=>second.add(new Option(n,n)));
    second.disabled=false;
  }

  function updateCoursePreview() {
    const first=$("gmFirst").value,second=$("gmSecond").value,tee=$("gmTee");
    if(first&&second){tee.disabled=false;}else{tee.disabled=true;tee.value="";}
    if(!first||!second||!tee.value){$("gmCoursePreview").textContent="";return;}
    const holes=buildScorecard(first,second,tee.value);
    $("gmCoursePreview").textContent=`${first} → ${second} · 18 holes · Par ${holes.reduce((s,h)=>s+h.par,0)} · ${tee.value} Tee`;
  }

  function readAgreements(players) {
    captureAgreementSetup();
    return setupAgreementDraft.map(a=>{
      const valid=players.some(p=>p.id===a.giver)&&players.some(p=>p.id===a.receiver)&&a.giver!==a.receiver;
      const common={id:"agreement-"+Math.random().toString(36).slice(2),text:String(a.text||"").trim(),giver:a.giver,receiver:a.receiver,mode:a.mode};
      if(!valid) return {...common,calculationEnabled:false};
      if(a.mode==="total") {
        if(!Number.isInteger(a.total)||a.total<0||a.total>36) throw new Error("Total-round strokes must be a whole number from 0 to 36.");
        return {...common,total:a.total,calculationEnabled:true};
      }
      for(const n of [a.par3,a.par4,a.par5]) if(!Number.isInteger(n)||n<0||n>5) throw new Error("Per-par strokes must be whole numbers from 0 to 5.");
      return {...common,par3:a.par3,par4:a.par4,par5:a.par5,calculationEnabled:true};
    }).filter(a=>a.text||a.calculationEnabled);
  }

  function startRound() {
    const message=$("gmSetupMessage");
    try {
      const players=readPlayers();
      const first=$("gmFirst").value,second=$("gmSecond").value,tee=$("gmTee").value;
      if(!first||!second||!tee) throw new Error("Please select the first nine, second nine and tee.");
      const agreements=readAgreements(players);
      round={
        id:"round-"+Date.now(),course:COURSE.name,courseId:COURSE.id,date:$("gmDate").value||today(),
        firstNine:first,secondNine:second,tee,players,agreements,
        holes:buildScorecard(first,second,tee),scores:{},createdAt:new Date().toISOString(),
        updatedAt:new Date().toISOString(),completed:false
      };
      currentHole=0;expandedPlayerId=players[0].id;
      if(!saveDraft()) throw new Error("Could not save this round on your device. Check browser storage.");
      renderScoring();
    } catch(error) { message.textContent=error.message; }
  }

  function saveDraft() {
    if(!round) return false;
    round.updatedAt=new Date().toISOString();
    return writeStorage(DRAFT_KEY,{round,currentHole});
  }

  function renderResumeOption() {
    const saved=readStorage(DRAFT_KEY,null);
    if(!saved||!saved.round||saved.round.completed) return;
    $("gmResume").innerHTML=`<div class="gm-card"><strong>Unfinished round found</strong><div class="gm-muted">${escapeHTML(saved.round.date)} · ${escapeHTML(saved.round.firstNine)} / ${escapeHTML(saved.round.secondNine)}</div><button class="gm-action" id="gmResumeButton">Resume Round</button><button class="secondary gm-action" id="gmDiscardDraft">Discard Saved Round</button></div>`;
    $("gmResumeButton").addEventListener("click",()=>{
      round=saved.round;currentHole=Math.max(0,Math.min(17,Number(saved.currentHole)||0));
      expandedPlayerId=round.players[0]?.id||null;renderScoring();
    });
    $("gmDiscardDraft").addEventListener("click",()=>{
      if(confirm("Discard this unfinished round?")){localStorage.removeItem(DRAFT_KEY);$("gmResume").innerHTML="";}
    });
  }

  function getHoleScore(index,playerId) {
    const key=String(index);
    if(!round.scores[key]) round.scores[key]={};
    if(!round.scores[key][playerId]) round.scores[key][playerId]={strokes:null,putts:"",penalties:0,fairway:"N/A",gir:false};
    return round.scores[key][playerId];
  }

  function holeIsComplete(index) {
    return round.players.every(p=>Number(getHoleScore(index,p.id).strokes)>0);
  }

  function playerTotals(playerId) {
    let strokes=0,par=0,holesPlayed=0,putts=0,penalties=0;
    round.holes.forEach((hole,i)=>{
      const s=getHoleScore(i,playerId);
      if(Number(s.strokes)>0){strokes+=Number(s.strokes);par+=hole.par;holesPlayed++;}
      if(s.putts!==""&&Number.isFinite(Number(s.putts)))putts+=Number(s.putts);
      penalties+=Number(s.penalties)||0;
    });
    return {strokes,par,holesPlayed,relative:strokes-par,putts,penalties};
  }

  function relative(value) { return value===0?"E":value>0?"+"+value:String(value); }

  function renderScoring() {
    if(!round)return;
    const hole=round.holes[currentHole];
    $("roundTracker").innerHTML=`
      <h1>Round in Progress</h1><div class="sub">${escapeHTML(round.date)} · ${escapeHTML(round.firstNine)} / ${escapeHTML(round.secondNine)} · ${escapeHTML(round.tee)} Tee</div>
      <div class="gm-hole-hero">
        <div class="gm-row"><div><div class="gm-muted">${escapeHTML(hole.nine)} NINE</div><div class="gm-hole-title">Hole ${hole.courseHole}</div></div><span class="gm-now">NOW PLAYING</span></div>
        <div class="gm-hole-stats"><div><strong>${hole.par}</strong><span class="gm-muted">PAR</span></div><div><strong>${hole.distance}m</strong><span class="gm-muted">TEE DISTANCE</span></div><div><strong>${currentHole+1}/18</strong><span class="gm-muted">ROUND HOLE</span></div></div>
        <div class="gm-hole-nav"><button class="secondary" id="gmPrev" ${currentHole===0?"disabled":""}>← Previous</button><button id="gmNext" ${currentHole===17?"disabled":""}>Next →</button></div>
      </div>
      <div class="gm-card"><div class="section-title">Player Scores</div><div class="gm-muted">Tap a player to enter or edit their score. Scores save automatically.</div><div id="gmScoreCards"></div><div id="gmSaveStatus" class="gm-muted">Saved on this device</div></div>
      <div class="gm-card"><div class="section-title">Live Leaderboard</div><div id="gmLeaderboard"></div></div>
      <div class="gm-card"><div class="section-title">Custom Matchups</div><div id="gmMatchups"></div></div>
      <div class="gm-card"><div class="section-title">Round Controls</div><button class="secondary gm-action" id="gmBackSetup">Round Setup</button><button class="gm-action" id="gmFinish">Complete Round</button><div class="gm-muted">You can complete a round before all 18 holes are entered. Unplayed holes remain blank.</div></div>
    `;
    renderPlayerScoring();renderLeaderboard();renderMatchups();
    $("gmPrev").addEventListener("click",()=>changeHole(-1));
    $("gmNext").addEventListener("click",()=>changeHole(1));
    $("gmBackSetup").addEventListener("click",()=>{if(confirm("Return to setup? Your round will remain saved."))renderSetup();});
    $("gmFinish").addEventListener("click",finishRound);
  }

  function renderPlayerScoring() {
    const container=$("gmScoreCards");
    container.innerHTML=round.players.map(player=>{
      const s=getHoleScore(currentHole,player.id),t=playerTotals(player.id),open=expandedPlayerId===player.id;
      const score=Number(s.strokes)||0;
      return `<div class="gm-player ${open?"open":""}" data-player-card="${player.id}">
        <div class="gm-player-head" data-toggle-player="${player.id}">
          <div><h3>${escapeHTML(player.name)}</h3><div class="gm-muted">${player.handicap==null?"Handicap not set":"Handicap "+escapeHTML(player.handicap)}</div></div>
          <div class="gm-row"><div class="gm-player-total">${score||"—"}<div class="gm-small">${t.holesPlayed} holes · ${t.holesPlayed?relative(t.relative):"—"}</div></div><span>${open?"⌃":"⌄"}</span></div>
        </div>
        ${open?`<div class="gm-player-body">
          <div class="gm-muted">Total round: ${t.holesPlayed?t.strokes+" strokes · "+relative(t.relative):"No scores yet"}</div>
          <div class="gm-score-grid">${[1,2,3,4,5,6,7,8,9,10].map(n=>`<button type="button" class="${score===n?"selected":""}" data-stroke="${n}" data-player="${player.id}">${n}</button>`).join("")}</div>
          <label>11+ · Higher score</label><input type="number" min="11" max="30" step="1" placeholder="Enter 11 or higher" data-high-score="${player.id}" value="${score>=11?score:""}">
          <details class="gm-stats"><summary>More Stats (optional)</summary>
            <div class="gm-grid"><div><label>Putts</label><input type="number" min="0" max="20" data-metric="putts" data-player="${player.id}" value="${escapeHTML(s.putts)}" placeholder="—"></div>
            <div><label>Penalties</label><input type="number" min="0" max="20" data-metric="penalties" data-player="${player.id}" value="${escapeHTML(s.penalties)}"></div>
            <div><label>Fairway</label><select data-metric="fairway" data-player="${player.id}">${["N/A","Hit","Miss"].map(v=>`<option ${s.fairway===v?"selected":""}>${v}</option>`).join("")}</select></div>
            <div><label>Green in Regulation</label><select data-metric="gir" data-player="${player.id}"><option value="false" ${!s.gir?"selected":""}>No / Not recorded</option><option value="true" ${s.gir?"selected":""}>Yes</option></select></div></div>
          </details>
        </div>`:""}
      </div>`;
    }).join("");

    container.querySelectorAll("[data-toggle-player]").forEach(el=>el.addEventListener("click",()=>{
      expandedPlayerId=expandedPlayerId===el.dataset.togglePlayer?null:el.dataset.togglePlayer;
      renderPlayerScoring();
    }));
    container.querySelectorAll("[data-stroke]").forEach(btn=>btn.addEventListener("click",()=>{
      getHoleScore(currentHole,btn.dataset.player).strokes=Number(btn.dataset.stroke);
      saveDraft();refreshScoringPanels();
    }));
    container.querySelectorAll("[data-high-score]").forEach(input=>input.addEventListener("change",()=>{
      const v=input.value===""?null:Number(input.value);
      if(v!==null&&(!Number.isInteger(v)||v<11||v>30)){alert("Enter a whole-number score from 11 to 30.");return;}
      getHoleScore(currentHole,input.dataset.highScore).strokes=v;
      saveDraft();refreshScoringPanels();
    }));
    container.querySelectorAll("[data-metric]").forEach(input=>input.addEventListener("change",()=>{
      const s=getHoleScore(currentHole,input.dataset.player),key=input.dataset.metric;
      if(key==="gir")s.gir=input.value==="true";
      else if(key==="putts"||key==="penalties"){
        const v=input.value===""?0:Number(input.value);
        if(!Number.isInteger(v)||v<0||v>20){alert("Enter a whole number from 0 to 20.");return;}
        s[key]=input.value===""?"":v;
      } else s[key]=input.value;
      saveDraft();renderLeaderboard();renderMatchups();
    }));
  }

  function refreshScoringPanels() {
    renderPlayerScoring();renderLeaderboard();renderMatchups();
    $("gmSaveStatus").textContent="Saved automatically";
  }

  function changeHole(delta) {
    currentHole=Math.max(0,Math.min(17,currentHole+delta));
    saveDraft();renderScoring();
  }

  function renderLeaderboard() {
    const box=$("gmLeaderboard");if(!box)return;
    const standings=round.players.map(player=>({player,t:playerTotals(player.id)})).sort((a,b)=>{
      if(!a.t.holesPlayed)return 1;if(!b.t.holesPlayed)return -1;return a.t.relative-b.t.relative;
    });
    box.innerHTML=standings.map((x,i)=>`<div class="gm-leader"><div><strong>${i+1}. ${escapeHTML(x.player.name)}</strong><div class="gm-small">${x.t.holesPlayed} holes played · ${x.t.putts} putts · ${x.t.penalties} penalties</div></div><div style="text-align:right"><strong>${x.t.holesPlayed?x.t.strokes:"—"}</strong><div class="gm-small">${x.t.holesPlayed?relative(x.t.relative):"Not started"}</div></div></div>`).join("");
  }

  function agreementAllowance(a,hole) {
    if(!a.calculationEnabled || a.mode==="total") return 0;
    return Number(a["par"+hole.par])||0;
  }

  function matchupTotals(giver,receiver) {
    let gross=0,net=0,holes=0,strokesGiven=0;
    const agreements=round.agreements.filter(a=>a.giver===giver.id&&a.receiver===receiver.id&&a.calculationEnabled);
    round.holes.forEach((h,i)=>{
      const scores=round.scores[String(i)]||{};
      const g=scores[giver.id],r=scores[receiver.id];
      if(!g||!r||!(Number(g.strokes)>0)||!(Number(r.strokes)>0))return;
      const allowance=agreements.reduce((sum,a)=>sum+agreementAllowance(a,h),0);
      gross+=Number(receiver.strokes)-Number(g.strokes);
      net+=(Number(receiver.strokes)-allowance)-Number(g.strokes);
      strokesGiven+=allowance;holes++;
    });
    // A total-round allowance is deducted from the receiver's aggregate only
    // once the full 18-hole comparison is available; it is never spread
    // arbitrarily across individual holes.
    if(holes===18) {
      const totalAllowance=agreements.filter(a=>a.mode==="total").reduce((sum,a)=>sum+(Number(a.total)||0),0);
      net-=totalAllowance;
      strokesGiven+=totalAllowance;
    }
    return {gross,net,holes,strokesGiven};
  }

  function renderMatchups() {
    const box=$("gmMatchups");if(!box)return;
    const rows=[];
    round.agreements.filter(a=>a.calculationEnabled).forEach(a=>{
      const giver=round.players.find(p=>p.id===a.giver),receiver=round.players.find(p=>p.id===a.receiver);
      if(!giver||!receiver)return;
      const result=matchupTotals(giver,receiver);
      rows.push(`<div class="gm-agreement"><strong>${escapeHTML(giver.name)} gives ${escapeHTML(receiver.name)}</strong><div class="gm-muted">${result.holes} holes compared · ${result.strokesGiven} strokes allocated</div><div>${escapeHTML(receiver.name)} net comparison: ${result.holes?result.net:"—"}</div></div>`);
    });
    const notes=round.agreements.filter(a=>a.text).map(a=>`<div class="gm-agreement"><strong>Written agreement</strong><div class="gm-muted">${escapeHTML(a.text)}</div></div>`);
    box.innerHTML=rows.concat(notes).join("")||'<div class="gm-muted">No custom agreements for this round.</div>';
  }

  function finishRound() {
    if(!round||!confirm("Complete and save this round? You can still review its summary."))return;
    round.completed=true;round.completedAt=new Date().toISOString();round.updatedAt=round.completedAt;
    rounds=readStorage(STORAGE_KEY,[]);if(!Array.isArray(rounds))rounds=[];
    rounds.unshift(round);
    if(!writeStorage(STORAGE_KEY,rounds)){rounds.shift();round.completed=false;alert("Could not save the completed round.");return;}
    try{localStorage.removeItem(DRAFT_KEY);}catch(e){console.warn(e);}
    renderRoundSummary();
  }

  function renderRoundSummary() {
    const section=$("roundTracker");
    const standings=round.players.map(player=>({player,t:playerTotals(player.id)})).sort((a,b)=>a.t.relative-b.t.relative);
    section.innerHTML=`
      <h1>Round Summary</h1><div class="sub">${escapeHTML(round.date)} · ${escapeHTML(round.firstNine)} / ${escapeHTML(round.secondNine)}</div>
      <div class="gm-card"><div class="section-title">Final Gross Scores</div>${standings.map((x,i)=>`<div class="gm-leader"><div><strong>${i+1}. ${escapeHTML(x.player.name)}</strong><div class="gm-small">${x.t.holesPlayed} holes played</div></div><div style="text-align:right"><strong>${x.t.holesPlayed?x.t.strokes:"—"}</strong><div class="gm-small">${x.t.holesPlayed?relative(x.t.relative):"No score"}</div></div></div>`).join("")}</div>
      <div class="gm-card"><div class="section-title">Round Details</div><div class="gm-muted">Course: ${escapeHTML(round.course)}<br>Course order: ${escapeHTML(round.firstNine)} / ${escapeHTML(round.secondNine)}<br>Tee: ${escapeHTML(round.tee)}<br>Holes completed: ${round.holes.filter((h,i)=>holeIsComplete(i)).length} / 18</div></div>
      <div class="gm-card"><div class="section-title">Custom Agreements</div>${round.agreements.map(a=>`<div class="gm-agreement">${a.text?`<div>${escapeHTML(a.text)}</div>`:""}${a.calculationEnabled?`<div class="gm-muted">${escapeHTML(round.players.find(p=>p.id===a.giver)?.name||"")} → ${escapeHTML(round.players.find(p=>p.id===a.receiver)?.name||"")} · ${a.mode==="total"?a.total+" total strokes":`Par 3: ${a.par3}, Par 4: ${a.par4}, Par 5: ${a.par5}`}</div>`:""}</div>`).join("")||'<div class="gm-muted">None</div>'}</div>
      <button class="gm-action" id="gmNewRound">Start Another Round</button><button class="secondary gm-action" id="gmSetupAgain">Back to Round Setup</button>`;
    $("gmNewRound").addEventListener("click",renderSetup);$("gmSetupAgain").addEventListener("click",renderSetup);
    window.scrollTo(0,0);
  }

  function renderPreviousRounds() {
    const box=$("gmPrevious");if(!box)return;
    rounds=readStorage(STORAGE_KEY,[]);if(!Array.isArray(rounds))rounds=[];
    if(!rounds.length){box.innerHTML='<div class="gm-muted">No completed rounds saved yet.</div>';return;}
    box.innerHTML=rounds.slice(0,15).map((r,i)=>{
      const players=(r.players||[]).map(p=>{
        let strokes=0,holes=0;
        (r.holes||[]).forEach((h,hi)=>{const s=r.scores?.[String(hi)]?.[p.id];if(s&&Number(s.strokes)>0){strokes+=Number(s.strokes);holes++;}});
        return `${escapeHTML(p.name)}: ${holes?strokes:"—"}`;
      });
      return `<div class="gm-agreement"><strong>${escapeHTML(r.date)}</strong><div class="gm-muted">${escapeHTML(r.firstNine)} / ${escapeHTML(r.secondNine)} · ${escapeHTML(r.tee)} Tee</div><div class="gm-small">${players.join(" · ")}</div><button class="secondary gm-action" data-view-round="${i}">View Summary</button></div>`;
    }).join("");
    box.querySelectorAll("[data-view-round]").forEach(btn=>btn.addEventListener("click",()=>{
      round=rounds[Number(btn.dataset.viewRound)];renderRoundSummary();
    }));
  }

  function initialize() {
    if(!injectScreen())return;
    rounds=readStorage(STORAGE_KEY,[]);if(!Array.isArray(rounds))rounds=[];
    window.GolfMateRoundTracker={course:COURSE,getAvailableSecondNines,buildScorecard};
    renderSetup();
  }

  initialize();
})();
