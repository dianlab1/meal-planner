// Gets a recipe from a website through the recipe server. Used by the day page and the recipe editor.

const SERVER = "https://dinnerplanner-server.onrender.com/api/recipe?url=";

// An error with a message for the person using the app
class RecipeError extends Error {}

async function fetchRecipe(url, showStatus) {
  if (!isWebLink(url)) {
    throw new RecipeError("Paste the full recipe link first, starting with https://");
  }

  if (!navigator.onLine) {
    throw new RecipeError("You're offline. Connect to the internet to fetch a new recipe.");
  }

  showStatus("Fetching recipe...");

  // The free server sleeps when nobody uses it, and then takes a while to start
  const slowMessage = setTimeout(() => {
    showStatus("Still working. The recipe server is waking up, which can take a minute.");
  }, 5000);

  const stop = new AbortController();
  const giveUp = setTimeout(() => stop.abort(), 90000);
  const site = socialSite(url);
  const failed = site
    ? `We couldn't read this ${site} post. Copy its caption, then tap Paste a caption.`
    : "Something went wrong fetching that recipe. Please try again.";

  try {
    const response = await fetch(SERVER + encodeURIComponent(url), { signal: stop.signal });
    const data = await response.json();

    if (!response.ok) {
      // For a post, pasting the caption helps whatever went wrong
      throw new RecipeError((!site && data && data.error) || failed);
    }

    if (site) {
      const recipe = recipeFromCaption(data && data.caption, url);
      if (!recipe) {
        throw new RecipeError("There's no recipe in this post's caption. It may only be in the video or the comments.");
      }
      return recipe;
    }

    const recipe = readRecipe(data, url);
    if (!recipe) {
      throw new RecipeError("Sorry, we couldn't find a recipe at this link.");
    }
    return recipe;
  } catch (error) {
    if (error instanceof RecipeError) {
      throw error;
    }
    console.error("Fetch failed:", error);
    throw new RecipeError(failed);
  } finally {
    clearTimeout(slowMessage);
    clearTimeout(giveUp);
  }
}

function socialSite(url) {
  const host = isWebLink(url) ? new URL(url).hostname : "";
  if (/(^|\.)(instagram\.com|instagr\.am)$/.test(host)) {
    return "Instagram";
  }
  return /(^|\.)tiktok\.com$/.test(host) ? "TikTok" : "";
}

// Posts get no photo, because the addresses of their photos stop working after a while
function recipeFromCaption(caption, url) {
  const recipe = readCaption(caption || "");
  return recipe && { ...recipe, url, name: recipe.name || "My recipe", image: "" };
}

// Tells when a caption held only a part of the recipe
function missingPart(recipe) {
  if (!recipe.sections.length) {
    return "The caption only has the ingredients. The steps may be in the video.";
  }
  return recipe.ingredients.length ? "" : "The caption only has the steps. The ingredients may be in the video.";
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

  return { url, name: toPlainText(data.name), image: readImage(data.image), ingredients, sections };
}

// A site gives one address, a list of them, or an object with the address inside
function readImage(image) {
  const first = toList(image)[0];
  const address = typeof first === "string" ? first : first && first.url;
  return typeof address === "string" && address.startsWith("https://") ? address : "";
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
