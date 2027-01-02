// The sheet for pasting the caption of a post. Used by the day page and the recipe editor.

const captionSheet = addTo(document.body, "dialog", "", "sheet");
captionSheet.setAttribute("aria-labelledby", "caption-title");
captionSheet.innerHTML = `
  <form id="caption-form" novalidate>
    <header class="sheet-head">
      <button type="button" id="caption-cancel" class="text-button">Cancel</button>
      <h2 id="caption-title">Paste a Caption</h2>
      <button class="text-button strong">Use</button>
    </header>
    <label class="group-title" for="caption-text">Caption with the recipe</label>
    <div class="group">
      <textarea id="caption-text" class="field" rows="9" placeholder="Creamy pasta&#10;Ingredients:&#10;200g pasta&#10;Method:&#10;Boil the pasta" aria-describedby="caption-status caption-help"></textarea>
    </div>
    <p id="caption-status" class="note" role="status"></p>
    <p id="caption-help" class="note">Copy the whole caption from Instagram or TikTok. If the app won't let you copy it, open the post in your browser instead. This also works offline.</p>
  </form>`;

let whenRead = null;

// Calls done(recipe) once a recipe was found in the pasted text
function openCaptionSheet(url, done) {
  whenRead = recipe => done({ ...recipe, url });
  byId("caption-text").value = "";
  byId("caption-status").textContent = "";
  captionSheet.showModal();
  byId("caption-text").focus();
}

byId("caption-cancel").addEventListener("click", () => captionSheet.close());

byId("caption-text").addEventListener("input", () => {
  byId("caption-status").textContent = "";
});

byId("caption-form").addEventListener("submit", event => {
  event.preventDefault();
  const text = byId("caption-text").value;
  const recipe = recipeFromCaption(text, "");

  if (!recipe) {
    byId("caption-status").textContent = text.trim()
      ? "We couldn't find a recipe in this text. Put the word Ingredients above the ingredients and Method above the steps, then try again."
      : "Paste the caption first.";
    byId("caption-text").focus();
    return;
  }

  captionSheet.close();
  whenRead(recipe);
});
