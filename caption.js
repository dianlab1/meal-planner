// Sorts the caption of an Instagram or TikTok post into a name, ingredients and steps.
// People type captions in their own way, so this looks for headings such as "Ingredients" first,
// and then for lines that start with an amount ("2 eggs") or a cooking word ("Fry the onion").

const HEADINGS = {
  ingredients: "ingredients?(?: list)?|(?:what )?you(?:['’]ll| will)? need|shopping list|bestanddele",
  steps: "method|instructions?|directions?|steps|preparation|how to (?:make|cook)(?: it| them| this)?|metode|instruksies",
  tips: "tips?|notes?",
  skip: "macros?|nutrition(?:al)?(?: info(?:rmation)?| facts)?|calories"
};
const ANY_HEADING = Object.values(HEADINGS).join("|");
const MAIN_HEADING = `${HEADINGS.ingredients}|${HEADINGS.steps}`;
const BEFORE_HEADING = "(?:here(?:['’]s| is| are)\\s+)?(?:the\\s+|all\\s+)?";
const AFTER_HEADING = "(?:\\s*\\([^)]*\\))?(?:\\s+(?:for|per)\\s[^:]{1,40})?"; // "(serves 4)", "for the sauce"

const HEADING_LINE = new RegExp(`^${BEFORE_HEADING}(${ANY_HEADING})${AFTER_HEADING}\\s*(?:[:–—-]\\s*$|$|:\\s*(.+)$)`, "i");
const HEADING_INSIDE = new RegExp(`(\\s)((?:${ANY_HEADING})${AFTER_HEADING}\\s*:)`, "gi");
// Without a colon it has to be followed by a list, such as "Ingredients 200g pasta"
const HEADING_BEFORE_LIST = new RegExp(`(^|\\s)(${MAIN_HEADING})\\s+(?=[•▪●✅*-]|\\p{N})`, "giu");
const HEADING_BEFORE_ARROW = new RegExp(`(^|\\s)(${MAIN_HEADING})\\s*[👇⬇]`, "giu");

const COOKING_WORD = new RegExp(
  "^(?:then |next,? |now |first,? |finally,? |in an? |to (?:make|serve)|(?:pre-?heat|heat|boil|simmer|fry|stir|saut[eé]|" +
  "bake|roast|grill|air ?fry|cook|add|mix|combine|whisk|beat|blend|fold|knead|pour|place|put|season|marinate|coat|toss|" +
  "chop|slice|dice|cut|peel|grate|mince|melt|bring|reduce|remove|transfer|drain|rinse|cover|let|leave|rest|chill|" +
  "refrigerate|freeze|serve|garnish|top|sprinkle|spread|roll|shape|form|divide|brush|drizzle|set|turn|flip|sear|" +
  "brown|toast|steam|strain|mash|layer|assemble|repeat|allow|take|use|make|prepare|stuff|squeeze|wash|pat|line|grease)\\b)",
  "i"
);
const NUMBERED = /^(?:step\s*)?\d{1,2}\s*[.):]\s+/i;
const AMOUNT_LINE = /^(?:\p{N}|(?:an?\s+)?(?:pinch|handful|dash|splash|drizzle|knob|bunch|few|cup|can|tin|clove)\b)|\bto taste$/iu;
const NOT_AN_AMOUNT = /^\d+[\s-]*(?:min(?:ute)?s?|hours?|days?|ingredients?|steps?|ways?|reasons?|calories|kcal|people|servings?)\b/i;

// Lines about the post and not about the food
const ABOUT_POST = /^(?:follow (?:me|us|for|my|along|@)|save (?:this|it for)|share this|comment\b|tag (?:a|someone|me|us)\b|dm me|like and|enjoy\W*$)|\blink in (?:my |the )?bio/i;
const ABOUT_RECIPE = /^(?:serves|servings?|makes|yields?|(?:prep|cook|total)(?:ing|aration)?\s*time)\b\s*:?\s*(?:about\s+)?\d/i;

// Words after a comma that belong to the ingredient before it, as in "1 onion, diced"
const BELONGS_BEFORE = /^(?:(?:(?:finely|roughly|freshly|thinly)\s+)?(?:chopped|diced|sliced|minced|grated|crushed|peeled|melted|softened|cubed|halved|drained|rinsed|shredded|beaten|divided|cooked)(?:\s+(?:and|into|in|or)\b.*)?|to taste|optional|at room temp.*|cut (?:in|into)\b.*)$/i;

