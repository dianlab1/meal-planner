// Shows recipes. Used by the day page and the Recipes tab.

function showRecipe(container, recipe, headingTag) {
  container.replaceChildren();

  if (recipe.image) {
    addPhoto(container, recipe.image, "recipe-photo");
  }

  const text = addTo(container, "div", "", "recipe-text");
  addTo(text, headingTag, recipe.name || "Recipe");

  if (isWebLink(recipe.url)) {
    const source = addTo(text, "a", siteName(recipe.url), "source");
    source.href = recipe.url;
    source.target = "_blank";
    source.rel = "noopener";
    source.setAttribute("aria-label", `Open the original recipe on ${siteName(recipe.url)}`);
  }

  if (recipe.ingredients.length) {
    addTo(text, "h3", "Ingredients");
    addList(text, "ul", recipe.ingredients);
  }

  if (recipe.sections.length) {
    addTo(text, "h3", "Steps");
    recipe.sections.forEach(section => {
      if (section.title) {
        addTo(text, "h4", section.title);
      }
      addList(text, "ol", section.steps);
    });
  }
}

function addList(parent, tag, items) {
  const list = addTo(parent, tag);
  items.forEach(item => addTo(list, "li", item));
}

// Photos stay on the recipe's website, so they are left out when they can't load
function addPhoto(parent, address, className) {
  const photo = addTo(parent, "img", "", className);
  photo.alt = "";
  photo.referrerPolicy = "no-referrer";
  photo.addEventListener("error", () => photo.remove());
  photo.src = address;
}

function siteName(url) {
  return new URL(url).hostname.replace(/^www\./, "");
}

// Fills a list with one row for each recipe. makeRow returns the link or button of a row.
function showRecipeRows(list, recipes, makeRow) {
  list.replaceChildren();
  list.hidden = !recipes.length;

  recipes.forEach(recipe => {
    const row = makeRow(addTo(list, "li"), recipe);
    row.classList.add("row", "recipe-row");

    // The first letter shows behind the photo, and stays when there is none
    const thumb = addTo(row, "span", (recipe.name || "R").charAt(0).toUpperCase(), "thumb");
    thumb.setAttribute("aria-hidden", "true");
    if (recipe.image) {
      addPhoto(thumb, recipe.image, "");
    }

    const text = addTo(row, "span", "", "row-text");
    addTo(text, "span", recipe.name || "Recipe", "row-title");
    addTo(text, "span", isWebLink(recipe.url) ? siteName(recipe.url) : "My recipe", "row-note");
    addTo(row, "span", "", "chevron");
  });
}

function savedByName() {
  return loadSaved("savedRecipes", []).sort((a, b) => a.name.localeCompare(b.name));
}
