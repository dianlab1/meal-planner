// Run with: node --test
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const vm = require("vm");

vm.runInThisContext(fs.readFileSync(`${__dirname}/../metric.js`, "utf8"));

const cases = {
  // weight
  "1 lb beef mince": "450 g beef mince",
  "2 lbs. potatoes": "910 g potatoes",
  "3 pounds chicken": "1.4 kg chicken",
  "1 1/2 pounds beef": "680 g beef",
  "1 and 1/2 pounds beef": "680 g beef",
  "1½ lb beef": "680 g beef",
  "½ pound butter": "225 g butter",
  "1/2 lb butter": "225 g butter",
  "2-1/2 pounds pork": "1.1 kg pork",
  "1.5 lb fish": "680 g fish",
  "2-3 lb roast": "910 g–1.4 kg roast",
  "1 to 2 pounds carrots": "450–910 g carrots",
  "1 lb 8 oz lamb": "680 g lamb",
  "8 oz cream cheese": "225 g cream cheese",
  "1 (14 oz) can tomatoes": "1 (400 g) can tomatoes",
  "1 14-ounce can tomatoes": "1 400 g can tomatoes",
  "2 x 14 oz cans tomatoes": "2 x 400 g cans tomatoes",
  "4 (6-ounce) salmon fillets": "4 (170 g) salmon fillets",
  "a 4-pound chicken": "a 1.8 kg chicken",
  "1 1/4-ounce package yeast": "1 7 g package yeast",
  "1 1/4-ounce steak": "35 g steak",
  "1/2 cup (1 stick) butter": "1/2 cup (115 g) butter",
  "2 sticks unsalted butter": "225 g unsalted butter",
  "Weigh out 1 lb. Then chop.": "Weigh out 450 g. Then chop.",
  // already has metric
  "500g / 1 lb chicken thighs": "500g chicken thighs",
  "1 lb / 500g chicken thighs": "500g chicken thighs",
  "1 lb (450 g) beef": "450 g beef",
  "450 g (1 lb) beef": "450 g beef",
  "250g / 1/2 lb bacon": "250g bacon",
  "1.5 - 2 kg / 3 - 4 lb pork": "1.5 - 2 kg pork",
  "400g/14oz can tomatoes": "400g can tomatoes",
  "(400 g / 14 oz)": "(400 g)",
  "1 lb (450 g, about 2 cups) rice": "450 g (about 2 cups) rice",
  "1 cup / 250 ml / 8 oz stock": "1 cup / 250 ml stock",
  // volume
  "8 fl oz milk": "235 ml milk",
  "1 quart stock": "950 ml stock",
  "2 quarts water": "1.9 L water",
  "1 pint cream": "470 ml cream",
  // heat
  "Preheat oven to 350°F.": "Preheat oven to 180°C.",
  "Bake at 400 degrees F": "Bake at 200°C",
  "Preheat oven to 350 degrees F (175 degrees C).": "Preheat oven to 175 degrees C.",
  "Preheat to 180°C/350°F (160°C fan)": "Preheat to 180°C (160°C fan)",
  "Heat to 200C / 390F.": "Heat to 200C.",
  "Bake at 350 degrees for 20 minutes": "Bake at 180°C for 20 minutes",
  "Heat to 350°-375°F": "Heat to 180–190°C",
  "until it reaches 165°F": "until it reaches 74°C",
  // length
  "Cut into 1-inch pieces": "Cut into 2.5 cm pieces",
  "slice 1/4 inch thick": "slice 6 mm thick",
  "a 9x13-inch pan": "a 23 x 33 cm pan",
  "a 9 x 13 inch pan": "a 23 x 33 cm pan",
  "a 9-in. pan": "a 23 cm pan",
  "2.5cm / 1\" cubes": "2.5cm cubes",
  "1/2\" slices": "1.3 cm slices",
  "8- or 9-inch tin": "20–23 cm tin"
};

test("converts imperial amounts", () => {
  for (const [from, to] of Object.entries(cases)) {
    assert.equal(toMetric(from), to, from);
  }
});

test("leaves everything else alone", () => {
  for (const text of [
    "2 cups flour", "1 tbsp olive oil", "1/2 tsp salt", "500 g beef", "1.5 kg pork", "Bake at 180°C",
    "3 eggs", "Put 2 in the pan", "Pound the chicken flat", "Simmer for 20 to 30 minutes", "1 pound cake",
    "4 garlic cloves", "2 large onions", "Serves 4", "Turn 180 degrees", "1 fillet", "2 leeks", "1 orange", ""
  ]) {
    assert.equal(toMetric(text), text);
  }
});

test("converting twice changes nothing", () => {
  for (const text of Object.values(cases)) {
    assert.equal(toMetric(text), text);
  }
});
