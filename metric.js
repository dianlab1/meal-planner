// Turns imperial amounts in a recipe into metric ones, such as "1 lb beef" into "450 g beef".
// Recipes stay saved the way the site wrote them. Only what you see is converted.
// Cups and spoons stay as they are, because metric kitchens use them too.

const FRACTIONS = {
  "½": "1/2", "⅓": "1/3", "⅔": "2/3", "¼": "1/4", "¾": "3/4", "⅙": "1/6", "⅚": "5/6",
  "⅛": "1/8", "⅜": "3/8", "⅝": "5/8", "⅞": "7/8"
};
const SIGN = `[${Object.keys(FRACTIONS).join("")}]`;

// 2, 2.5, 1/2, ½, 1½, 1 1/2, 1-1/2, 1 and 1/2
const NUMBER = `(?:\\d+(?:\\s+and\\s+|\\s+|-)\\d+[/⁄]\\d+|\\d+(?:\\s+and\\s+|\\s+)?${SIGN}|\\d+[/⁄]\\d+|${SIGN}|\\d+(?:\\.\\d+)?)`;
const DEGREE = "[°º˚]";

// Between two numbers: "2-3", "2 to 3", "8- or 9", "350°-375°" or "9 x 13", "9-inch by 13"
const RANGE = `\\s*${DEGREE}?-?\\s*(?:[-–—]|\\bto\\b|\\bor\\b)\\s*`;
const TIMES = `(?:[\\s-]*(?:inch(?:es)?|["″]|cm))?\\s*(?:x|×|\\bby\\b)\\s*`;

// The first unit that fits is used. "size" is how many g, ml or cm one of it is.
const UNITS = [
  { is: "volume", size: 29.574, words: "fl(?:uid)?\\.?\\s*(?:oz|ounces?)\\.?" },
  { is: "weight", size: 453.592, words: "(?:pounds?(?!\\s+cake)|lbs?\\.?)" },
  { is: "weight", size: 28.35, words: "(?:ounces?|oz\\.?)" },
  { is: "weight", size: 113.4, words: "sticks?(?=[^,.;/]{0,30}\\bbutter)" },
  { is: "volume", size: 946.35, words: "(?:quarts?|qts?\\.?)" },
  { is: "volume", size: 473.18, words: "(?:pints?|pts?\\.?)" },
  { is: "volume", size: 3785.4, words: "(?:gallons?|gal\\.?)" },
  { is: "length", size: 2.54, words: "(?:inch(?:es)?|-in\\b\\.?|[\"″])" },
  { is: "heat", size: 1, words: `(?:(?:${DEGREE}|degrees?|deg\\.?)\\s*)?f(?:ahrenheit)?` },
  { is: "weight", metric: true, words: "(?:g|gr|gms?|grams?|kgs?|kilos?|kilograms?)" },
  { is: "volume", metric: true, words: "(?:mls?|l|cl|dl|(?:milli)?lit(?:er|re)s?)" },
  { is: "length", metric: true, words: "(?:cms?|mm|(?:centi|milli)met(?:er|re)s?)" },
  { is: "heat", metric: true, words: `(?:(?:${DEGREE}|degrees?|deg\\.?)\\s*)?c(?:elsius)?` },
  // No letter after it. Only an oven in Fahrenheit is this hot.
  { is: "heat", size: 1, words: `(?:${DEGREE}|degrees?)`, bare: true }
];

const AMOUNT = new RegExp(
  `(${NUMBER}(?:(?:${RANGE}|${TIMES})${NUMBER})*)[\\s-]*?(?:${UNITS.map(unit => `(${unit.words})`).join("|")})(?![a-z])`,
  "gi"
);
const SPLIT = new RegExp(`(${NUMBER})`, "gi");

function toMetric(text) {
  const amounts = findAmounts(text);
  let result = "";
  let from = 0;

  for (let i = 0; i < amounts.length; i++) {
    const now = amounts[i];
    const next = amounts[i + 1];
    const between = next ? text.slice(now.end, next.start) : "";

    // "1 lb 8 oz" is one amount
    if (next && now.size > next.size && now.is === "weight" && next.is === "weight" && /^\s*(?:and|,)?\s*$/.test(between)) {
      result += text.slice(from, now.start) + writeAmount("weight", [now.numbers[0] * now.size + next.numbers[0] * next.size]);
      from = next.end;
      i++;
      continue;
    }

    // "500 g / 1 lb" or "1 lb (450 g)" already has the metric amount, so only that one stays
    const inBrackets = /^\s*\(\s*(?:about|approx\.?|or|~)?\s*$/i.test(between);
    const sameThing = next && Boolean(now.metric) !== Boolean(next.metric) && areAlike(now, next) &&
      (/^\s*(?:\/|\||=|,?\s*\bor\b)\s*$/i.test(between) || (inBrackets && /^\s*[),;/]/.test(text.slice(next.end))));

    if (sameThing) {
      const metric = now.metric ? now : next;
      result += text.slice(from, now.start) + text.slice(metric.start, metric.end);
      from = next.end;
      if (inBrackets) {
        // Keeps the rest of the brackets, such as "(450 g, about 2 cups)"
        const rest = text.slice(from).match(/^\s*(\)|[,;/]\s*)/);
        from += rest[0].length;
        result += rest[1] === ")" ? "" : " (";
      }
      i++;
      continue;
    }

    result += text.slice(from, now.start) + (now.metric ? text.slice(now.start, now.end) : now.converted);
    from = now.end;
  }

  return result + text.slice(from);
}

