/* ═══ Game Engine ═══ */
const $=id=>document.getElementById(id);
let state={score:0,current:0,streak:0,maxStreak:0,correct:0,wrong:0,times:[],questions:[],timer:null,timeLeft:30,difficulty:2,category:'all',name:'عبقري',catStats:{}};
const TOTAL_Q=10,TIME_PER_Q=30;

/* ═══ Particles ═══ */
(function initParticles(){
const c=$('particleCanvas'),ctx=c.getContext('2d');
let ps=[];const resize=()=>{c.width=innerWidth;c.height=innerHeight};
resize();addEventListener('resize',resize);
for(let i=0;i<60;i++)ps.push({x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:Math.random()*2+1,dx:(Math.random()-.5)*.5,dy:(Math.random()-.5)*.5,a:Math.random()*.5+.1});
(function draw(){ctx.clearRect(0,0,c.width,c.height);ps.forEach(p=>{p.x+=p.dx;p.y+=p.dy;if(p.x<0||p.x>c.width)p.dx*=-1;if(p.y<0||p.y>c.height)p.dy*=-1;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fillStyle=`rgba(168,85,247,${p.a})`;ctx.fill()});
ps.forEach((a,i)=>ps.slice(i+1).forEach(b=>{const d=Math.hypot(a.x-b.x,a.y-b.y);if(d<120){ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle=`rgba(99,102,241,${.15*(1-d/120)})`;ctx.stroke()}}));
requestAnimationFrame(draw)})()})();

/* ═══ Screen Navigation ═══ */
function showScreen(id){document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));$(id).classList.add('active')}

/* ═══ Welcome Screen Logic ═══ */
document.querySelectorAll('.category-btn').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.category-btn').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');state.category=b.dataset.category}));
$('difficultySlider').addEventListener('input',e=>{state.difficulty=+e.target.value;document.querySelectorAll('.difficulty-labels span').forEach(s=>s.classList.remove('active-diff'));document.querySelector(`.difficulty-labels span[data-level="${state.difficulty}"]`).classList.add('active-diff')});

/* ═══ Load Stats ═══ */
function loadStats(){const d=JSON.parse(localStorage.getItem('geniusGame')||'{"high":0,"played":0}');$('highScoreWelcome').textContent=d.high;$('gamesPlayed').textContent=d.played}
function saveStats(){const d=JSON.parse(localStorage.getItem('geniusGame')||'{"high":0,"played":0}');d.played++;if(state.score>d.high)d.high=state.score;localStorage.setItem('geniusGame',JSON.stringify(d))}
loadStats();

/* ═══ Start Game ═══ */
$('btnStart').addEventListener('click',()=>{
state.name=$('playerName').value.trim()||'عبقري';state.score=0;state.current=0;state.streak=0;state.maxStreak=0;state.correct=0;state.wrong=0;state.times=[];state.catStats={};
let qs=QUESTIONS.filter(q=>state.category==='all'||q.cat===state.category);
qs.sort(()=>Math.random()-.5);state.questions=qs.slice(0,TOTAL_Q);
$('totalQ').textContent=state.questions.length;
showScreen('screen-game');loadQuestion()});

/* ═══ Load Question (مع خلط الإجابات) ═══ */
function shuffleOpts(q){
    const correctText = q.opts[q.ans];
    const shuffled = [...q.opts];
    for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]]}
    return { opts: shuffled, correctIdx: shuffled.indexOf(correctText) };
}

function loadQuestion(){
if(state.current>=state.questions.length){startInteractive();return}
const q=state.questions[state.current];
const { opts: shuffledOpts, correctIdx } = shuffleOpts(q);
state.currentCorrectIdx = correctIdx;
$('currentQ').textContent=state.current+1;
$('questionText').textContent=q.q;
$('qCategoryBadge').textContent={math:'📐 رياضيات',logic:'🔮 منطق',science:'🔬 علوم',patterns:'🧩 أنماط',language:'📝 لغة'}[q.cat]||q.cat;
$('qDiffStars').textContent='⭐'.repeat(q.diff);
$('hintText').classList.add('hidden');$('hintText').textContent=q.hint;
$('currentScore').textContent=state.score;
$('streakText').textContent=`🔥 سلسلة: ${state.streak}`;
state.streak>=3?$('streakBar').classList.add('on-fire'):$('streakBar').classList.remove('on-fire');
const aa=$('answersArea');aa.innerHTML='';
shuffledOpts.forEach((o,i)=>{const b=document.createElement('button');b.className='answer-btn';b.textContent=o;b.addEventListener('click',()=>checkAnswer(i));aa.appendChild(b)});
startTimer()}

