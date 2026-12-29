const addInput = byId("add-input");

function showGroceries() {
  const list = loadSaved("groceries", []);
  const toBuy = list.filter(item => !item.done);
  const done = list.filter(item => item.done);

  showItems(byId("to-buy"), toBuy);
  showItems(byId("done"), done);

  byId("to-buy-section").hidden = !toBuy.length;
  byId("done-section").hidden = !done.length;
  byId("empty").hidden = list.length > 0;
  byId("clear-list").hidden = !list.length;
}

function showItems(container, items) {
  container.replaceChildren();

  items.forEach(item => {
    const name = toMetric(item.text);
    const row = addTo(container, "li", "", "row grocery-row");
    const label = addTo(row, "label");

    const box = addTo(label, "input", "", "check");
    box.type = "checkbox";
    box.checked = item.done;
    box.id = `item-${item.id}`;
    box.addEventListener("change", () => {
      changeList(list => list.map(other =>
        other.id === item.id ? { ...other, done: box.checked } : other
      ));
      byId(box.id).focus(); // the item moved to the other list
    });

    const text = addTo(label, "span", "", "row-text");
    addTo(text, "span", item.count > 1 ? `${name} (× ${item.count})` : name, "row-title");
    if (item.from.length) {
      addTo(text, "span", item.from.join(", "), "row-note");
    }

    const remove = addTo(row, "button", "", "remove");
    remove.setAttribute("aria-label", `Remove ${name}`);
    remove.addEventListener("click", () => {
      changeList(list => list.filter(other => other.id !== item.id));
    });
  });
}

function changeList(change) {
  save("groceries", change(loadSaved("groceries", [])));
  showGroceries();
}

byId("add-form").addEventListener("submit", event => {
  event.preventDefault();
  const text = addInput.value.trim();

  if (text) {
    addGroceries([text]);
    addInput.value = "";
    showGroceries();
  }
  addInput.focus();
});

byId("add-week").addEventListener("click", () => {
  const hasRecipes = DAYS.some(day => recipeForDay(day));
  const count = addWeekToGroceries();

  if (count) {
    showToast(count === 1 ? "Added 1 recipe" : `Added ${count} recipes`);
  } else {
    showToast(hasRecipes
      ? "This week's ingredients were already added"
      : "Your week has no recipes yet. Add one to a day first.");
  }
  showGroceries();
});

byId("remove-done").addEventListener("click", () => {
  changeList(list => list.filter(item => !item.done));
});

byId("clear-list").addEventListener("click", () => {
  if (confirm("Clear your whole grocery list?")) {
    localStorage.removeItem("groceryAdded");
    changeList(() => []);
  }
});

window.addEventListener("pageshow", showGroceries);
