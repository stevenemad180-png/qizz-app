export default class Question {
  constructor(quiz, container, onQuizEnd) {
    this.quiz = quiz;
    this.container = container;
    this.onQuizEnd = onQuizEnd;

    this.questionData = quiz.getCurrentQuestion();
    this.index = quiz.currentQuestionIndex;

    // decode
    this.question = this.decodeHtml(this.questionData?.question || "");
    this.correctAnswer = this.decodeHtml(this.questionData?.correct_answer || "");
    this.category = this.decodeHtml(this.questionData?.category || "");

    this.wrongAnswers = (this.questionData?.incorrect_answers || []).map((a) =>
      this.decodeHtml(a)
    );

    this.allAnswers = this.shuffleAnswers();

    this.answered = false;
    this.timerInterval = null;

    this.timeRemaining = 15;

    this.keyHandler = this.handleKeydown.bind(this);

    // sounds
    this.sounds = {
      correct: new Audio("https://assets.mixkit.co/sfx/preview/mixkit-arcade-bonus-alert-767.mp3"),
      wrong: new Audio("https://assets.mixkit.co/sfx/preview/mixkit-wrong-answer-fail-notification-946.mp3"),
      timeout: new Audio("https://assets.mixkit.co/sfx/preview/mixkit-retro-arcade-lose-2027.mp3"),
      click: new Audio("https://assets.mixkit.co/sfx/preview/mixkit-select-click-1109.mp3"),
    };
    Object.values(this.sounds).forEach((a) => {
      a.preload = "auto";
      a.volume = 0.55;
    });
  }

  decodeHtml(html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    return doc.documentElement.textContent || "";
  }

  shuffleAnswers() {
    const answers = [this.correctAnswer, ...this.wrongAnswers];

    // Fisher-Yates shuffle
    for (let i = answers.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [answers[i], answers[j]] = [answers[j], answers[i]];
    }

    return answers;
  }

  getProgress() {
    const p = ((this.index + 1) / this.quiz.numberOfQuestions) * 100;
    return Math.round(p);
  }

  displayQuestion() {
    this.container.innerHTML = "";

    const progress = this.getProgress();
    const questionNumber = this.index + 1;

    const answersHTML = this.allAnswers
      .map((ans, idx) => {
        const keyNum = String(idx + 1);
        return `
          <button class="answer-btn" data-answer="${escapeAttr(ans)}" data-key="${keyNum}">
            <span class="answer-key">${keyNum}</span>
            <span class="answer-text">${escapeHtml(ans)}</span>
          </button>
        `;
      })
      .join("");

    const diff = this.quiz.difficulty || "easy";

    this.container.innerHTML = `
      <div class="game-card question-card">
        <div class="xp-bar-container">
          <div class="xp-bar-header">
            <span class="xp-label"><i class="fa-solid fa-bolt"></i> Progress</span>
            <span class="xp-value">Question ${questionNumber}/${this.quiz.numberOfQuestions}</span>
          </div>
          <div class="xp-bar">
            <div class="xp-bar-fill" style="width:${progress}%"></div>
          </div>
        </div>

        <div class="stats-row">
          <div class="stat-badge category">
            <i class="fa-solid fa-bookmark"></i>
            <span>${escapeHtml(this.category)}</span>
          </div>

          <div class="stat-badge difficulty ${escapeAttr(diff)}">
            <i class="fa-solid fa-gauge-high"></i>
            <span>${escapeHtml(diff)}</span>
          </div>

          <div class="stat-badge timer" id="timerBadge">
            <i class="fa-solid fa-stopwatch"></i>
            <span class="timer-value" id="timerValue">${this.timeRemaining}</span>s
          </div>

          <div class="stat-badge counter">
            <i class="fa-solid fa-gamepad"></i>
            <span>${questionNumber}/${this.quiz.numberOfQuestions}</span>
          </div>
        </div>

        <h2 class="question-text">${escapeHtml(this.question)}</h2>

        <div class="answers-grid">
          ${answersHTML}
        </div>

        <p class="keyboard-hint">
          <i class="fa-regular fa-keyboard"></i> Press 1-${this.allAnswers.length} to select
        </p>

        <div class="score-panel">
          <div class="score-item">
            <div class="score-item-label">Score</div>
            <div class="score-item-value" id="scoreValue">${this.quiz.score}</div>
          </div>
        </div>
      </div>
    `;

    this.addEventListeners();
    this.startTimer();
  }

  addEventListeners() {
    const buttons = this.container.querySelectorAll(".answer-btn");
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        this.playSound("click");
        this.checkAnswer(btn);
      });
    });

    window.addEventListener("keydown", this.keyHandler);
  }

  removeEventListeners() {
    window.removeEventListener("keydown", this.keyHandler);
  }

  handleKeydown(e) {
    if (this.answered) return;

    // لو بتكتب في input
    const tag = document.activeElement?.tagName?.toLowerCase();
    if (tag === "input" || tag === "textarea") return;

    const validKeys = ["1", "2", "3", "4"];
    if (!validKeys.includes(e.key)) return;

    const btn = this.container.querySelector(`.answer-btn[data-key="${e.key}"]`);
    if (btn) {
      this.playSound("click");
      btn.click();
    }
  }

  startTimer() {
    const timerValueEl = this.container.querySelector("#timerValue");
    const timerBadgeEl = this.container.querySelector("#timerBadge");

    this.stopTimer();

    this.timerInterval = setInterval(() => {
      this.timeRemaining -= 1;

      if (timerValueEl) timerValueEl.textContent = String(this.timeRemaining);

      if (timerBadgeEl) {
        if (this.timeRemaining <= 3) timerBadgeEl.classList.add("warning");
        else timerBadgeEl.classList.remove("warning");
      }

      if (this.timeRemaining <= 0) {
        this.stopTimer();
        this.handleTimeUp();
      }
    }, 1000);
  }

  stopTimer() {
    if (this.timerInterval) clearInterval(this.timerInterval);
    this.timerInterval = null;
  }

  handleTimeUp() {
    if (this.answered) return;

    this.answered = true;
    this.removeEventListeners();

    this.playSound("timeout");

    this.highlightCorrectAnswer();

    const card = this.container.querySelector(".question-card");
    if (card) {
      const msg = document.createElement("div");
      msg.className = "time-up-message";
      msg.innerHTML = `<i class="fa-solid fa-clock"></i> TIME'S UP!`;
      card.appendChild(msg);
    }

    this.animateQuestion(350);
  }

  checkAnswer(choiceElement) {
    if (this.answered) return;

    this.answered = true;
    this.stopTimer();
    this.removeEventListeners();

    const selected = choiceElement.getAttribute("data-answer") || "";
    const isCorrect =
      selected.trim().toLowerCase() === this.correctAnswer.trim().toLowerCase();

    // disable all
    const buttons = this.container.querySelectorAll(".answer-btn");
    buttons.forEach((btn) => btn.classList.add("disabled"));

    if (isCorrect) {
      choiceElement.classList.add("correct");
      this.quiz.incrementScore();
      this.playSound("correct");
    } else {
      choiceElement.classList.add("wrong");
      this.highlightCorrectAnswer();
      this.playSound("wrong");
    }

    const scoreValueEl = this.container.querySelector("#scoreValue");
    if (scoreValueEl) scoreValueEl.textContent = String(this.quiz.score);

    this.animateQuestion(350);
  }

  highlightCorrectAnswer() {
    const buttons = this.container.querySelectorAll(".answer-btn");
    buttons.forEach((btn) => {
      const ans = btn.getAttribute("data-answer") || "";
      if (ans.trim().toLowerCase() === this.correctAnswer.trim().toLowerCase()) {
        btn.classList.add("correct-reveal");
      }
    });
  }

  getNextQuestion() {
    const hasMore = this.quiz.nextQuestion();

    if (hasMore) {
      const next = new Question(this.quiz, this.container, this.onQuizEnd);
      next.displayQuestion();
      return;
    }

    // end quiz
    const html = this.quiz.endQuiz();
    this.container.innerHTML = html;

    const playAgainBtn = document.getElementById("playAgainBtn");
    playAgainBtn?.addEventListener("click", () => this.onQuizEnd?.());
  }

  animateQuestion(duration) {
    setTimeout(() => {
      const card = this.container.querySelector(".question-card");
      card?.classList.add("exit");

      setTimeout(() => {
        this.getNextQuestion();
      }, duration);
    }, 900); // delay before leaving (feedback time)
  }

  playSound(name) {
    const a = this.sounds[name];
    if (!a) return;
    try {
      a.currentTime = 0;
      a.play();
    } catch {
      // ignore autoplay restriction errors
    }
  }
}

function escapeHtml(str = "") {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttr(str = "") {
  return escapeHtml(str).replaceAll("`", "&#096;");
}
