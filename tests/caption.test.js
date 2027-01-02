// Run with: node --test
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const vm = require("vm");

vm.runInThisContext(fs.readFileSync(`${__dirname}/../caption.js`, "utf8"));

// Objects made by the app's file have another prototype, so they are compared as plain data
const read = text => JSON.parse(JSON.stringify(readCaption(text)));
const steps = (...list) => [{ title: "", steps: list }];

test("sorts a caption with headings", () => {
  assert.deepEqual(read(`Creamy garlic pasta 🍝🔥

Save this for a busy night!

INGREDIENTS 👇
• 200g pasta
• 2 cloves garlic, minced
- 1 cup cream (240 ml)
🧀 ½ cup parmesan

Method:
1. Boil the pasta.
2) Fry the garlic for 1 minute.
3️⃣ Add the cream.
Step 4: Stir in the cheese.

Follow @cook for more recipes!
#pasta #dinner`), {
    name: "Creamy garlic pasta",
    ingredients: ["200g pasta", "2 cloves garlic, minced", "1 cup cream (240 ml)", "½ cup parmesan"],
    sections: steps("Boil the pasta.", "Fry the garlic for 1 minute.", "Add the cream.", "Stir in the cheese.")
  });
});

test("sorts a caption that is all on one line", () => {
  assert.deepEqual(read("Easy lemon chicken 🍋 Ingredients: 500g chicken, 2 lemons, 1 1/2 tsp salt, black pepper Method: 1. Season the chicken. 2. Bake at 200°C for 25 minutes. Enjoy! #chicken #fyp"), {
    name: "Easy lemon chicken",
    ingredients: ["500g chicken", "2 lemons", "1 1/2 tsp salt", "black pepper"],
    sections: steps("Season the chicken.", "Bake at 200°C for 25 minutes.")
  });
});

test("splits ingredients on one line that have no commas between them", () => {
  assert.deepEqual(
    read("Soup Ingredients: 2 x 400g tins tomatoes 1 onion, chopped 1-2 carrots 1 cup (240 ml) stock Instructions: Chop everything. Simmer for 20 minutes.").ingredients,
    ["2 x 400g tins tomatoes", "1 onion, chopped", "1-2 carrots", "1 cup (240 ml) stock"]
  );
  assert.deepEqual(read("Ingredients: • rice • 2 eggs • soy sauce").ingredients, ["rice", "2 eggs", "soy sauce"]);
  assert.deepEqual(read("Ingredients: 1 onion, diced, 2 carrots, salt, to taste").ingredients, ["1 onion, diced", "2 carrots", "salt, to taste"]);
});

test("sorts a caption without headings", () => {
  assert.deepEqual(read(`The best brownies
200g butter
4 eggs
Pinch of salt
1 cup sugar

Melt the butter in a pan.
Mix in the eggs and sugar.
Bake for 25 minutes.`), {
    name: "The best brownies",
    ingredients: ["200g butter", "4 eggs", "Pinch of salt", "1 cup sugar"],
    sections: steps("Melt the butter in a pan.", "Mix in the eggs and sugar.", "Bake for 25 minutes.")
  });
});

test("finds the steps when only the ingredients have a heading", () => {
  const recipe = read(`Tacos\nWhat you'll need:\n500g mince\ntaco shells\n\nFry the mince until it is brown.\nServe in the shells.`);
  assert.deepEqual(recipe.ingredients, ["500g mince", "taco shells"]);
  assert.deepEqual(recipe.sections, steps("Fry the mince until it is brown.", "Serve in the shells."));
});

test("keeps parts of a recipe out of the groceries and in the steps", () => {
  assert.deepEqual(read(`Burgers
Ingredients (serves 4):
For the sauce:
2 tbsp mayo
For the burgers
500g beef
Directions
For the sauce:
Stir it all together.
Burgers:
Fry for 4 minutes on each side.
Tips:
Use cold beef.
Macros:
500 kcal`), {
    name: "Burgers",
    ingredients: ["2 tbsp mayo", "500g beef"],
    sections: [
      { title: "For the sauce", steps: ["Stir it all together."] },
      { title: "Burgers", steps: ["Fry for 4 minutes on each side."] },
      { title: "Tips", steps: ["Use cold beef."] }
    ]
  });
});

