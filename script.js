(() => {
  const $ = (id) => document.getElementById(id);
  const views = ["homeView","trackView","quizView","resultView"];
  const state = { track:"bank", mode:"all", questions:[], index:0, answers:[], order:[], sourceTotal:0 };
  const letters = ["A","B","C","D","E","F","G","H"];

  // Excel funksiyalari uchun izohlar (javobdan keyin chiqadi)
  const notes = [
    [/(СРЗНАЧ|AVERAGE)\s*\(/i, "СРЗНАЧ (AVERAGE) — o‘rtacha qiymat. Oraliqdagi bo‘sh kataklar hisobga olinmaydi."],
    [/(СУММ|SUM)\s*\(/i, "СУММ (SUM) — sonlar yig‘indisi."],
    [/([МM][АA][КK][СC]|MAX)\s*\(/i, "МАКС (MAX) — eng katta qiymat."],
    [/(МИН|MIN)\s*\(/i, "МИН (MIN) — eng kichik qiymat."],
    [/(СЧ[ЕЁ]Т|COUNT)\s*\(/i, "СЧЁТ (COUNT) — son yozilgan kataklar soni."],
    [/(КОРЕНЬ|SQRT)\s*\(/i, "КОРЕНЬ (SQRT) — kvadrat ildiz."]
  ];
  function explain(q) {
    const own = q.izoh ? [q.izoh] : [];
    return own.concat(notes.filter(([re]) => re.test(q.question)).map(n => n[1]));
  }

  function show(view) {
    views.forEach(id => $(id).classList.toggle("active", id === view));
    window.scrollTo({top:0, behavior:"smooth"});
  }
  function shuffle(array) {
    const a = array.slice();
    for (let i=a.length-1;i>0;i--) { const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; }
    return a;
  }
  function currentBank() { return window.IAKT_QUESTIONS[state.track] || []; }
  function setTrack(track) {
    state.track = track;
    const isBank = track === "bank";
    $("trackTitle").textContent = isBank ? "Bank ishi" : "Iqtisodiyot, Soliq, Moliya, Menejment";
    $("trackSubtitle").textContent = isBank ? "Bank ishi yo‘nalishi uchun savollar to‘plami." : "Iqtisodiyot, Soliq, Moliya va Menejment yo‘nalishlari uchun savollar.";
    $("trackTotal").textContent = currentBank().length;
    show("trackView");
  }
  function prepareQuestion(q) {
    const pairs = q.options.map((text, i) => ({text, correct:i===q.correct}));
    const mixed = shuffle(pairs);
    return {izoh:q.izoh, question:q.question, options:mixed.map(x=>x.text), correct:mixed.findIndex(x=>x.correct)};
  }
  function start(mode) {
    state.mode = mode;
    const bank = currentBank();
    const selected = mode === "exam" ? shuffle(bank).slice(0, Math.min(50, bank.length)) : bank.slice();
    state.questions = selected.map(prepareQuestion);
    state.answers = Array(state.questions.length).fill(null);
    state.index = 0;
    $("modeLabel").textContent = mode === "exam" ? "Real imtihon • 50 savol" : "Umumiy savollar";
    show("quizView");
    render();
  }
  function answeredStats() {
    let right=0, wrong=0, skipped=0;
    state.answers.forEach((a,i) => { if(a===null) skipped++; else if(a===state.questions[i].correct) right++; else wrong++; });
    return {right,wrong,skipped,done:right+wrong};
  }
  function render() {
    const q = state.questions[state.index];
    if (!q) return;
    const total = state.questions.length;
    const answer = state.answers[state.index];
    $("questionNumber").textContent = `SAVOL ${String(state.index+1).padStart(2,"0")}`;
    $("questionText").textContent = q.question;
    $("progressText").textContent = `Savol ${state.index+1} / ${total}`;
    $("progressPercent").textContent = `${Math.round((state.index+1)/total*100)}%`;
    $("progressBar").style.width = `${(state.index+1)/total*100}%`;
    $("answeredTag").textContent = answer===null ? "" : (answer===q.correct ? "✓ Javob to‘g‘ri" : "✕ Javob xato");
    const options = $("options"); options.innerHTML = "";
    q.options.forEach((option,i) => {
      const btn=document.createElement("button"); btn.className="option";
      if(answer!==null) {
        btn.disabled=true;
        if(i===q.correct) btn.classList.add("correct");
        else if(i===answer) btn.classList.add("incorrect");
      }
      const letter=document.createElement("span"); letter.className="option-letter"; letter.textContent=letters[i]||String(i+1);
      const txt=document.createElement("span"); txt.textContent=option;
      btn.append(letter,txt); btn.addEventListener("click",()=>choose(i)); options.appendChild(btn);
    });
    const feedback=$("feedback"); feedback.className="feedback"; feedback.textContent="";
    if(answer!==null) {
      if(answer===q.correct) { feedback.classList.add("good"); feedback.textContent="To‘g‘ri! Javobingiz qabul qilindi."; }
      else { feedback.classList.add("bad"); feedback.textContent=`Xato. To‘g‘ri javob: ${letters[q.correct]||q.correct+1}. ${q.options[q.correct]}`; }
    }
    const izoh = answer===null ? [] : explain(q);
    if(izoh.length) feedback.textContent += "\n\nIzoh: " + izoh.join("\n");
    feedback.style.whiteSpace = "pre-line";
    $("prevQuestion").disabled=state.index===0;
    $("nextQuestion").textContent=state.index===total-1 ? (state.mode==="exam" ? "Natijani ko‘rish →" : "Yakunlash →") : "Keyingi savol →";
    const stats=answeredStats();
    $("mapCounter").textContent=`${stats.done}/${total}`;
    renderMap();
  }
  function choose(i) {
    if(state.answers[state.index]!==null) return;
    state.answers[state.index]=i;
    render();
  }
  function renderMap() {
    const map=$("questionMap"); map.innerHTML="";
    state.answers.forEach((answer,i)=>{
      const b=document.createElement("button"); b.className="map-number"; b.textContent=i+1;
      if(answer!==null) b.classList.add(answer===state.questions[i].correct?"done":"wrong");
      if(i===state.index) b.classList.add("current");
      b.title=`${i+1}-savol`;
      b.addEventListener("click",()=>{state.index=i;render();});
      map.appendChild(b);
    });
  }
  function finish() {
    const s=answeredStats();
    $("finalScore").textContent=`${s.right} / ${state.questions.length}`;
    $("rightCount").textContent=s.right; $("wrongCount").textContent=s.wrong; $("skipCount").textContent=s.skipped;
    $("resultMessage").textContent=s.right===state.questions.length ? "Ajoyib! Barcha savollarga to‘g‘ri javob berdingiz." : `Siz savollarning ${Math.round(s.right/state.questions.length*100)} foiziga to‘g‘ri javob berdingiz.`;
    show("resultView");
  }
  function next() {
    if(state.index<state.questions.length-1){state.index++;render();}
    else if(state.mode==="exam") finish();
    else { const s=answeredStats(); $("finalScore").textContent=`${s.right} / ${state.questions.length}`; $("rightCount").textContent=s.right; $("wrongCount").textContent=s.wrong; $("skipCount").textContent=s.skipped; $("resultMessage").textContent="Umumiy savollar bo‘limi yakunlandi."; show("resultView"); }
  }
  document.querySelectorAll("[data-track]").forEach(b=>b.addEventListener("click",()=>setTrack(b.dataset.track)));
  $("brandHome").addEventListener("click",e=>{e.preventDefault();show("homeView");});
  $("backHome").addEventListener("click",()=>show("homeView"));
  $("backTrack").addEventListener("click",()=>show("trackView"));
  $("allMode").addEventListener("click",()=>start("all"));
  $("examMode").addEventListener("click",()=>start("exam"));
  $("prevQuestion").addEventListener("click",()=>{if(state.index>0){state.index--;render();}});
  $("nextQuestion").addEventListener("click",next);
  $("quitQuiz").addEventListener("click",()=>show("trackView"));
  $("resultHome").addEventListener("click",()=>show("homeView"));
  $("retryExam").addEventListener("click",()=>start(state.mode));
  $("bankCount").textContent=`${window.IAKT_QUESTIONS.bank.length} ta savol`;
  $("econCount").textContent=`${window.IAKT_QUESTIONS.economy.length} ta savol`;
})();
