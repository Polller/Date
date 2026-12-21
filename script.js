const choices = document.querySelector("#choices");
const noButton = document.querySelector("#no-button");
const yesButton = document.querySelector("#yes-button");
const hint = document.querySelector("#hint");
const questionStep = document.querySelector("#question-step");
const locationStep = document.querySelector("#location-step");
const dateStep = document.querySelector("#date-step");
const locationNext = document.querySelector("#location-next");
const backToQuestion = document.querySelector("#back-to-question");
const backToLocation = document.querySelector("#back-to-location");
const dateOptions = document.querySelectorAll('input[name="date-choice"]');
const datePicker = document.querySelector(".date-picker");
const confirmDate = document.querySelector("#confirm-date");
const dateConfirmation = document.querySelector("#date-confirmation");
const chosenDate = document.querySelector("#chosen-date");
const changeDate = document.querySelector("#change-date");
const dateSubmitError = document.querySelector("#date-submit-error");

let dodgeCount = 0;
let lastPointerPosition = null;

function dodgeNoButton(event) {
  const bounds = choices.getBoundingClientRect();
  const buttonBounds = noButton.getBoundingClientRect();
  const maxX = Math.max(0, bounds.width - buttonBounds.width);
  const maxY = Math.max(0, bounds.height - buttonBounds.height);
  const hasPointerPosition = event && Number.isFinite(event.clientX) && Number.isFinite(event.clientY);
  const pointerX = hasPointerPosition
    ? event.clientX - bounds.left
    : buttonBounds.left + buttonBounds.width / 2 - bounds.left;
  const pointerY = hasPointerPosition
    ? event.clientY - bounds.top
    : buttonBounds.top + buttonBounds.height / 2 - bounds.top;
  const movementX = hasPointerPosition && lastPointerPosition
    ? event.clientX - lastPointerPosition.x
    : 0;
  const movementY = hasPointerPosition && lastPointerPosition
    ? event.clientY - lastPointerPosition.y
    : 0;
  const movementLength = Math.hypot(movementX, movementY);
  const yesBounds = yesButton.getBoundingClientRect();
  let destination = null;
  let bestScore = -Infinity;

  for (let attempt = 0; attempt < 40; attempt += 1) {
    const x = Math.random() * maxX;
    const y = Math.random() * maxY;
    const noLeft = bounds.left + x;
    const noTop = bounds.top + y;
    const overlapsYes = noLeft < yesBounds.right + 8
      && noLeft + buttonBounds.width > yesBounds.left - 8
      && noTop < yesBounds.bottom + 5
      && noTop + buttonBounds.height > yesBounds.top - 5;
    const overlapsPreviousPosition = noLeft < buttonBounds.right + 8
      && noLeft + buttonBounds.width > buttonBounds.left - 8
      && noTop < buttonBounds.bottom + 5
      && noTop + buttonBounds.height > buttonBounds.top - 5;

    if (overlapsYes || overlapsPreviousPosition) continue;

    const horizontalGap = Math.max(x - pointerX, 0, pointerX - x - buttonBounds.width);
    const verticalGap = Math.max(y - pointerY, 0, pointerY - y - buttonBounds.height);
    const distance = Math.hypot(horizontalGap, verticalGap);
    const centerX = x + buttonBounds.width / 2;
    const centerY = y + buttonBounds.height / 2;
    const movementProjection = movementLength > 0
      ? ((centerX - pointerX) * movementX + (centerY - pointerY) * movementY) / movementLength
      : 0;
    const score = distance - movementProjection * 1.5;

    if (score > bestScore) {
      destination = { x, y };
      bestScore = score;
    }
  }

  if (destination) {
    noButton.style.left = `${destination.x}px`;
    noButton.style.top = `${destination.y}px`;
  }

  dodgeCount += 1;
  hint.textContent = dodgeCount > 2
    ? "Hehe, that little button really doesn't want to be caught!"
    : "Psst... one of these buttons is a little shy";
}

document.addEventListener("pointermove", (event) => {
  lastPointerPosition = { x: event.clientX, y: event.clientY };
}, true);

noButton.addEventListener("pointerenter", dodgeNoButton);
noButton.addEventListener("focus", dodgeNoButton);
noButton.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  dodgeNoButton();
});
noButton.addEventListener("click", dodgeNoButton);
window.addEventListener("resize", () => {
  noButton.style.left = "";
  noButton.style.top = "";
});

yesButton.addEventListener("click", () => {
  questionStep.hidden = true;
  locationStep.hidden = false;
  document.querySelector("#location-title").focus();
});

locationNext.addEventListener("click", () => {
  locationStep.hidden = true;
  dateStep.hidden = false;
  document.querySelector("#date-title").focus();
});

backToQuestion.addEventListener("click", () => {
  locationStep.hidden = true;
  questionStep.hidden = false;
  yesButton.focus();
});

backToLocation.addEventListener("click", () => {
  dateStep.hidden = true;
  locationStep.hidden = false;
  document.querySelector("#location-title").focus();
});

dateOptions.forEach((option) => {
  option.addEventListener("change", () => {
    confirmDate.disabled = false;
  });
});

let submittingDate = false;
const confirmDateLabel = confirmDate.innerHTML;

confirmDate.addEventListener("click", async () => {
  const selectedDate = document.querySelector('input[name="date-choice"]:checked');
  if (!selectedDate || submittingDate) return;

  submittingDate = true;
  confirmDate.disabled = true;
  confirmDate.textContent = "Sending your date...";
  dateSubmitError.hidden = true;

  try {
    const response = await fetch("/api/date-choice", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ selectedDate: selectedDate.value })
    });
    let result = null;
    try {
      result = await response.json();
    } catch (error) {
      result = null;
    }

    if (!response.ok) {
      throw new Error(result && result.error
        ? result.error
        : "We couldn't send your date. Please try again or tell him your choice.");
    }

    chosenDate.textContent = selectedDate.dataset.display;
    datePicker.hidden = true;
    confirmDate.closest(".step-actions").hidden = true;
    dateConfirmation.hidden = false;
    changeDate.hidden = false;
    document.querySelector("#date-confirmation-title").focus();
  } catch (error) {
    console.error("Unable to save the selected date.", error);
    dateSubmitError.textContent = error instanceof TypeError
      ? "We couldn't connect to the date page. Please try again or tell him your choice."
      : error.message;
    dateSubmitError.hidden = false;
  } finally {
    submittingDate = false;
    if (dateConfirmation.hidden) {
      confirmDate.disabled = false;
      confirmDate.innerHTML = confirmDateLabel;
    }
  }
});

changeDate.addEventListener("click", () => {
  dateConfirmation.hidden = true;
  changeDate.hidden = true;
  datePicker.hidden = false;
  confirmDate.closest(".step-actions").hidden = false;
});
