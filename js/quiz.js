export default class Quiz {
  constructor(category, difficulty, numberOfQuestions, playerName) {
    this.category = category || ""; // category id or ""
    this.difficulty = difficulty || "easy";
    this.numberOfQuestions = Number(numberOfQuestions) || 10;
    this.playerName = (playerName || "Player").trim() || "Player";

    this.score = 0;
    this.questions = [];
    this.currentQuestionIndex = 0;
  }

  buildApiUrl() {
    const base = "https://opentdb.com/api.php";
    const params = new URLSearchParams();

    params.set("amount", String(this.numberOfQuestions));
    if (this.difficulty) params.set("difficulty", this.difficulty);
    if (this.category) params.set("category", this.category);



    return `${base}?${params.toString()}`;
  }

  async getQuestions() {
    const url = this.buildApiUrl();
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Failed to fetch questions: HTTP ${response.status}`);
    }

    const data = await response.json();

    if (data.response_code !== 0) {
      throw new Error(`OpenTDB response_code=${data.response_code}`);
    }

    this.questions = data.results || [];
    this.currentQuestionIndex = 0;

    return this.questions;
  }

  incrementScore() {
    this.score += 1;
  }

  getCurrentQuestion() {
    if (!this.questions || this.currentQuestionIndex < 0) return null;
    return this.questions[this.currentQuestionIndex] ?? null;
  }

  nextQuestion() {
    this.currentQuestionIndex += 1;
    return this.currentQuestionIndex < this.questions.length;
  }

  isComplete() {
    return this.currentQuestionIndex >= this.questions.length;
  }

  getScorePercentage() {
    if (!this.numberOfQuestions) return 0;
    return Math.round((this.score / this.numberOfQuestions) * 100);
  }

  getHighScores() {
    try {
      const raw = localStorage.getItem("quizHighScores");
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  isHighScore() {
    const saved = this.getHighScores();
    const currentPercent = this.getScorePercentage();

    if (saved.length < 10) return true;

    // أقل واحد في التوب 10
    const lowest = saved[saved.length - 1];
    return currentPercent > (lowest?.percentage ?? 0);
  }

  saveHighScore() {
    const scores = this.getHighScores();
    const percentage = this.getScorePercentage();

    const newScore = {
      name: this.playerName,
      score: this.score,
      total: this.numberOfQuestions,
      percentage,
      difficulty: this.difficulty,
      date: new Date().toISOString(),
    };

    scores.push(newScore);

    scores.sort((a, b) => (b.percentage - a.percentage) || (b.score - a.score));
    const top10 = scores.slice(0, 10);

    localStorage.setItem("quizHighScores", JSON.stringify(top10));
  }

  endQuiz() {
    const percentage = this.getScorePercentage();
    const high = this.isHighScore();

    if (high) this.saveHighScore();

    const highScores = this.getHighScores().slice(0, 3);

    const medals = ["gold", "silver", "bronze"];
    const leaderboardHtml = highScores.length
      ? `
        <div class="leaderboard">
          <h4 class="leaderboard-title">
            <i class="fa-solid fa-trophy"></i> Leaderboard
          </h4>
          <ul class="leaderboard-list">
            ${highScores
              .map(
                (x, i) => `
              <li class="leaderboard-item ${medals[i] || ""}">
                <span class="leaderboard-rank">#${i + 1}</span>
                <span class="leaderboard-name">${escapeHtml(x.name)}</span>
                <span class="leaderboard-score">${x.percentage}%</span>
              </li>
            `
              )
              .join("")}
          </ul>
        </div>
      `
      : "";

    return `
      <div class="game-card results-card">
        <h2 class="results-title">Quiz Complete!</h2>
        <p class="results-score-display">${this.score}/${this.numberOfQuestions}</p>
        <p class="results-percentage">${percentage}% Accuracy</p>

        ${
          high
            ? `<div class="new-record-badge">
                 <i class="fa-solid fa-star"></i> New High Score!
               </div>`
            : ""
        }

        ${leaderboardHtml}

        <div class="action-buttons">
          <button class="btn-restart" id="playAgainBtn">
            <i class="fa-solid fa-rotate-right"></i> Play Again
          </button>
        </div>
      </div>
    `;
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