/* ═══ Timer ═══ */
function startTimer(){clearInterval(state.timer);state.timeLeft=TIME_PER_Q;updateTimerUI();
state.timer=setInterval(()=>{state.timeLeft--;updateTimerUI();if(state.timeLeft<=0){clearInterval(state.timer);timeUp()}},1000)}
function updateTimerUI(){
const pct=state.timeLeft/TIME_PER_Q;const circ=$('timerCircle');
circ.style.strokeDashoffset=163.36*(1-pct);
circ.classList.remove('warning','danger');
if(state.timeLeft<=10)circ.classList.add('danger');else if(state.timeLeft<=15)circ.classList.add('warning');
$('timerText').textContent=state.timeLeft}

/* ═══ Check Answer (يستخدم الفهرس المخلوط) ═══ */
function checkAnswer(idx){
clearInterval(state.timer);const q=state.questions[state.current];const btns=document.querySelectorAll('.answer-btn');
const correctIdx = state.currentCorrectIdx;
btns.forEach(b=>b.classList.add('disabled'));
const timeTaken=TIME_PER_Q-state.timeLeft;state.times.push(timeTaken);
if(!state.catStats[q.cat])state.catStats[q.cat]={c:0,t:0};state.catStats[q.cat].t++;
if(idx===correctIdx){
btns[idx].classList.add('correct');state.correct++;state.streak++;
if(state.streak>state.maxStreak)state.maxStreak=state.streak;
const bonus=Math.max(0,Math.floor(state.timeLeft*2));const streakBonus=state.streak>=3?state.streak*5:0;
state.score+=10+bonus+streakBonus;state.catStats[q.cat].c++;
showFeedback('✅ أحسنت!','#22c55e')}
else{btns[idx].classList.add('wrong');btns[correctIdx].classList.add('correct');state.streak=0;state.wrong++;showFeedback('❌ خطأ','#ef4444')}
$('currentScore').textContent=state.score;
setTimeout(()=>{state.current++;loadQuestion()},1200)}

function timeUp(){const btns=document.querySelectorAll('.answer-btn');btns.forEach(b=>b.classList.add('disabled'));
const q=state.questions[state.current];const correctIdx=state.currentCorrectIdx;
btns[correctIdx].classList.add('correct');state.wrong++;state.streak=0;state.times.push(TIME_PER_Q);
if(!state.catStats[q.cat])state.catStats[q.cat]={c:0,t:0};state.catStats[q.cat].t++;
showFeedback('⏰ انتهى الوقت!','#f59e0b');
setTimeout(()=>{state.current++;loadQuestion()},1200)}

/* ═══ Hint ═══ */
$('btnHint').addEventListener('click',()=>{$('hintText').classList.toggle('hidden');state.score=Math.max(0,state.score-3);$('currentScore').textContent=state.score});
$('btnSkip').addEventListener('click',()=>{clearInterval(state.timer);state.wrong++;state.streak=0;state.times.push(TIME_PER_Q);state.current++;loadQuestion()});

/* ═══ Feedback Overlay ═══ */
function showFeedback(txt,color){const d=document.createElement('div');d.className='feedback-overlay';d.innerHTML=`<span class="feedback-text" style="color:${color}">${txt}</span>`;document.body.appendChild(d);setTimeout(()=>d.remove(),900)}

/* ═══ Interactive Puzzles (مع خلط الترتيب) ═══ */
let interPuzzleIdx=0,interTimer=null,interTimeLeft=45,shuffledPuzzles=[];
function startInteractive(){
interPuzzleIdx=0;
// خلط الألغاز واختيار 3 عشوائية (نوع مختلف لكل لغز)
const byType={};
INTERACTIVE_PUZZLES.forEach(p=>{if(!byType[p.type])byType[p.type]=[];byType[p.type].push(p)});
const types=Object.keys(byType).sort(()=>Math.random()-.5);
shuffledPuzzles=[];
types.forEach(t=>{byType[t].sort(()=>Math.random()-.5);if(shuffledPuzzles.length<3)shuffledPuzzles.push(byType[t][0])});
while(shuffledPuzzles.length<3){const all=[...INTERACTIVE_PUZZLES].sort(()=>Math.random()-.5);shuffledPuzzles.push(all.find(p=>!shuffledPuzzles.includes(p))||all[0])}
showScreen('screen-interactive');
$('interactiveScore').textContent=state.score;loadInteractivePuzzle()}

