// Demo mode: simulated answers for when there is no Gemini key at all.
//
// Each function returns the same JSON shape that the matching prompt asks Gemini
// for, and builds it from the real input (crawled text, brief, campaign, format).
// It never runs after a provider error: those are shown to the user instead.

const STOPWORDS = new Set(`all few how off own see the and are but can did for get has had her him his its let may non not now one our out put say she too two use via was way who why yet you about after again also and any are because been before being below between both but can come could did does
doing down during each every few first for from further get has have having here home how into its just keep like made make makes making
more most much need new not now off once one only open other our out over own page read same see shop should some such take than that the
their them then there these they this those through too under until use used using very want was way well were what when where which while
who why will with work would you your yours contact menu search sign login cart story journal care made slow small nothing always never
quite meant single per set day today left right three four five week month year time people things`.split(/\s+/));

const VALUE_WORDS = {
  Craftsmanship: ["handmade", "by hand", "craft", "artisan", "studio", "handcrafted"],
  Sustainability: ["sustain", "renewable", "recycl", "plastic", "eco", "carbon", "reuse"],
  Community: ["community", "together", "neighbour", "neighbor", "local", "members"],
  Innovation: ["innovat", "technology", "platform", "ai", "cutting-edge", "software"],
  Quality: ["quality", "premium", "finest", "durable", "lasting"],
  Trust: ["trust", "secure", "reliable", "guarantee", "certified"],
  Simplicity: ["simple", "easy", "effortless", "minimal", "quick"],
  Wellbeing: ["wellness", "health", "ritual", "calm", "mindful", "care"],
  Performance: ["fast", "performance", "scale", "power", "speed"],
  Creativity: ["creative", "design", "colour", "color", "art", "imagination"],
};
const TONE_WORDS = {
  Warm: ["morning", "home", "warm", "favourite", "favorite", "hand", "family"],
  Playful: ["fun", "play", "joy", "party", "yay"],
  Bold: ["bold", "power", "ultimate", "unleash", "fearless"],
  Professional: ["enterprise", "solutions", "clients", "business", "industry"],
  Honest: ["honest", "no two", "simple", "plain", "patience", "ordinary"],
  Confident: ["leading", "best", "trusted", "proven"],
  Friendly: ["you", "your", "we", "our"],
};
const AESTHETIC_WORDS = {
  Earthy: ["clay", "earth", "terracotta", "natural", "wood", "stone"],
  Handcrafted: ["handmade", "by hand", "craft", "artisan"],
  Minimal: ["simple", "minimal", "clean", "quiet"],
  Vibrant: ["colourful", "colorful", "vibrant", "bright", "bold"],
  Modern: ["modern", "digital", "platform", "smart", "future"],
  Elegant: ["elegant", "luxury", "refined", "timeless"],
};

const count = (text, needle) => text.split(new RegExp(`\\b${needle}`)).length - 1;

function rank(text, lexicon, amount, fallback) {
  const lower = text.toLowerCase();
  const found = Object.entries(lexicon)
    .map(([label, words]) => [label, words.reduce((sum, w) => sum + count(lower, w), 0)])
    .filter(([, score]) => score > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([label]) => label);
  return [...new Set([...found, ...fallback])].slice(0, amount);
}

