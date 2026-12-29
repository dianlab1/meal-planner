const rows = document.querySelectorAll(".day-row");

function showWeek() {
  const meals = loadSaved("meals");
  const today = DAYS[(new Date().getDay() + 6) % 7];

  rows.forEach(row => {
    const day = row.dataset.day;

    row.querySelector(".day-input").value = meals[day] || "";
    row.classList.toggle("today", day === today);
    row.classList.toggle("has-recipe", Boolean(recipeForDay(day)));
  });

  showTonight(today);
}

function showTonight(today) {
  const meal = loadSaved("meals")[today];
  const recipe = recipeForDay(today);
  const image = byId("tonight-image");

  byId("tonight").href = `day.html?day=${today}`;
  byId("tonight-label").textContent = `Tonight · ${capitalize(today)}`;
  byId("tonight-meal").textContent = meal || "Nothing planned yet";
  byId("tonight-hint").textContent = recipe ? "View recipe" : meal ? "Add a recipe" : "Plan dinner";

  if (!recipe || !recipe.image) {
    image.hidden = true;
    image.removeAttribute("src");
  } else if (image.src !== recipe.image) {
    image.hidden = false;
    image.src = recipe.image;
  }
}

byId("tonight-image").addEventListener("error", event => {
  event.target.hidden = true;
});

rows.forEach(row => {
  const input = row.querySelector(".day-input");

  input.addEventListener("input", () => {
    saveForDay("meals", row.dataset.day, input.value);
    if (row.classList.contains("today")) {
      showTonight(row.dataset.day);
    }
  });
});

byId("clear-btn").addEventListener("click", () => {
  if (confirm("Start a new week? This clears the meals and recipes of this week. Your Recipes tab and grocery list stay.")) {
    clearWeek();
    showWeek();
  }
});

// Runs on first load and also when the phone's back button returns here
window.addEventListener("pageshow", showWeek);

// Moves the "today" marker when the app is reopened on another day
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    showWeek();
  }
});
