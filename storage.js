// Shared by every page. Everything is saved on this device:
//   meals         { monday: "Chicken curry" }
//   recipeLinks   { monday: "https://..." }
//   recipes       { monday: recipe }          the recipe planned for each day
//   savedRecipes  [ recipe, ... ]             the Recipes tab, kept from week to week
//   groceries     [ { id, text, done, count, from: ["Chicken curry"] } ]
//   groceryAdded  { recipe key: how many times it was put on the list this week }
//
// A recipe is { id, url, name, image, ingredients: [text], sections: [{ title, steps: [text] }] }
// "rating" (1 to 5) and "notes" are yours, and only kept in savedRecipes.
// "id" is only there once it is in the Recipes tab. "url" is empty for your own recipes.

const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

function loadSaved(key, empty = {}) {
  try {
    return JSON.parse(localStorage.getItem(key)) || empty;
  } catch (error) {
    console.error(`Could not read saved ${key}:`, error);
    return empty;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Could not save ${key}:`, error);
    showToast("Couldn't save. This device may be out of space.");
  }
}

// Reads the newest saved copy first, so one page never overwrites changes made on another
function saveForDay(key, day, value) {
  const all = loadSaved(key);
  all[day] = value;
  save(key, all);
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}


// The week

// The recipe of a day, or null when it has none or its link was changed since
function recipeForDay(day) {
  const recipe = loadSaved("recipes")[day];
  const link = loadSaved("recipeLinks")[day] || "";
  return recipe && recipe.url === link ? recipe : null;
}

function planRecipe(day, recipe) {
  saveForDay("recipes", day, recipe);
  saveForDay("recipeLinks", day, recipe.url);
}

function removeFromDay(day) {
  saveForDay("recipes", day, null);
  saveForDay("recipeLinks", day, "");
}

function clearWeek() {
  ["meals", "recipeLinks", "recipes", "groceryAdded"].forEach(key => localStorage.removeItem(key));
}


// Saved recipes

function findSaved(recipe) {
  return loadSaved("savedRecipes", []).find(saved =>
    (recipe.id && saved.id === recipe.id) || (recipe.url && saved.url === recipe.url)
  );
}

// Adds a recipe to the Recipes tab, or updates the one that is there. Returns the saved recipe.
function saveRecipe(recipe) {
  const all = loadSaved("savedRecipes", []);
  const existing = findSaved(recipe);
  const id = existing ? existing.id : recipe.id || crypto.randomUUID();
  const saved = { ...existing, ...recipe, id }; // keeps your rating and notes

  save("savedRecipes", existing
    ? all.map(item => (item.id === id ? saved : item))
    : [...all, saved]);

  // Days that use this recipe show the changes too
  DAYS.forEach(day => {
    const planned = recipeForDay(day);
    if (planned && (planned.id === id || (planned.url && planned.url === saved.url))) {
      planRecipe(day, saved);
    }
  });

  // Asks the browser not to clear saved recipes when the device runs low on space
  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persist().catch(() => {});
  }

  return saved;
}

// Saves your rating or notes, such as { rating: 4 }
function saveReview(id, review) {
  save("savedRecipes", loadSaved("savedRecipes", []).map(recipe =>
    recipe.id === id ? { ...recipe, ...review } : recipe
  ));
}

function deleteRecipe(id) {
  save("savedRecipes", loadSaved("savedRecipes", []).filter(recipe => recipe.id !== id));
}


// Groceries

function recipeKey(recipe) {
  return recipe.url || recipe.id || recipe.name;
}

function addGroceries(texts, from) {
  const list = loadSaved("groceries", []);

  texts.map(toMetric).forEach(text => {
    // The same line from two recipes becomes one item with a count
    const same = list.find(item => !item.done && toMetric(item.text).toLowerCase() === text.toLowerCase());

    if (same) {
      same.count += 1;
      if (from && !same.from.includes(from)) {
        same.from.push(from);
      }
    } else {
      list.push({ id: crypto.randomUUID(), text, done: false, count: 1, from: from ? [from] : [] });
    }
  });

  save("groceries", list);
}

function addRecipeToGroceries(recipe) {
  const added = loadSaved("groceryAdded");
  const key = recipeKey(recipe);

  added[key] = (added[key] || 0) + 1;
  save("groceryAdded", added);
  addGroceries(recipe.ingredients, recipe.name);
}

// Adds only what is not on the list yet, so it is safe to press again after planning more days.
// Returns how many recipes were added.
function addWeekToGroceries() {
  const left = loadSaved("groceryAdded");
  let count = 0;

  DAYS.map(recipeForDay).filter(recipe => recipe && recipe.ingredients.length).forEach(recipe => {
    const key = recipeKey(recipe);
    if (left[key] > 0) {
      left[key] -= 1;
      return;
    }
    addRecipeToGroceries(recipe);
    count += 1;
  });

  return count;
}


if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    // "none" makes the browser always check for a new sw.js
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" })
      .catch(error => console.error("Service Worker registration failed:", error));
  });
}
