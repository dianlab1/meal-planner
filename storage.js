// Shared by index.html and day.html.
// Everything is saved on this device, in one object per kind, with a value for each day:
//   meals       { monday: "Chicken curry" }
//   recipeLinks { monday: "https://..." }
//   recipes     { monday: { url, name, ingredients, sections } }

function loadSaved(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch (error) {
    console.error(`Could not read saved ${key}:`, error);
    return {};
  }
}

// Reads the newest saved copy first, so one page never overwrites changes made on the other
function saveForDay(key, day, value) {
  const all = loadSaved(key);
  all[day] = value;
  localStorage.setItem(key, JSON.stringify(all));
}

function clearWeek() {
  ["meals", "recipeLinks", "recipes"].forEach(key => localStorage.removeItem(key));
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    // "none" makes the browser always check for a new sw.js
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" })
      .catch(error => console.error("Service Worker registration failed:", error));
  });
}