// Returns { name, ingredients, sections }, or null when the caption has no recipe
function readCaption(caption) {
  const blocks = toBlocks(caption);
  const recipe = { name: "", ingredients: [], sections: [] };
  const has = kind => blocks.some(block => block.kind === kind);
  const hasHeadings = has("ingredients") || has("steps");

  blocks.forEach(block => {
    if (block.kind === "ingredients") {
      readIngredients(block.lines, recipe);
    } else if (block.kind === "steps") {
      readSteps(block.lines, recipe, "");
    } else if (block.kind === "tips") {
      readSteps(block.lines, recipe, "Tips");
    } else if (block.kind === "start" && !has("ingredients")) {
      const filled = block.lines.filter(line => line.text);
      if (filled.length === 1) {
        block.lines = splitLongLine(filled[0].raw);
      }
      readWithoutHeadings(block.lines, recipe);
    }
  });

  recipe.sections = recipe.sections.filter(section => section.steps.length);
  const steps = recipe.sections.flatMap(section => section.steps);

  // Without headings, one line that looks right is not enough to call it a recipe
  const found = hasHeadings
    ? recipe.ingredients.length || steps.length
    : recipe.ingredients.length > 1 || steps.length > 2;
  if (!found) {
    return null;
  }

  recipe.name = findName(blocks[0].lines);
  return recipe;
}

// Cuts the caption at its headings. The first block is what comes before any heading.
function toBlocks(caption) {
  const blocks = [{ kind: "start", lines: [] }];

  tidy(caption).split("\n").forEach(raw => {
    const line = cleanLine(raw);
    const block = blocks[blocks.length - 1];
    const heading = line.text.match(HEADING_LINE);

    if (!heading) {
      block.lines.push(line);
      return;
    }

    const kind = Object.keys(HEADINGS).find(key => new RegExp(`^(?:${HEADINGS[key]})$`, "i").test(heading[1]));
    // What follows on the same line can hold the whole list
    blocks.push({ kind, lines: heading[2] ? splitLine(kind, heading[2]) : [] });
  });

  blocks.forEach(block => {
    const filled = block.lines.filter(line => line.text);
    if (filled.length === 1 && block.kind !== "start") {
      block.lines = splitLine(block.kind, filled[0].raw);
    }
  });
  return blocks;
}

// Puts headings on their own line. Captions often arrive as one long line.
function tidy(caption) {
  const startsBig = heading => /^\p{Lu}/u.test(heading);

  return caption
    .replace(/\r\n?|\u2028|\u2029/g, "\n")
    .replace(/[\u200b\u2060-\u2064\u2800\ufeff]/g, "") // invisible signs used to make empty lines
    .replace(/[\u00a0\u202f\u2009]/g, " ")
    .replace(/(\d)\ufe0f?\u20e3/g, "$1. ") // 1️⃣
    .replace(HEADING_BEFORE_ARROW, "\n$2:\n")
    .replace(HEADING_INSIDE, (all, space, heading) => (startsBig(heading) ? `\n${heading}` : all))
    .replace(HEADING_BEFORE_LIST, (all, space, heading) => (startsBig(heading) ? `\n${heading}:\n` : all));
}