function loadInteractivePuzzle(){
if(interPuzzleIdx>=shuffledPuzzles.length){endGame();return}
const p=shuffledPuzzles[interPuzzleIdx];const c=$('interactiveContainer');c.innerHTML='';
$('interactiveChallenge').textContent=`${interPuzzleIdx+1}/3`;
c.innerHTML=`<h3 class="interactive-title">${p.title}</h3><p class="interactive-instruction">${p.instruction}</p><div id="puzzleArea"></div>`;
if(p.type==='sort')buildSort(p);
else if(p.type==='memory')buildMemory(p);
else if(p.type==='pattern')buildPattern(p);
else if(p.type==='mathBuild')buildMathBuild(p);
interTimeLeft=45;startInteractiveTimer()}

function startInteractiveTimer(){clearInterval(interTimer);updateInterTimerUI();
interTimer=setInterval(()=>{interTimeLeft--;updateInterTimerUI();if(interTimeLeft<=0){clearInterval(interTimer);interPuzzleIdx++;loadInteractivePuzzle()}},1000)}
function updateInterTimerUI(){const pct=interTimeLeft/45;const circ=$('interactiveTimerCircle');
circ.style.strokeDashoffset=163.36*(1-pct);circ.classList.remove('warning','danger');
if(interTimeLeft<=10)circ.classList.add('danger');else if(interTimeLeft<=20)circ.classList.add('warning');
$('interactiveTimerText').textContent=interTimeLeft}

/* ═══ Sort Puzzle (Click-to-Swap) ═══ */
let sortSelected = null;

function buildSort(p){
const area=$('puzzleArea');area.className='sort-container';
const items=[...p.items].sort(()=>Math.random()-.5);

// Add instruction about click-to-swap
const tip = document.createElement('p');
tip.className='sort-tip';
tip.textContent='💡 انقر على عنصر ثم انقر على عنصر آخر لتبديل مواقعهما';
tip.style.cssText='color:var(--text-dim);font-size:.82rem;margin-bottom:8px;text-align:center;width:100%';
area.before(tip);
$('interactiveContainer').insertBefore(tip, area);

items.forEach((v)=>{
    const d=document.createElement('div');
    d.className='sort-item';
    d.dataset.val=v;

    // Number label
    const label = document.createElement('span');
    label.className='sort-label';
    label.textContent=v;

    // Left arrow (move left in visual = move right in array for RTL)
    const arrowL = document.createElement('button');
    arrowL.className='sort-arrow';
    arrowL.textContent='→';
    arrowL.title='حرّك لليمين';
    arrowL.addEventListener('click',(e)=>{e.stopPropagation();moveItem(d, 1, p, area)});

    // Right arrow (move right in visual = move left in array for RTL)
    const arrowR = document.createElement('button');
    arrowR.className='sort-arrow';
    arrowR.textContent='←';
    arrowR.title='حرّك لليسار';
    arrowR.addEventListener('click',(e)=>{e.stopPropagation();moveItem(d, -1, p, area)});

    d.appendChild(arrowR);
    d.appendChild(label);
    d.appendChild(arrowL);

    // Click-to-swap
    d.addEventListener('click',()=>{
        if(sortSelected && sortSelected!==d){
            // Swap them
            swapElements(sortSelected, d, area);
            sortSelected.classList.remove('sort-selected');
            sortSelected=null;
            checkSortAnswer(p);
        } else if(sortSelected===d){
            d.classList.remove('sort-selected');
            sortSelected=null;
        } else {
            if(sortSelected) sortSelected.classList.remove('sort-selected');
            sortSelected=d;
            d.classList.add('sort-selected');
        }
    });

    area.appendChild(d);
});

const btn=document.createElement('button');btn.className='btn-primary interactive-submit';btn.textContent='تحقق ✓';
btn.addEventListener('click',()=>checkSortAnswer(p,true));$('interactiveContainer').appendChild(btn)}

