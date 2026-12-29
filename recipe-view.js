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

  // Your review comes first, so you see it before you start cooking
  const saved = findSaved(recipe);
  if (saved) {
    showReview(text, saved);
  }

  if (recipe.ingredients.length) {
    addTo(text, "h3", "Ingredients");
    addList(text, "ul", recipe.ingredients.map(toMetric));
  }

  if (recipe.sections.length) {
    addTo(text, "h3", "Steps");
    recipe.sections.forEach(section => {
      if (section.title) {
        addTo(text, "h4", section.title);
      }
      addList(text, "ol", section.steps.map(toMetric));
    });
  }
}

// Your rating and notes. Both save by themselves.
function showReview(parent, saved) {
  const review = addTo(parent, "section", "", "review");

  const stars = addTo(review, "fieldset", "", "stars");
  addTo(stars, "legend", "My rating");

  for (let value = 1; value <= 5; value++) {
    const label = addTo(stars, "label", "", "star");
    const input = addTo(label, "input");
    input.type = "radio";
    input.name = "rating";
    input.value = value;
    input.checked = value === saved.rating;
    input.setAttribute("aria-label", value === 1 ? "1 star" : `${value} stars`);
    input.addEventListener("change", () => {
      saveReview(saved.id, { rating: value });
      clear.hidden = false;
    });
  }

  const clear = addTo(stars, "button", "Clear", "text-button");
  clear.type = "button";
  clear.setAttribute("aria-label", "Clear rating");
  clear.hidden = !saved.rating;
  clear.addEventListener("click", () => {
    saveReview(saved.id, { rating: 0 });
    stars.querySelectorAll("input").forEach(input => {
      input.checked = false;
    });
    clear.hidden = true;
    stars.querySelector("input").focus();
  });

  const label = addTo(review, "label", "My notes", "notes-label");
  const notes = addTo(label, "textarea");
  notes.rows = 2;
  notes.placeholder = "What did you change? What will you do next time?";
  notes.value = saved.notes || "";
  notes.addEventListener("input", () => {
    saveReview(saved.id, { notes: notes.value });
    fitHeight(notes);
  });
  fitHeight(notes);
}

// Grows a text box so that all of its text shows
function fitHeight(box) {
  box.style.height = "auto";
  box.style.height = `${box.scrollHeight}px`;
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
    if (recipe.rating) {
      const stars = addTo(text, "span", "★".repeat(recipe.rating), "row-stars");
      addTo(stars, "span", "★".repeat(5 - recipe.rating), "off");
      stars.setAttribute("role", "img");
      stars.setAttribute("aria-label", `Rated ${recipe.rating} out of 5`);
    }
    addTo(row, "span", "", "chevron");
  });
}

function savedByName() {
  return loadSaved("savedRecipes", []).sort((a, b) => a.name.localeCompare(b.name));
}