// Removes bullets, hashtags and emoji from the ends of a line
function cleanLine(raw) {
  const text = raw
    .replace(/(?:\s*#[\p{L}\p{N}_]+)+\s*$/u, "")
    .replace(/#(?=\p{L})/gu, "")
    .replace(/^[^\p{L}\p{N}("'“‘@]+/u, "")
    .replace(/[\s\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u200d\ufe0f]+$/u, "");
  const skip = ABOUT_POST.test(text) || /^step\s*\d+\W*$/i.test(text);

  return { raw, text: skip ? "" : text, isBullet: /^\s*[•▪●◦✅*–-]/.test(raw) };
}

function splitLine(kind, text) {
  const parts = kind === "ingredients" ? splitIngredients(text) : splitSteps(text);
  return parts.map(cleanLine);
}

// A whole recipe on one line. Three amounts in a sentence make it a list of ingredients.
function splitLongLine(text) {
  return splitSteps(text).flatMap(sentence => {
    const parts = COOKING_WORD.test(sentence) ? [] : splitIngredients(sentence);
    return parts.filter(part => isAmount(cleanLine(part).text)).length > 2 ? parts : [sentence];
  }).map(cleanLine);
}

function splitIngredients(text) {
  const bullets = text.split(/\s*[•▪●◦✅✔☑]\ufe0f?\s*|\s+[-–*]\s+/).filter(part => part.trim());
  if (bullets.length > 2) {
    return bullets;
  }

  // Finds the commas and the amounts, but not those inside brackets
  const commas = [];
  const amounts = [];
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    depth += text[i] === "(" ? 1 : text[i] === ")" && depth ? -1 : 0;
    if (depth) {
      continue;
    }
    if (/[,;]/.test(text[i]) && !/\d/.test(text[i + 1] || "")) {
      commas.push(i);
    }
    // In "1 1/2", "2 x 400g" and "2 to 3" the second number belongs to the first
    const before = text.slice(0, i);
    const startsItem = /^(?:\p{N}|(?:Salt|Pepper|Olive oil|Pinch|Handful)\b)/u.test(text.slice(i));
    if (startsItem && /\s$/.test(before) && !/(?:\p{N}|[-–+&/~]|\b(?:x|to|or|and|about|plus)|×)\s+$/iu.test(before)) {
      amounts.push(i);
    }
  }

  const followsComma = i => /[,;]\s*$/.test(text.slice(0, i));
  if (!commas.length || !amounts.every(followsComma)) {
    return cutAt(text, amounts).map(part => part.replace(/[\s,;]+$/, ""));
  }

  return cutAt(text, commas.map(i => i + 1)).reduce((list, part) => {
    const plain = part.replace(/[\s,;]+$/, "").trim();
    if (list.length && BELONGS_BEFORE.test(plain)) {
      list[list.length - 1] += `, ${plain}`;
    } else {
      list.push(plain);
    }
    return list;
  }, []);
}

function splitSteps(text) {
  if (NUMBERED.test(text.trim())) {
    return text.split(/\s+(?=(?:step\s*)?\d{1,2}[.):]\s+\D)/i).map(part => part.replace(/([.!])\s*enjoy\W*$/i, "$1"));
  }
  return text.replace(/([.!?])\s+(?=\p{Lu})/gu, "$1\n").split("\n");
}

function cutAt(text, places) {
  return [0, ...places].map((place, i) => text.slice(place, places[i])).filter(part => part.trim());
}


function readIngredients(lines, recipe) {
  let inSteps = false;

  lines.forEach(({ text }) => {
    if (!text || ABOUT_RECIPE.test(text) || (!inSteps && isPartTitle(text))) {
      return;
    }
    const plain = text.replace(NUMBERED, "");
    if (inSteps || isStep(plain)) {
      inSteps = true; // the writer left out the heading for the steps
      readSteps([{ text }], recipe, null);
    } else if (isAmount(plain) || (!/[!?]$/.test(plain) && countWords(plain) < 9)) {
      recipe.ingredients.push(plain);
    }
  });
}

// "title" starts a new part. null adds to the part that is there.
function readSteps(lines, recipe, title) {
  if (title !== null || !recipe.sections.length) {
    recipe.sections.push({ title: title || "", steps: [] });
  }

  lines.forEach(({ text }) => {
    if (!text || ABOUT_RECIPE.test(text)) {
      return;
    }
    if (isPartTitle(text)) {
      recipe.sections.push({ title: text.replace(/\s*:$/, ""), steps: [] });
      return;
    }
    recipe.sections[recipe.sections.length - 1].steps.push(text.replace(NUMBERED, ""));
  });
}

function readWithoutHeadings(lines, recipe) {
  let last = ""; // what the line before this one was

  lines.forEach(line => {
    const plain = line.text.replace(NUMBERED, "");

    if (!plain || ABOUT_RECIPE.test(plain) || isPartTitle(plain)) {
      last = "";
    } else if (isAmount(plain)) {
      last = "ingredient";
    } else if (isStep(plain) || plain !== line.text) {
      last = "step";
    } else if (line.isBullet) {
      last = "ingredient";
    } else if (last === "ingredient" && countWords(plain) > 5) {
      last = "";
    }

    line.used = Boolean(last);
    if (last === "ingredient") {
      recipe.ingredients.push(plain.replace(/\.$/, ""));
    } else if (last === "step") {
      readSteps([line], recipe, null);
    }
  });
}

function isAmount(text) {
  return AMOUNT_LINE.test(text) && !NOT_AN_AMOUNT.test(text) && countWords(text) < 15;
}

function isStep(text) {
  return COOKING_WORD.test(text) && countWords(text) > 2;
}

// "Sauce:" or "For the sauce"
function isPartTitle(text) {
  return countWords(text) < 7 && (text.endsWith(":") || /^for the [^.,!?\d]+$/i.test(text));
}

function countWords(text) {
  return text.split(/\s+/).filter(Boolean).length;
}

// The first sentence, which is usually the name of the dish
function findName(lines) {
  const first = lines.find(line => line.text && !line.used && !/^(?:the )?(?:full )?recipe\W*$/i.test(line.text));
  if (!first) {
    return "";
  }
  const name = first.text
    .replace(/^recipe\s*:\s*/i, "")
    .split(/[.!?]+(?:\s|$)/)[0]
    .replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f]/gu, "")
    .replace(/\s*\([^)]*\)?\s*$/, "")
    .replace(/[\s.:,–-]+$/, "")
    .replace(/\s+/g, " ");
  return name.length > 70 ? `${name.slice(0, 69).replace(/\s+\S*$/, "")}…` : name;
}