export function keywordsOf(text, amount = 6, exclude = "") {
  const skip = exclude.toLowerCase();
  const counts = new Map();
  for (const word of text.toLowerCase().match(/[a-z][a-z-]{2,}/g) || []) {
    if (STOPWORDS.has(word) || skip.includes(word)) continue;
    counts.set(word, (counts.get(word) || 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, amount).map(([word]) => word);
}

const titleCase = (text) =>
  text.split(/\s+/).map((w, i) => (i && /^(a|an|and|for|from|in|of|on|or|the|to|with|by)$/i.test(w) ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1))).join(" ");
const words = (text, max) => {
  const parts = text.trim().split(/\s+/);
  return parts.length <= max ? text.trim() : parts.slice(0, max).join(" ").replace(/[,;:]$/, "");
};
const clean = (text) => (text || "").replace(/\s+/g, " ").trim();
const domainOf = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

const siteText = (meta) => clean([meta.title, meta.description, meta.h1, ...(meta.h2s || []), ...(meta.h3s || []), meta.siteText || meta.fullText].filter(Boolean).join(" "));

/** The thing a brand mostly talks about, e.g. "stoneware". */
const mainKeyword = (meta, name) => keywordsOf(siteText(meta), 1, name)[0] || "everyday essentials";

/** Website brand DNA. Schema: summary, tagline, tone[2], values[3], aesthetic[2]. */
export function demoWebsiteDna(meta, name) {
  const text = siteText(meta);
  const values = rank(text, VALUE_WORDS, 3, ["Quality", "Trust", "Simplicity"]);
  const headline = clean(meta.h1).replace(/[.!]$/, "");
  const size = headline.split(" ").length;
  return {
    summary: words(clean(meta.description || meta.ogDescription || meta.firstParagraph || `${name} shares its ${mainKeyword(meta, name)} online.`), 22).replace(/[.,]?$/, "."),
    tagline: headline && size >= 4 && size <= 8 ? headline : `${titleCase(mainKeyword(meta, name))} made for your everyday life`,
    tone: rank(text, TONE_WORDS, 2, ["Friendly", "Professional"]),
    values,
    aesthetic: rank(text, AESTHETIC_WORDS, 2, ["Modern", "Minimal"]),
  };
}

/** Instagram posts, built from the brand's own crawled images and text. */
export function demoInstagramPosts(meta, images, name) {
  const lines = [...new Set([...(meta.sentences || []), ...(meta.allParagraphs || [])])].filter((l) => l.length > 30 && l.length < 180);
  const tags = keywordsOf(siteText(meta), 4, name).map((k) => `#${k.replace(/-/g, "")}`);
  const photos = images.filter((i) => i.type !== "logo" && i.type !== "icon" && (i.width || 300) >= 300);
  return photos.slice(0, 9).map((image, i) => ({
    shortcode: `demo_${i + 1}`,
    url: null,
    thumbnail: image.src,
    caption: `${lines[i % (lines.length || 1)] || meta.description || name} ${tags.slice(0, 3).join(" ")}`,
    taken_at: null,
    media_urls: [image.src],
  }));
}

/** Instagram DNA. Schema: summary, tagline, tone[2], values[3], aesthetic[2], topics[5]. */
export function demoInstagramDna(meta, posts, name) {
  const text = `${posts.map((p) => p.caption).join(" ")} ${siteText(meta)}`;
  const topics = [...new Set([...(meta.headings || meta.h3s || []), ...keywordsOf(text, 6, name).map(titleCase)])].slice(0, 5);
  return {
    summary: `${name} shares ${topics.slice(0, 2).join(" and ").toLowerCase()} posts with a close look at how things are made.`,
    tagline: `Real moments from inside ${name}`,
    tone: rank(text, TONE_WORDS, 3, ["Friendly", "Honest"]).slice(-2),
    values: rank(text, VALUE_WORDS, 4, ["Community", "Creativity", "Quality"]).slice(-3),
    aesthetic: rank(text, AESTHETIC_WORDS, 2, ["Natural", "Minimal"]),
    topics,
  };
}

/** Overall DNA. Schema: summary, tagline, tone[2-3], values[3-4], aesthetic[2-3], sources. */
export function demoOverallDna(website, instagram) {
  const merge = (key, max) => [...new Set([...(website?.[key] || []), ...(instagram?.[key] || [])])].slice(0, max);
  return {
    summary: website?.summary || instagram.summary,
    tagline: website?.tagline || instagram.tagline,
    tone: merge("tone", 3),
    values: merge("values", 4),
    aesthetic: merge("aesthetic", 3),
    sources: { website: true, instagram: true },
  };
}

/** Three campaign ideas. Schema: { campaigns: [{ id, angle, title, subtitle }] }. */
export function demoSuggestions(brand) {
  const keyword = titleCase(mainKeyword(brand.meta, brand.name));
  const [first, second = "care"] = brand.values.toLowerCase().split(", ");
  const product = (brand.meta.headings || brand.meta.h3s || []).find((h) => h.split(" ").length <= 3) || keyword;
  return [
    { id: 1, angle: "educate", title: `How to Choose ${keyword} That Lasts`, subtitle: `Simple, practical tips from ${brand.name} that make ${keyword.toLowerCase()} easier to choose and enjoy.` },
    { id: 2, angle: "inspire", title: `The People and Craft Behind ${brand.name}`, subtitle: `A look at the ${first} and ${second} that go into everything we make.` },
    { id: 3, angle: "promote", title: `Meet the ${product}, Made for You`, subtitle: `Show why the ${product} earns its place, then invite people to try it today.` },
  ];
}

const ANGLE_HINTS = {
  educate: /\b(tips?|how to|guide|learn|teach|explain|educat\w*|advice|care for|mistakes)\b/i,
  inspire: /\b(story|stories|behind|community|mission|values|journey|inspir\w*|founders?|craft)\b/i,
};

/** The subject of a brief: "Launch our autumn candle collection with ..." -> "Autumn Candle Collection". */
export function topicOf(text) {
  const openers = [
    /^please\s+/i,
    /^(i|we)\s+(want|need|would like)\s+(to\s+)?/i,
    /^(create|make|run|launch|promote|announce|introduc(e|ing)|advertise|build|share|show|tell|explain|teach|meet|start|write|give|sell|get)\s+/i,
    /^(people|customers|everyone)\s+/i,
    /^(a|an|the|our|my|your|some)\s+/i,
    /^(simple|quick|useful|practical|short)\s+(?=tips|guide|advice)/i,
    /^(campaign|ads?|posts?|tips|advice|ideas|guide|story|stories|people and craft)\s+(for|about|on|to|of|behind)\s+/i,
    /^(how to\s+)?(choos|look|car|clean|us)(e|ing|k)?\s*(after|for)?\s+/i,
  ];
  let topic = clean(text);
  for (let before = ""; before !== topic; ) {
    before = topic;
    for (const opener of openers) topic = topic.replace(opener, "");
  }
  topic = topic.split(/[.,;:!?]|\s(?:with|for|to|that|so|because|and show|using|before|in time)\s/i)[0];
  return titleCase(words(topic || text, 4));
}

/** Campaign from a brief. Schema: { title, subtitle, angle }. */
export function demoCampaign(input, brand) {
  const angle = Object.keys(ANGLE_HINTS).find((a) => ANGLE_HINTS[a].test(input)) || "promote";
  const topic = topicOf(input);
  const tone = brand.tone.split(", ")[0].toLowerCase();
  return {
    title: { educate: `A Simple Guide to ${topic}`, inspire: `The Story Behind ${topic}`, promote: `Introducing the ${topic}` }[angle],
    subtitle: {
      educate: `Share ${tone}, useful advice about ${topic.toLowerCase()} that builds trust in ${brand.name}.`,
      inspire: `Tell the ${tone} story of ${topic.toLowerCase()} and help people feel closer to ${brand.name}.`,
      promote: `Invite customers to discover the ${topic.toLowerCase()} with ${tone} messages that sound like ${brand.name}.`,
    }[angle],
    angle,
  };
}

const HEADLINES = {
  educate: (c) => [`${c.topic}, made simple`, `What to know about ${c.keyword}`, `Choose ${c.keyword} that lasts`, `Your ${c.keyword} guide`, `Small tips, better ${c.keyword}`, `${c.Keyword}, explained`],
  inspire: (c) => [`Made by people who care`, `The story behind ${c.topic}`, `Every detail has a story`, `Made with care, on purpose`, `Meet the people behind it`, `Why we do what we do`],
  promote: (c) => [`Meet the ${c.topic}`, `The ${c.topic} is here`, `Bring home something lasting`, `Your new everyday favourite`, `Made to be used daily`, `${c.Keyword} you will reach for`],
};

/** First option within the limit that this campaign has not used yet. */
function pick(options, limit, used) {
  const fitting = [...new Set(options)].filter((o) => o && o.length <= limit);
  if (!fitting.length) return options[0].slice(0, limit + 1).replace(/\s+\S*$/, "");
  return fitting.find((o) => !used.includes(o)) || fitting[used.length % fitting.length];
}

/** The brand's own sentences, most relevant to the campaign first. */
function sentencesFor(brand, topic) {
  const wanted = keywordsOf(topic, 8).map((w) => w.replace(/s$/, ""));
  const sentences = brand.meta.sentences?.length ? brand.meta.sentences : (brand.meta.allParagraphs || []).flatMap((p) => p.split(/(?<=[.!?])\s+/));
  return [...new Set(sentences.map(clean))]
    .filter((s) => s.length >= 35)
    .map((s, i) => [s, wanted.reduce((n, w) => n + (s.toLowerCase().includes(w) ? 100 : 0), 0) - i])
    .sort((a, b) => b[1] - a[1])
    .map(([s]) => s);
}

/**
 * Ad copy for one placement, within its character limits.
 * Search ads: { headlines[3], descriptions[2] }. Others: { headline, description, cta }.
 */
export function demoCreative({ campaign, brief, brand, spec, isSearch, used = [] }) {
  const limits = spec.charLimits;
  const angle = HEADLINES[campaign.angle] ? campaign.angle : "promote";
  const keyword = brief?.productName?.toLowerCase() || mainKeyword(brand.meta, brand.name);
  const topic = brief?.productName ? titleCase(brief.productName) : topicOf(campaign.name.replace(/, Made for You$/i, "").replace(/ That Lasts$/i, ""));
  const context = { topic, keyword, Keyword: titleCase(keyword), name: brand.name };
  const headlines = HEADLINES[angle](context);

  const own = [brief?.aboutProduct, ...sentencesFor(brand, `${topic} ${campaign.description || ""}`)].filter(Boolean).map(clean);
  const descriptions = [...own.slice(0, 6), `Discover ${topic} from ${brand.name}.`, `${brand.name}: ${brand.values.toLowerCase()} in everything we do.`];

  if (isSearch) {
    const pool = [`${brand.name} ${context.Keyword}`, ...headlines, `Shop ${brand.name}`, `Explore ${brand.name}`].filter((h) => h.length <= limits.headline);
    const texts = [...own, `Discover ${topic} from ${brand.name}. See the full range online.`, `${brand.name}: ${brand.values.toLowerCase()} in everything we do.`].filter((d) => d.length <= limits.description);
    return { headlines: [...new Set(pool)].slice(0, 3), descriptions: [...new Set(texts)].slice(0, 2) };
  }

  const sells = /\b(shop|cart|buy|checkout|store)\b/i.test(siteText(brand.meta));
  const ctas = {
    educate: ["Read the guide", "Learn more"],
    inspire: ["See our story", "Explore"],
    promote: sells ? ["Shop now", "Shop the collection"] : ["Get started", "Try it today"],
  }[angle];
  return {
    headline: pick(headlines, limits.headline, used.map((c) => c.headline)),
    description: pick(descriptions, limits.description, used.map((c) => c.description)),
    cta: brief?.ctaText || ctas[used.length % 2],
  };
}

export { domainOf };