function swapElements(a, b, container){
    const allItems = [...container.children];
    const idxA = allItems.indexOf(a);
    const idxB = allItems.indexOf(b);
    // Animate swap
    a.style.transform='scale(0.85)';b.style.transform='scale(0.85)';
    setTimeout(()=>{
        if(idxA < idxB){ container.insertBefore(b, a); container.insertBefore(a, allItems[idxB]?allItems[idxB].nextSibling:null); }
        else { container.insertBefore(a, b); container.insertBefore(b, allItems[idxA]?allItems[idxA].nextSibling:null); }
        a.style.transform='';b.style.transform='';
    },150);
}

function moveItem(el, direction, p, container){
    const items=[...container.children];
    const idx=items.indexOf(el);
    const newIdx=idx+direction;
    if(newIdx<0||newIdx>=items.length)return;
    const other=items[newIdx];
    swapElements(el, other, container);
    setTimeout(()=>checkSortAnswer(p),200);
}

function checkSortAnswer(p,force=false){
const nodes=[...$('puzzleArea').querySelectorAll('.sort-item')];const current=nodes.map(n=>n.dataset.val);
if(JSON.stringify(current)===JSON.stringify(p.answer)){clearInterval(interTimer);
nodes.forEach(n=>{n.classList.add('sort-selected');n.style.borderColor='var(--success)';n.style.background='rgba(34,197,94,.15)'});
state.score+=p.points;$('interactiveScore').textContent=state.score;
showFeedback('🎉 ممتاز!','#22c55e');setTimeout(()=>{interPuzzleIdx++;loadInteractivePuzzle()},1200)}
else if(force){showFeedback('حاول مرة أخرى','#f59e0b')}}

/* ═══ Memory Puzzle ═══ */
function buildMemory(p){
const area=$('puzzleArea');area.className='memory-grid';area.style.gridTemplateColumns='repeat(4,70px)';
const cards=[...p.pairs,...p.pairs].sort(()=>Math.random()-.5);let flipped=[],matched=0;
cards.forEach((v,i)=>{const d=document.createElement('div');d.className='memory-cell';d.dataset.val=v;d.dataset.idx=i;
d.innerHTML=`<span class="cell-content">${v}</span>`;
d.addEventListener('click',()=>{if(d.classList.contains('flipped')||d.classList.contains('matched')||flipped.length>=2)return;
d.classList.add('flipped');flipped.push(d);
if(flipped.length===2){if(flipped[0].dataset.val===flipped[1].dataset.val){
flipped.forEach(f=>f.classList.add('matched'));matched++;flipped=[];
if(matched===p.pairs.length){clearInterval(interTimer);state.score+=p.points;$('interactiveScore').textContent=state.score;
showFeedback('🧠 ذاكرة حديدية!','#22c55e');setTimeout(()=>{interPuzzleIdx++;loadInteractivePuzzle()},1200)}}
else{setTimeout(()=>{flipped.forEach(f=>f.classList.remove('flipped'));flipped=[]},800)}}});
area.appendChild(d)})}

/* ═══ Pattern Puzzle ═══ */
function buildPattern(p){
const area=$('puzzleArea');area.innerHTML='';
const disp=document.createElement('div');disp.className='pattern-display';
p.sequence.forEach(s=>{const d=document.createElement('div');d.className='pattern-slot'+(s==='?'?' target':'');d.textContent=s==='?'?'?':s;if(s!=='?')d.classList.add('filled');disp.appendChild(d)});
area.appendChild(disp);
const ch=document.createElement('div');ch.className='pattern-choices';
p.choices.forEach(c=>{const b=document.createElement('div');b.className='pattern-choice';b.textContent=c;
b.addEventListener('click',()=>{const target=area.querySelector('.target');
if(c===p.answer){target.textContent=c;target.classList.remove('target');target.classList.add('filled');clearInterval(interTimer);
state.score+=p.points;$('interactiveScore').textContent=state.score;
showFeedback('✨ صحيح!','#22c55e');setTimeout(()=>{interPuzzleIdx++;loadInteractivePuzzle()},1200)}
else{b.style.opacity='.3';b.style.pointerEvents='none';showFeedback('❌ حاول غيره','#ef4444')}});
ch.appendChild(b)});area.appendChild(ch)}