function findAmounts(text) {
  const amounts = [];

  for (const match of text.matchAll(AMOUNT)) {
    const unit = UNITS[match.slice(2).findIndex(Boolean)];
    const parts = match[1].split(SPLIT); // text, number, text, number, text
    const numbers = parts.filter((part, i) => i % 2).map(readNumber);
    const last = numbers[numbers.length - 1];
    const amount = { ...unit, numbers, start: match.index, end: match.index + match[0].length };

    // "1 1/4-ounce package" is one small package, not 1¼ ounces
    const packs = match[0].match(/^\d+\s+(?=(\d+\/\d+)-(?:oz|ounce))/i);
    if (packs && /^\s*(?:package|packet|envelope|sachet)/i.test(text.slice(amount.end))) {
      const number = match[0].match(/\d+\/\d+/)[0];
      amount.start += packs[0].length;
      parts.splice(0, parts.length, "", number, "");
      numbers.splice(0, numbers.length, readNumber(number));
    }

    if (unit.is === "heat") {
      const hasSign = /°|º|˚|deg|fahr|cels/i.test(match[0]);
      if ((!hasSign && last < 100) || (unit.bare && (last < 275 || last === 360))) {
        continue;
      }
    }

    // The dot in "Weigh 1 lb." ends the sentence, and is not part of the unit
    if (match[0].endsWith(".") && /^(?:\s*$|\s+[A-Z])/.test(text.slice(amount.end))) {
      amount.end -= 1;
    }

    if (!unit.metric) {
      amount.converted = convert(unit, parts, numbers);
    }
    amounts.push(amount);
  }

  return amounts;
}

function convert(unit, parts, numbers) {
  const isTimes = parts.slice(1, -1).some((part, i) => i % 2 && /x|×|by/i.test(part));
  const sizes = numbers.map(number => (unit.is === "heat" ? (number - 32) / 1.8 : number * unit.size));

  if (!isTimes) {
    return writeAmount(unit.is, sizes);
  }
  if (unit.is === "length") {
    return `${sizes.map(size => round(size, size < 10 ? 0.5 : 1)).join(" x ")} cm`;
  }
  // "2 x 14 oz cans": the first number counts the cans
  return parts.slice(0, -2).join("") + writeAmount(unit.is, sizes.slice(-1));
}

function readNumber(text) {
  const plain = text
    .replace(new RegExp(SIGN, "g"), sign => ` ${FRACTIONS[sign]}`)
    .replace("⁄", "/")
    .replace(/and|-/gi, " ");

  return plain.trim().split(/\s+/).reduce((sum, part) => {
    const [top, bottom = 1] = part.split("/").map(Number);
    return sum + top / bottom;
  }, 0);
}

function areAlike(a, b) {
  const kinds = [a.is, b.is];
  return a.is === b.is || (kinds.includes("weight") && kinds.includes("volume")); // "8 oz / 240 ml"
}

// Writes one size, or a range such as "450–900 g"
function writeAmount(is, sizes) {
  const written = sizes.map(size => writeSize(is, size));
  const [first, last] = [written[0], written[written.length - 1]];

  if (first.join() === last.join()) {
    return last.join("");
  }
  return `${first[1] === last[1] ? first[0] : first.join("")}–${last.join("")}`;
}

// Rounds to amounts that are easy to measure
function writeSize(is, size) {
  if (is === "heat") {
    return [round(size, size < 120 ? 1 : 10), "°C"]; // meat needs the exact degree, an oven doesn't
  }
  if (is === "length") {
    return size < 1 ? [round(size * 10, 1), " mm"] : [round(size, size < 2 ? 0.1 : size < 10 ? 0.5 : 1), " cm"];
  }
  if (size >= 995) {
    return [round(size / 1000, 0.1), is === "weight" ? " kg" : " L"];
  }
  return [round(size, size < 20 ? 1 : size < 250 ? 5 : 10), is === "weight" ? " g" : " ml"];
}

function round(number, step) {
  return Number((Math.round(number / step) * step).toFixed(1));
}
