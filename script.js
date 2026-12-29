const rows = document.querySelectorAll(".day-row");
const clear = document.querySelector("#clear-btn");

const dayNames = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

function showWeek() {
  const meals = loadSaved("meals");
  const links = loadSaved("recipeLinks");
  const recipes = loadSaved("recipes");
  const today = dayNames[new Date().getDay()];

  rows.forEach(row => {
    const day = row.dataset.day;
    const open = row.querySelector(".chevron");
    const hasRecipe = Boolean(recipes[day] && recipes[day].url === links[day]);

    row.querySelector(".day-input").value = meals[day] || "";
    row.classList.toggle("today", day === today);
    row.classList.toggle("has-recipe", hasRecipe);
    open.textContent = hasRecipe ? "Recipe ›" : "›";
  });
}

rows.forEach(row => {
  const day = row.dataset.day;
  const input = row.querySelector(".day-input");

  input.addEventListener("input", () => saveForDay("meals", day, input.value));

  // Tapping anywhere on the row opens the day, except where you type
  row.addEventListener("click", event => {
    if (event.target.closest(".day-input, a")) {
      return;
    }
    event.preventDefault();
    window.location.href = `day.html?day=${day}`;
  });
});

clear.addEventListener("click", () => {
  if (confirm("Start a new week? This clears all your meals and saved recipes.")) {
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
