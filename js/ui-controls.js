/**
 * @fileoverview UI Controls - Custom select dropdowns and number input handlers
 * Extracted from inline HTML for better organization
 */

function initCustomSelects() {
  document.querySelectorAll(".custom-select").forEach((select) => {
    const trigger = select.querySelector(".custom-select-trigger");
    const options = select.querySelectorAll(".custom-select-option");
    const hiddenInput = select.parentElement.querySelector('input[type="hidden"]');
    const textSpan = trigger?.querySelector(".custom-select-text");
    const iconSpan = trigger?.querySelector(".custom-select-icon");

    if (!trigger) return;

    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      document.querySelectorAll(".custom-select.open").forEach((s) => {
        if (s !== select) s.classList.remove("open");
      });
      select.classList.toggle("open");
    });

    options.forEach((option) => {
      option.addEventListener("click", () => {
        const value = option.dataset.value ?? "";
        const iconEl = option.querySelector("i");
        const icon = iconEl ? iconEl.outerHTML : "";
        const text = option.textContent.trim();

        select.dataset.value = value;
        if (hiddenInput) hiddenInput.value = value;
        if (textSpan) textSpan.textContent = text;
        if (iconSpan) iconSpan.innerHTML = icon;

        options.forEach((o) => o.classList.remove("selected"));
        option.classList.add("selected");
        select.classList.remove("open");
      });
    });
  });
}

function initNumberInputs() {
  document.querySelectorAll(".number-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const wrapper = btn.closest(".number-input-wrapper");
      const input = wrapper?.querySelector('input[type="number"]');
      if (!input) return;

      const min = parseInt(input.min) || 1;
      const max = parseInt(input.max) || 50;
      let value = parseInt(input.value) || min;

      if (btn.dataset.action === "increment" && value < max) {
        input.value = value + 1;
      } else if (btn.dataset.action === "decrement" && value > min) {
        input.value = value - 1;
      }
    });
  });
}

function initClickOutside() {
  document.addEventListener("click", () => {
    document.querySelectorAll(".custom-select.open").forEach((s) => s.classList.remove("open"));
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initCustomSelects();
  initNumberInputs();
  initClickOutside();
});
