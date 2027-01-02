// The sheet for adding or changing a recipe. Used by recipes.html and recipe.html.

const editSheet = byId("edit-sheet");
let editing = null; // the recipe being changed
let afterEdit = null;

function openEditor(recipe, whenSaved) {
  editing = recipe || { url: "", name: "", image: "", ingredients: [], sections: [] };
  afterEdit = whenSaved;

  byId("edit-title").textContent = recipe ? "Edit Recipe" : "New Recipe";
  byId("edit-status").textContent = "";
  byId("edit-fetch").disabled = false;
  fillEditor(editing);
  editSheet.showModal();
}

// Shows the amounts as they were written, so that saving never loses the original
function fillEditor(recipe) {
  byId("edit-link").value = recipe.url;
  byId("edit-name").value = recipe.name;
  byId("edit-ingredients").value = recipe.ingredients.join("\n");
  byId("edit-steps").value = recipe.sections
    .flatMap(section => (section.title ? [`${section.title.replace(/:$/, "")}:`] : []).concat(section.steps))
    .join("\n");
}

function toLines(text) {
  return text.split("\n").map(line => line.trim()).filter(Boolean);
}

// "Sauce:" starts a new part, and the lines after it are its steps
function toSections(text) {
  const sections = [];

  toLines(text).forEach(line => {
    if (line.endsWith(":")) {
      sections.push({ title: line.slice(0, -1), steps: [] });
      return;
    }
    if (!sections.length) {
      sections.push({ title: "", steps: [] });
    }
    sections[sections.length - 1].steps.push(line);
  });

  return sections;
}

byId("edit-fetch").addEventListener("click", async () => {
  const button = byId("edit-fetch");
  const status = byId("edit-status");
  const url = byId("edit-link").value.trim();
  const target = editing;

  // Closing the sheet or changing the link means this fetch is no longer wanted
  const stillWanted = () =>
    editSheet.open && editing === target && byId("edit-link").value.trim() === url;

  button.disabled = true;

  try {
    const recipe = await fetchRecipe(url, text => {
      if (stillWanted()) {
        status.textContent = text;
      }
    });
    if (stillWanted()) {
      editing = { ...recipe, id: target.id };
      fillEditor(editing);
      status.textContent = socialSite(url) ? missingPart(recipe) : "";
    }
  } catch (error) {
    if (stillWanted()) {
      status.textContent = error.message;
    }
  }

  button.disabled = false;
});

byId("edit-caption").addEventListener("click", () => {
  const link = byId("edit-link").value.trim();

  openCaptionSheet(link, recipe => {
    const name = byId("edit-name").value.trim() || recipe.name; // keeps a name you already typed
    editing = { ...recipe, name, id: editing.id, image: editing.image };
    fillEditor(editing);
    byId("edit-status").textContent = missingPart(recipe);
  });
});

byId("edit-link").addEventListener("input", () => {
  byId("edit-status").textContent = "";
});

byId("edit-form").addEventListener("submit", event => {
  event.preventDefault();

  const url = byId("edit-link").value.trim();
  const name = byId("edit-name").value.trim();
  const status = byId("edit-status");

  if (url && !isWebLink(url)) {
    status.textContent = "The link should start with https://. You can also leave it empty.";
    byId("edit-link").focus();
    return;
  }

  if (!name) {
    status.textContent = "Give your recipe a name first.";
    byId("edit-name").focus();
    return;
  }

  const other = url && findSaved({ url });
  if (other && other.id !== editing.id) {
    status.textContent = `You already saved this link as "${other.name}".`;
    return;
  }

  const saved = saveRecipe({
    id: editing.id,
    url,
    name,
    image: editing.image || "",
    ingredients: toLines(byId("edit-ingredients").value),
    sections: toSections(byId("edit-steps").value)
  });

  editSheet.close();
  afterEdit(saved);
});
