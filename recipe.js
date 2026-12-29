const id = new URLSearchParams(window.location.search).get("id");
const daySheet = byId("day-sheet");

const currentRecipe = () => findSaved({ id });

function showPage() {
  const recipe = currentRecipe();

  if (!recipe) {
    window.location.replace("recipes.html");
    return;
  }

  document.title = `${recipe.name} · Dinner Planner`;
  byId("shop-recipe").hidden = !recipe.ingredients.length;
  showRecipe(byId("recipe"), recipe, "h1");
}

byId("edit-recipe").addEventListener("click", () => {
  openEditor(currentRecipe(), showPage);
});

byId("plan-recipe").addEventListener("click", () => {
  const meals = loadSaved("meals");
  const list = byId("day-list");
  list.replaceChildren();

  DAYS.forEach(day => {
    const button = addTo(addTo(list, "li"), "button", "", "row");
    addTo(button, "span", capitalize(day), "row-title");
    addTo(button, "span", meals[day] ? `Replaces ${meals[day]}` : "Free", "row-note");

    button.addEventListener("click", () => {
      const recipe = currentRecipe();
      planRecipe(day, recipe);
      saveForDay("meals", day, recipe.name);
      daySheet.close();
      showToast(`Planned for ${capitalize(day)}`);
    });
  });

  daySheet.showModal();
});

byId("shop-recipe").addEventListener("click", () => {
  const recipe = currentRecipe();
  const added = loadSaved("groceryAdded")[recipeKey(recipe)];

  if (added && !confirm("You already added these ingredients this week. Add them again?")) {
    return;
  }
  addRecipeToGroceries(recipe);
  showToast("Added to Groceries");
});

byId("delete-recipe").addEventListener("click", () => {
  if (confirm(`Delete "${currentRecipe().name}" from your recipes? Your rating and notes are deleted too.`)) {
    deleteRecipe(id);
    window.location.replace("recipes.html");
  }
});

window.addEventListener("pageshow", showPage);
