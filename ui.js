// Small helpers shared by every page

const byId = id => document.getElementById(id);

// textContent keeps anything in a recipe from running as code
function addTo(parent, tag, text = "", className = "") {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) {
    element.className = className;
  }
  parent.append(element);
  return element;
}

let toastTimer;

function showToast(message) {
  const toast = byId("toast");
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 3500);
}

// Sheets close with their Cancel button
document.querySelectorAll("dialog [data-close]").forEach(button => {
  button.addEventListener("click", () => button.closest("dialog").close());
});