test("splits steps written as one paragraph", () => {
  assert.deepEqual(
    read("Eggs\nIngredients:\n2 eggs\nsalt\nMethod:\nBoil the eggs for 7.5 minutes. Peel them! Add salt.").sections,
    steps("Boil the eggs for 7.5 minutes.", "Peel them!", "Add salt.")
  );
});

test("reads Afrikaans headings", () => {
  const recipe = read("Pannekoek\nBestanddele:\n2 eiers\nMetode:\nMeng alles.");
  assert.deepEqual(recipe.ingredients, ["2 eiers"]);
  assert.deepEqual(recipe.sections, steps("Meng alles."));
});

test("gives a part of a recipe when that is all there is", () => {
  assert.deepEqual(read("Smoothie\nIngredients:\n1 banana\n1 cup milk").sections, []);
});

test("finds no recipe in other captions", () => {
  for (const text of ["", "   ", "#food", "Best dinner ever 😍 Full recipe at the link in my bio! #food", "POV: it's 2 am and you want noodles",
    "I made this 3 times this week and my 2 kids love it", "Ingredients in my bio!", "Comment RECIPE and I'll send you the ingredients"]) {
    assert.equal(readCaption(text), null, text);
  }
});

test("shortens a long first line to a name", () => {
  const long = "This is the crispiest, juiciest, most incredible roast chicken that I have ever made in my whole life and you need it";
  const { name } = read(`${long}\nIngredients:\n1 chicken`);
  assert.ok(name.length <= 70 && long.startsWith(name.replace(/…$/, "")), name);
  assert.equal(read("Lemon cake. It is so soft!\nIngredients:\n1 lemon").name, "Lemon cake");
});

test("reads headings written in a longer or looser way", () => {
  assert.deepEqual(read(`Recipe: Chicken wraps 🌯 (420 kcal)

Here's what you need 👇
600g chicken
For the sauce
Flour - 20g

How to make:
Air fry at 200C for 12 mins

Macros per serving:
45g protein`), {
    name: "Chicken wraps",
    ingredients: ["600g chicken", "Flour - 20g"],
    sections: steps("Air fry at 200C for 12 mins")
  });
  assert.deepEqual(read("Butter chicken 🧈 ingredients 👇🏽 1 tbsp butter 500g chicken Salt to taste method 👇🏽 fry chicken. Add milk."), {
    name: "Butter chicken",
    ingredients: ["1 tbsp butter", "500g chicken", "Salt to taste"],
    sections: steps("fry chicken.", "Add milk.")
  });
});

test("finds ingredients before the steps when they have no heading", () => {
  const recipe = read("Pancakes\n2 eggs\n1 cup flour\nMethod:\nMix it all.\nFry in a pan.");
  assert.deepEqual(recipe.name, "Pancakes");
  assert.deepEqual(recipe.ingredients, ["2 eggs", "1 cup flour"]);
  assert.deepEqual(recipe.sections, steps("Mix it all.", "Fry in a pan."));
});

test("sorts one long line without headings", () => {
  assert.deepEqual(read("One pan gnocchi!! so good 😭 500g gnocchi 200g tomatoes 1 ball mozzarella. Fry the gnocchi until crispy. Add 2 eggs and 3 basil leaves and 1 lemon. #gnocchi"), {
    name: "One pan gnocchi",
    ingredients: ["500g gnocchi", "200g tomatoes", "1 ball mozzarella"],
    sections: steps("Fry the gnocchi until crispy.", "Add 2 eggs and 3 basil leaves and 1 lemon.")
  });
});
