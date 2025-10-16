// ===== Theme =====
(function(){
  const key = "ttt-theme";
  const saved = localStorage.getItem(key);
  if (saved === "light"){ document.documentElement.classList.add("light"); document.getElementById("themeBtn").textContent = "🌚"; }
  document.getElementById("themeBtn").addEventListener("click", ()=>{
    const r = document.documentElement;
    r.classList.toggle("light");
    const light = r.classList.contains("light");
    document.getElementById("themeBtn").textContent = light ? "🌚" : "🌙";
    localStorage.setItem(key, light ? "light" : "dark");
  });
})();

// ===== Els =====
const boardEl = document.getElementById("board");
const cells = Array.from(document.querySelectorAll(".cell"));
const statusEl = document.getElementById("status");
const overlay = document.getElementById("overlay");
const overlayMsg = document.getElementById("overlayMsg");
const playAgainBtn = document.getElementById("playAgainBtn");

const form = document.getElementById("form");
const modeEl = document.getElementById("mode");
const playerMarkEl = document.getElementById("playerMark");
const aiLevelEl = document.getElementById("aiLevel");
const newRoundBtn = document.getElementById("newRoundBtn");
const resetScoreBtn = document.getElementById("resetScoreBtn");

const scoreXEl = document.getElementById("scoreX");
const scoreOEl = document.getElementById("scoreO");
const scoreDEl = document.getElementById("scoreD");

// ===== State =====
let board = Array(9).fill(null);
let current = "X";
let running = true;
let score = loadScore();
let winLine = null;

// ===== Utils =====
const WINS = [
  [0,1,2],[3,4,5],[6,7,8], // rows
  [0,3,6],[1,4,7],[2,5,8], // cols
  [0,4,8],[2,4,6]          // diags
];
function loadScore(){
  try { return JSON.parse(localStorage.getItem("ttt-score") || '{"X":0,"O":0,"D":0}'); }
  catch { return {X:0,O:0,D:0}; }
}
function saveScore(){ localStorage.setItem("ttt-score", JSON.stringify(score)); }
function setStatus(text){ statusEl.innerHTML = text; }
function emptyCells(b){ return b.map((v,i)=> v?null:i).filter(v=> v!==null); }
function clone(b){ return b.slice(); }
function checkWinner(b){
  for (const line of WINS){
    const [a,b2,c] = line;
    if (b[a] && b[a]===b[b2] && b[a]===b[c]) return {winner:b[a], line};
  }
  if (!b.includes(null)) return {winner:"D", line:null};
  return null;
}
function updateScoreUI(){
  scoreXEl.textContent = score.X;
  scoreOEl.textContent = score.O;
  scoreDEl.textContent = score.D;
}

// ===== Game flow =====
function startRound(){
  board.fill(null);
  winLine = null;
  running = true;
  cells.forEach(c => { c.textContent = ""; c.className = "cell"; c.classList.remove("disabled"); });
  overlay.classList.add("hidden");

  // First turn
  current = "X";
  const mode = modeEl.value;
  const playerMark = playerMarkEl.value; // "X" or "O"
  setStatus(`Turn: <b>${current}</b>`);
  if (mode === "ai" && playerMark === "O"){
    // AI starts as X
    setTimeout(aiMove, 250);
  }
}

function endRound(winner, line){
  running = false;
  if (winner === "D"){
    cells.forEach(c => c.classList.add("draw"));
    overlayMsg.textContent = "🤝 Draw!";
    score.D++; saveScore(); updateScoreUI();
  } else {
    // highlight line
    line.forEach(i => cells[i].classList.add("win"));
    overlayMsg.textContent = `🎉 ${winner} wins!`;
    score[winner]++; saveScore(); updateScoreUI();
  }
  overlay.classList.remove("hidden");
}

function humanMove(i){
  if (!running) return;
  if (board[i] !== null) return;

  board[i] = current;
  paintCell(i, current);

  const res = checkWinner(board);
  if (res){
    endRound(res.winner, res.line);
    return;
  }

  current = current === "X" ? "O" : "X";
  setStatus(`Turn: <b>${current}</b>`);

  if (modeEl.value === "ai"){
    const playerMark = playerMarkEl.value;
    if (current !== playerMark) {
      setTimeout(aiMove, 200);
    }
  }
}

function paintCell(i, mark){
  const c = cells[i];
  c.textContent = mark;
  c.classList.add(mark);
  c.classList.add("disabled");
}

// ===== AI =====
function aiMove(){
  if (!running) return;
  const aiMark = current;                     // AI is whoever's turn now
  const playerMark = aiMark === "X" ? "O" : "X";

  let move;
  if (aiLevelEl.value === "easy"){
    const empties = emptyCells(board);
    move = empties[Math.floor(Math.random()*empties.length)];
  } else {
    move = bestMove(board, aiMark, playerMark).index;
  }
  if (move == null) return;

  board[move] = aiMark;
  paintCell(move, aiMark);

  const res = checkWinner(board);
  if (res){
    endRound(res.winner, res.line);
    return;
  }
  current = current === "X" ? "O" : "X";
  setStatus(`Turn: <b>${current}</b>`);
}

// Minimax (perfect play)
function bestMove(b, ai, human){
  // Check terminal
  const terminal = checkWinner(b);
  if (terminal){
    if (terminal.winner === ai) return {score: +10};
    if (terminal.winner === human) return {score: -10};
    return {score: 0};
  }

  const moves = [];
  for (const i of emptyCells(b)){
    const newBoard = clone(b);
    newBoard[i] = ai;
    const score = minimax(newBoard, false, ai, human, -Infinity, +Infinity);
    moves.push({index:i, score});
  }
  // pick max score, tie-break with center/corners
  let best = moves[0];
  for (const m of moves){ if (m.score > best.score) best = m; }
  return best;
}

function minimax(b, isMax, ai, human, alpha, beta){
  const terminal = checkWinner(b);
  if (terminal){
    if (terminal.winner === ai) return +10;
    if (terminal.winner === human) return -10;
    return 0;
  }
  const free = emptyCells(b);
  if (isMax){
    let best = -Infinity;
    for (const i of free){
      b[i] = ai;
      const val = minimax(b, false, ai, human, alpha, beta);
      b[i] = null;
      best = Math.max(best, val);
      alpha = Math.max(alpha, val);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = +Infinity;
    for (const i of free){
      b[i] = human;
      const val = minimax(b, true, ai, human, alpha, beta);
      b[i] = null;
      best = Math.min(best, val);
      beta = Math.min(beta, val);
      if (beta <= alpha) break;
    }
    return best;
  }
}

// ===== Events =====
cells.forEach(btn => btn.addEventListener("click", e=>{
  const i = +e.currentTarget.dataset.i;
  humanMove(i);
}));

playAgainBtn.addEventListener("click", startRound);
newRoundBtn.addEventListener("click", e=>{ e.preventDefault(); startRound(); });
resetScoreBtn.addEventListener("click", ()=>{
  score = {X:0,O:0,D:0}; saveScore(); updateScoreUI(); startRound();
});
form.addEventListener("change", ()=>{
  // Mode or options changed → new round
  startRound();
});

// ===== Init =====
updateScoreUI();
startRound();