/* ═══ Math Build Puzzle ═══ */
function buildMathBuild(p){
const area=$('puzzleArea');area.innerHTML='';
const eq=document.createElement('div');eq.className='math-equation';
const parts=p.equation.split('?');
eq.innerHTML=`<span>${parts[0]}</span><span class="math-blank" id="mathBlank">?</span><span>${parts[1]}</span>`;
area.appendChild(eq);
const ch=document.createElement('div');ch.className='number-pad';
p.choices.forEach(c=>{const b=document.createElement('button');b.className='num-btn';b.textContent=c;
b.addEventListener('click',()=>{$('mathBlank').textContent=c;
if(c===p.answer){$('mathBlank').classList.add('filled');clearInterval(interTimer);
state.score+=p.points;$('interactiveScore').textContent=state.score;
showFeedback('🎯 عبقري!','#22c55e');setTimeout(()=>{interPuzzleIdx++;loadInteractivePuzzle()},1200)}
else{$('mathBlank').textContent='?';b.style.opacity='.3';b.style.pointerEvents='none';showFeedback('❌','#ef4444')}});
ch.appendChild(b)});area.appendChild(ch)}

/* ═══ End Game ═══ */
function endGame(){
clearInterval(state.timer);clearInterval(interTimer);saveStats();loadStats();showScreen('screen-result');
const maxScore=(state.questions.length*10+TIME_PER_Q*2*state.questions.length)+INTERACTIVE_PUZZLES.slice(0,3).reduce((s,p)=>s+p.points,0);
const pct=Math.min(state.score/Math.max(maxScore,1),1);
$('finalScore').textContent=state.score;$('resultName').textContent=`أحسنت يا ${state.name}`;
$('correctCount').textContent=state.correct;$('wrongCount').textContent=state.wrong;
const avg=state.times.length?Math.round(state.times.reduce((a,b)=>a+b,0)/state.times.length):0;
$('avgTime').textContent=avg;$('maxStreak').textContent=state.maxStreak;
if(pct>=.8){$('resultTitle').textContent='عبقري حقيقي! 🏆';$('badgeIcon').textContent='🏆'}
else if(pct>=.5){$('resultTitle').textContent='أداء جيد جداً! ⭐';$('badgeIcon').textContent='⭐'}
else{$('resultTitle').textContent='يمكنك أن تفعل أفضل! 💪';$('badgeIcon').textContent='💪'}
setTimeout(()=>{const fill=$('scoreFill');if(fill)fill.style.strokeDashoffset=339.29*(1-pct)},300);
buildPerfBars();launchConfetti()}

function buildPerfBars(){
const cats={math:'رياضيات',logic:'منطق',science:'علوم',patterns:'أنماط',language:'لغة'};
const cont=$('perfBars');cont.innerHTML='';
const colors={math:'#a855f7',logic:'#6366f1',science:'#06b6d4',patterns:'#f59e0b',language:'#22c55e'};
Object.keys(cats).forEach(k=>{const s=state.catStats[k];if(!s||!s.t)return;
const pct=Math.round((s.c/s.t)*100);
const row=document.createElement('div');row.className='perf-row';
row.innerHTML=`<span class="perf-label">${cats[k]}</span><div class="perf-track"><div class="perf-bar" style="background:${colors[k]}"></div></div><span class="perf-value">${pct}%</span>`;
cont.appendChild(row);setTimeout(()=>row.querySelector('.perf-bar').style.width=pct+'%',400)})}

/* ═══ Confetti ═══ */
function launchConfetti(){
const c=$('confettiCanvas'),ctx=c.getContext('2d');c.width=innerWidth;c.height=innerHeight;
const ps=[];const colors=['#a855f7','#6366f1','#06b6d4','#22c55e','#f59e0b','#ef4444'];
for(let i=0;i<120;i++)ps.push({x:Math.random()*c.width,y:-20-Math.random()*200,r:Math.random()*6+3,
color:colors[Math.floor(Math.random()*colors.length)],dx:(Math.random()-.5)*4,dy:Math.random()*3+2,rot:Math.random()*360,dr:Math.random()*6-3});
let frames=0;(function draw(){if(frames++>180){ctx.clearRect(0,0,c.width,c.height);return}
ctx.clearRect(0,0,c.width,c.height);ps.forEach(p=>{p.x+=p.dx;p.y+=p.dy;p.rot+=p.dr;p.dy+=.05;
ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot*Math.PI/180);ctx.fillStyle=p.color;ctx.fillRect(-p.r/2,-p.r/2,p.r,p.r*1.5);ctx.restore()});
requestAnimationFrame(draw)})()}

/* ═══ Replay ═══ */
$('btnReplay').addEventListener('click',()=>{showScreen('screen-welcome')});
$('btnHome').addEventListener('click',()=>{showScreen('screen-welcome')});
