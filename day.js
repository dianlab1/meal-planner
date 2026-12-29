const SERVER = "https://dinnerplanner-server.onrender.com/api/recipe?url=";
const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

const day = new URLSearchParams(window.location.search).get("day");

const heading = document.getElementById("day-heading");
const mealInput = document.getElementById("meal-input");
const form = document.getElementById("recipe-form");
const linkInput = document.getElementById("link-input");
const fetchButton = document.getElementById("get-details");
const statusText = document.getElementById("recipe-status");
const result = document.getElementById("recipeResult");

if (DAYS.includes(day)) {
  start();
} else {
  window.location.replace("index.html");
}

function start() {
  heading.textContent = day.charAt(0).toUpperCase() + day.slice(1);
  document.title = `${heading.textContent} · Dinner Planner`;

  window.addEventListener("pageshow", showDay);

  mealInput.addEventListener("input", () => saveForDay("meals", day, mealInput.value));

  linkInput.addEventListener("input", () => {
    saveForDay("recipeLinks", day, linkInput.value.trim());
    statusText.textContent = "";
    showSavedRecipe();
  });

  form.addEventListener("submit", event => {
    event.preventDefault();
    fetchRecipe();
  });
}

function showDay() {
  mealInput.value = loadSaved("meals")[day] || "";
  linkInput.value = loadSaved("recipeLinks")[day] || "";
  showSavedRecipe();
}


// Fetching

async function fetchRecipe() {
  const url = linkInput.value.trim();

  if (!isWebLink(url)) {
    statusText.textContent = "Paste the full recipe link first, starting with https://";
    return;
  }

  if (!navigator.onLine) {
    statusText.textContent = "You're offline. Connect to the internet to fetch a new recipe.";
    return;
  }

  fetchButton.disabled = true;
  statusText.textContent = "Fetching recipe...";

  // The free server sleeps when nobody uses it, and then takes a while to start
  const slowMessage = setTimeout(() => {
    statusText.textContent = "Still working. The recipe server is waking up, which can take a minute.";
  }, 5000);

  const stop = new AbortController();
  const giveUp = setTimeout(() => stop.abort(), 90000);
  let message = "";

  try {
    const response = await fetch(SERVER + encodeURIComponent(url), { signal: stop.signal });
    const data = await response.json();

    if (response.ok) {
      const recipe = readRecipe(data, url);

      if (recipe) {
        keepRecipe(recipe);
      } else {
        message = "Sorry, we couldn't find a recipe at this link.";
      }
    } else {
      message = (data && data.error) || "Something went wrong fetching that recipe. Please try again.";
    }
  } catch (error) {
    console.error("Fetch failed:", error);
    message = "Something went wrong fetching that recipe. Please try again.";
  } finally {
    clearTimeout(slowMessage);
    clearTimeout(giveUp);
    fetchButton.disabled = false;
  }

  // Skip the message if the link was changed in the meantime
  statusText.textContent = linkInput.value.trim() === url ? message : "";
}

function keepRecipe(recipe) {
  // The link was changed while we waited, so this recipe is no longer wanted
  if (linkInput.value.trim() !== recipe.url) {
    return;
  }

  saveForDay("recipeLinks", day, recipe.url);
  saveForDay("recipes", day, recipe);

  if (!mealInput.value.trim() && recipe.name) {
    mealInput.value = recipe.name;
    saveForDay("meals", day, recipe.name);
  }

  showSavedRecipe();
}

function isWebLink(text) {
  try {
    return ["http:", "https:"].includes(new URL(text).protocol);
  } catch {
    return false;
  }
}


// Reading what the recipe site sent. Sites write their steps in different ways.

function readRecipe(data, url) {
  if (!data) {
    return null;
  }

  const ingredients = toList(data.recipeIngredient).map(toPlainText).filter(Boolean);
  const sections = readSections(data.recipeInstructions);

  if (!ingredients.length && !sections.length) {
    return null;
  }

  return { url, name: toPlainText(data.name), ingredients, sections };
}

// Returns [{ title: "For the sauce", steps: ["Chop the onion", ...] }]
function readSections(instructions) {
  const sections = [];
  let loose = null;

  toList(instructions).forEach(item => {
    if (item && item.itemListElement) {
      const steps = toList(item.itemListElement).flatMap(readStep);
      if (steps.length) {
        sections.push({ title: toPlainText(item.name), steps });
      }
      loose = null;
      return;
    }

    const steps = readStep(item);
    if (!steps.length) {
      return;
    }
    if (!loose) {
      loose = { title: "", steps: [] };
      sections.push(loose);
    }
    loose.steps.push(...steps);
  });

  return sections;
}

function readStep(step) {
  if (typeof step === "string") {
    // Some sites put every step in one text, with a line for each
    return step.split(/\n|<br\s*\/?>|<\/p>|<\/li>/i).map(toPlainText).filter(Boolean);
  }
  if (step && step.itemListElement && !step.text) {
    return toList(step.itemListElement).flatMap(readStep);
  }
  const text = step && toPlainText(step.text || step.name);
  return text ? [text] : [];
}

function toList(value) {
  if (value === undefined || value === null) {
    return [];
  }
  return Array.isArray(value) ? value : [value];
}

// Turns "Salt &amp; <b>pepper</b>" into "Salt & pepper"
function toPlainText(value) {
  if (typeof value !== "string") {
    return "";
  }
  const page = new DOMParser().parseFromString(value, "text/html");
  return page.body.textContent.replace(/\s+/g, " ").trim();
}


// Showing the recipe. textContent keeps anything in the recipe from running as code.

function showSavedRecipe() {
  const recipe = loadSaved("recipes")[day];

  result.replaceChildren();
  result.hidden = !recipe || recipe.url !== linkInput.value.trim();

  if (result.hidden) {
    return;
  }

  if (recipe.name) {
    addTo(result, "h2", recipe.name);
  }

  const source = addTo(result, "a", "Open original recipe");
  source.href = recipe.url;
  source.target = "_blank";
  source.rel = "noopener";

  if (recipe.ingredients.length) {
    addTo(result, "h3", "Ingredients");
    addList("ul", recipe.ingredients);
  }

  if (recipe.sections.length) {
    addTo(result, "h3", "Instructions");
    recipe.sections.forEach(section => {
      if (section.title) {
        addTo(result, "h4", section.title);
      }
      addList("ol", section.steps);
    });
  }
}

function addTo(parent, tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.append(element);
  return element;
}

function addList(tag, items) {
  const list = addTo(result, tag, "");
  items.forEach(item => addTo(list, "li", item));
}
