const day = new URLSearchParams(window.location.search).get("day");

const mealInput = byId("meal-input");
const linkInput = byId("link-input");
const fetchButton = byId("get-details");
const statusText = byId("recipe-status");
const savedSheet = byId("saved-sheet");

if (DAYS.includes(day)) {
  start();
} else {
  window.location.replace("index.html");
}

function start() {
  byId("day-heading").textContent = capitalize(day);
  document.title = `${capitalize(day)} · Dinner Planner`;

  window.addEventListener("pageshow", showDay);

  mealInput.addEventListener("input", () => saveForDay("meals", day, mealInput.value));

  linkInput.addEventListener("input", () => {
    saveForDay("recipeLinks", day, linkInput.value.trim());
    statusText.textContent = "";
    showDayRecipe();
  });

  byId("recipe-form").addEventListener("submit", event => {
    event.preventDefault();
    fetchForDay();
  });

  byId("choose-saved").addEventListener("click", openSavedSheet);

  byId("paste-caption").addEventListener("click", () => {
    const link = linkInput.value.trim();
    openCaptionSheet(socialSite(link) ? link : "", recipe => {
      useNewRecipe(recipe);
      statusText.textContent = missingPart(recipe);
    });
  });

  byId("save-recipe").addEventListener("click", () => {
    // Planning the saved copy connects the two, also when there is no link
    planRecipe(day, saveRecipe(recipeForDay(day)));
    showDayRecipe();
    showToast("Saved to Recipes");
  });

  byId("remove-recipe").addEventListener("click", () => {
    removeFromDay(day);
    statusText.textContent = "";
    showDay();
  });
}

function showDay() {
  mealInput.value = loadSaved("meals")[day] || "";
  linkInput.value = loadSaved("recipeLinks")[day] || "";
  showDayRecipe();
}

function showDayRecipe() {
  const recipe = recipeForDay(day);

  byId("recipeResult").hidden = !recipe;
  byId("recipe-actions").hidden = !recipe;

  if (!recipe) {
    return;
  }

  const saved = findSaved(recipe);
  byId("save-recipe").hidden = Boolean(saved);
  byId("view-saved").hidden = !saved;
  if (saved) {
    byId("view-saved").href = `recipe.html?id=${saved.id}`;
  }

  showRecipe(byId("recipeResult"), recipe, "h2");
}

function useNewRecipe(recipe) {
  planRecipe(day, recipe);
  if (!mealInput.value.trim() && recipe.name) {
    saveForDay("meals", day, recipe.name);
  }
  showDay();
}

async function fetchForDay() {
  const url = linkInput.value.trim();
  let message = "";

  // Once the link is changed, this fetch is no longer wanted
  const stillWanted = () => linkInput.value.trim() === url;

  fetchButton.disabled = true;

  try {
    const recipe = await fetchRecipe(url, text => {
      if (stillWanted()) {
        statusText.textContent = text;
      }
    });

    if (stillWanted()) {
      useNewRecipe(recipe);
      message = socialSite(url) ? missingPart(recipe) : "";
    }
  } catch (error) {
    message = error.message;
  }

  fetchButton.disabled = false;
  if (stillWanted()) {
    statusText.textContent = message;
  }
}

function openSavedSheet() {
  const recipes = savedByName();

  showRecipeRows(byId("saved-list"), recipes, (item, recipe) => {
    const button = addTo(item, "button");
    button.addEventListener("click", () => {
      planRecipe(day, recipe);
      saveForDay("meals", day, recipe.name);
      statusText.textContent = "";
      savedSheet.close();
      showDay();
    });
    return button;
  });

  byId("saved-empty").hidden = recipes.length > 0;
  savedSheet.showModal();
}
