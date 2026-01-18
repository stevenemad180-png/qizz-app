import Quiz from "./quiz.js";
import Question from "./question.js";

// DOM refs
const quizOptionsForm = document.getElementById("quizOptions");
const playerNameInput = document.getElementById("playerName");

const categoryInput =
  document.getElementById("categoryMenu") || document.querySelector('input[name="category"]');

const difficultyOptions =
  document.getElementById("difficultyOptions") || document.querySelector('input[name="difficulty"]');

const questionsNumber = document.getElementById("questionsNumber");
const startQuizBtn = document.getElementById("startQuiz");

// container ممكن يكون .questions-container أو #questionsContainer
const questionsContainer =
  document.querySelector(".questions-container") || document.getElementById("questionsContainer");

let currentQuiz = null;

function showLoading() {
  if (!questionsContainer) return;

  // overlay
  const overlay = document.createElement("div");
  overlay.className = "loading-overlay";
  overlay.innerHTML = `
    <div class="loading-spinner"></div>
    <p class="loading-text">Loading Questions...</p>
  `;
  document.body.appendChild(overlay);
}

function hideLoading() {
  document.querySelector(".loading-overlay")?.remove();
}

function showError(message) {
  if (!questionsContainer) return;

  questionsContainer.innerHTML = `
    <div class="game-card error-card">
      <div class="error-icon">
        <i class="fa-solid fa-triangle-exclamation"></i>
      </div>
      <h3 class="error-title">Oops! Something went wrong</h3>
      <p class="error-message">${escapeHtml(message)}</p>
      <button class="btn-play retry-btn" id="retryBtn">
        <i class="fa-solid fa-rotate-right"></i> Try Again
      </button>
    </div>
  `;

  document.getElementById("retryBtn")?.addEventListener("click", resetToStart);
}

function validateForm() {
  const value = Number(questionsNumber?.value);

  if (!questionsNumber?.value) {
    return { isValid: false, error: "Please enter number of questions." };
  }
  if (Number.isNaN(value) || value < 1) {
    return { isValid: false, error: "Minimum questions is 1." };
  }
  if (value > 50) {
    return { isValid: false, error: "Maximum questions is 50." };
  }
  return { isValid: true, error: null };
}

function showFormError(message) {
  if (!quizOptionsForm || !startQuizBtn) return;

  // remove old
  quizOptionsForm.querySelector(".form-error")?.remove();

  const div = document.createElement("div");
  div.className = "form-error";
  div.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> ${escapeHtml(message)}`;

  startQuizBtn.parentElement?.insertBefore(div, startQuizBtn);

  // fade out after 3s
  setTimeout(() => {
    div.classList.add("fade-out");
    setTimeout(() => div.remove(), 300);
  }, 3000);
}

function resetToStart() {
  if (questionsContainer) questionsContainer.innerHTML = "";
  quizOptionsForm?.classList.remove("hidden");
  currentQuiz = null;
}

async function startQuiz() {
  const { isValid, error } = validateForm();
  if (!isValid) {
    showFormError(error);
    return;
  }

  const playerName = (playerNameInput?.value || "").trim() || "Player";
  const category = (categoryInput?.value || "").trim(); // "" or "9"
  const difficulty = (difficultyOptions?.value || "easy").trim();
  const numberOfQuestions = Number(questionsNumber.value);

  currentQuiz = new Quiz(category, difficulty, numberOfQuestions, playerName);

  // hide form
  quizOptionsForm?.classList.add("hidden");

  showLoading();

  try {
    const questions = await currentQuiz.getQuestions();
    hideLoading();

    if (!questions || questions.length === 0) {
      showError("No questions found with these settings. Try different options.");
      return;
    }

    // first question
    const q = new Question(currentQuiz, questionsContainer, resetToStart);
    q.displayQuestion();
  } catch (err) {
    hideLoading();
    showError("Failed to load questions. Please try again.");
    console.error(err);
  }
}

// Events
startQuizBtn?.addEventListener("click", startQuiz);
questionsNumber?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") startQuiz();
});

function escapeHtml(str = "") {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
