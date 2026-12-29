const search = byId("search");

function showRecipes() {
  const all = savedByName();
  const words = search.value.trim().toLowerCase();
  const found = all.filter(recipe =>
    [recipe.name, recipe.notes || "", ...recipe.ingredients].some(text => text.toLowerCase().includes(words))
  );

  showRecipeRows(byId("recipe-list"), found, (item, recipe) => {
    const link = addTo(item, "a");
    link.href = `recipe.html?id=${recipe.id}`;
    return link;
  });

  search.hidden = !all.length;
  byId("empty").hidden = found.length > 0;
  byId("empty-title").textContent = all.length ? "No matches" : "No saved recipes yet";
  byId("empty-text").textContent = all.length
    ? "Try another name or ingredient."
    : "Tap Add to paste a link or write your own. You can also save a recipe from any day of your week.";
}

search.addEventListener("input", showRecipes);

byId("new-recipe").addEventListener("click", () => {
  openEditor(null, () => {
    search.value = "";
    showRecipes();
    showToast("Recipe saved");
  });
});

window.addEventListener("pageshow", showRecipes);
