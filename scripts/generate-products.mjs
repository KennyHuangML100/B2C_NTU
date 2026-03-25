import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const OUTPUT_FILE = path.join(ROOT, "assets", "data", "products.js");
const COLLECTED_AT = "2026-03-24";

const CATEGORY_META = {
  laptop: {
    label: "筆電",
    badge: "Notebook",
    heroTitle: "行動運算精選",
  },
  phone: {
    label: "手機",
    badge: "Smartphone",
    heroTitle: "智慧通訊精選",
  },
};

const SOURCE_META = {
  pchome: {
    label: "PChome 24h",
    shortLabel: "PChome",
    tone: "bronze",
  },
  yahoo: {
    label: "Yahoo 購物",
    shortLabel: "Yahoo",
    tone: "sand",
  },
};

function readText(relativePath) {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8").replace(/^\uFEFF/, "");
}

function readJson(relativePath) {
  return JSON.parse(readText(relativePath));
}

function cleanText(value = "") {
  return String(value)
    .replace(/\\r\\n/g, " ")
    .replace(/\\n/g, " ")
    .replace(/\\t/g, " ")
    .replace(/\r?\n+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/　+/g, " ")
    .trim();
}

function stripBundleTags(value = "") {
  let output = cleanText(value);
  let changed = true;

  while (changed) {
    changed = false;
    const next = output
      .replace(/^[【\[][^】\]]+[】\]]\s*/u, "")
      .replace(/^\([^)]*\)\s*/u, "")
      .trim();

    if (next !== output) {
      output = next;
      changed = true;
    }
  }

  return output;
}

function buildKey(value = "") {
  return stripBundleTags(value)
    .toLowerCase()
    .replace(/[【】[\]()（）]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "");
}

function canonicalKey(value = "", category = "") {
  let key = buildKey(value);

  if (category === "phone") {
    key = key
      .replace(/智慧型手機/gu, "")
      .replace(/\d+(?:\.\d+)?吋/gu, "")
      .replace(/5g/gu, "")
      .replace(/4g/gu, "")
      .replace(/支援/gu, "");
  }

  if (category === "laptop") {
    key = key
      .replace(/筆電/gu, "")
      .replace(/文書效能/gu, "")
      .replace(/文書/gu, "")
      .replace(/效能/gu, "")
      .replace(/黑色|白色|銀色|藍色|金色|午夜藍|幻彩白|搖滾黑|酷玩銀|蜜誘金/gu, "");
  }

  return key;
}

function slugify(value = "") {
  const slug = cleanText(value)
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "item";
}

function parseScreenSize(text = "") {
  const match = String(text).match(/(\d+(?:\.\d+)?)\s*吋/u);
  return match ? `${match[1]} 吋` : "";
}

function inferBrand(text = "", fallback = "") {
  const value = stripBundleTags(text);
  const tokens = value.toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean);
  const brands = [
    ["APPLE", "Apple"],
    ["IPHONE", "Apple"],
    ["ASUS", "ASUS"],
    ["ACER", "Acer"],
    ["HP", "HP"],
    ["DELL", "Dell"],
    ["MICROSOFT", "Microsoft"],
    ["MOTO", "Motorola"],
    ["MOTOROLA", "Motorola"],
    ["SHARP", "SHARP"],
    ["OPPO", "OPPO"],
    ["SAMSUNG", "Samsung"],
    ["REDMI", "Redmi"],
    ["XIAOMI", "Xiaomi"],
    ["POCO", "POCO"],
    ["VIVO", "vivo"],
    ["REALME", "realme"],
    ["HTC", "HTC"],
    ["NOTHING", "Nothing"],
    ["HONOR", "HONOR"],
    ["LENOVO", "Lenovo"],
  ];

  const found = brands.find(([needle]) => tokens.includes(needle));
  if (found) {
    return found[1];
  }

  const familyMap = [
    [/VIVOBOOK|ZENBOOK|ROG|TUF/iu, "ASUS"],
    [/SWIFT|ASPIRE|NITRO/iu, "Acer"],
    [/INSPIRON/iu, "Dell"],
    [/SURFACE/iu, "Microsoft"],
    [/IPHONE/iu, "Apple"],
  ];
  const family = familyMap.find(([pattern]) => pattern.test(value));
  if (family) {
    return family[1];
  }

  return fallback || value.split(/\s+/)[0] || "品牌";
}

function shouldSkipTitle(title) {
  return /福利品|A\+級|A級|整新|二手|保護殼|手機殼|鏡頭貼|保護貼|充電器|手機支架/u.test(title);
}

function uniqueItems(items, keyGetter, limit) {
  const seen = new Set();
  const unique = [];

  for (const item of items) {
    const key = keyGetter(item);
    if (!key || seen.has(key)) {
      continue;
    }

    seen.add(key);
    unique.push(item);
    if (unique.length === limit) {
      break;
    }
  }

  return unique;
}

function formatSourceUrl(source, rawId) {
  if (source === "pchome") {
    return `https://24h.pchome.com.tw/prod/${rawId}`;
  }
  return rawId;
}

function pchomeImage(pathname) {
  return `https://cs-a.ecimg.tw${pathname}`;
}

function descriptionFromSpecs(category, title, specs, sourceLabel) {
  const lead = specs.slice(0, 3).join("、");

  if (category === "laptop") {
    if (/電競|RTX|Gaming|Nitro|TUF/u.test(title)) {
      return `${title} 以 ${lead || "高效能硬體"} 為主軸，偏向遊戲、剪輯與高負載工作情境。資料來源為 ${sourceLabel}。`;
    }

    if (/OLED|Ultra|AI/u.test(title)) {
      return `${title} 結合 ${lead || "輕薄高解析配置"}，適合行動工作、影像瀏覽與日常多工。資料來源為 ${sourceLabel}。`;
    }

    return `${title} 採用 ${lead || "主流行動運算配置"}，定位在文書、多工與日常娛樂使用。資料來源為 ${sourceLabel}。`;
  }

  if (/iPhone|Galaxy|Pro|AI|摺疊/u.test(title)) {
    return `${title} 著重 ${lead || "旗艦級行動體驗"}，適合拍照、影音與高頻率日常使用。資料來源為 ${sourceLabel}。`;
  }

  return `${title} 以 ${lead || "均衡通訊規格"} 為核心，適合通勤、社群與日常行動娛樂。資料來源為 ${sourceLabel}。`;
}

function buildHighlights(category, title, features) {
  const picked = features.filter(Boolean).slice(0, 3);

  if (picked.length >= 3) {
    return picked;
  }

  if (category === "laptop") {
    return [
      picked[0] || "兼顧行動性與桌面多工效率",
      picked[1] || "適合文書、影音與日常工作場景",
      picked[2] || "提供完整購買來源與價格參考",
    ];
  }

  return [
    picked[0] || "兼顧社群、影音與行動通訊需求",
    picked[1] || "適合日常拍攝與隨身使用情境",
    picked[2] || "整合雙平台來源，方便快速比較",
  ];
}

function normalizeSpecValue(value = "") {
  return cleanText(value)
    .replace(/^Win 11 home$/i, "Windows 11 Home")
    .replace(/^W11$/i, "Windows 11")
    .replace(/^W11S$/i, "Windows 11 S")
    .replace(/^FHD$/i, "FHD")
    .replace(/^WUXGA$/i, "WUXGA");
}

function parsePChomeSpecs(rawTitle, rawDescribe, category) {
  const source = cleanText(rawDescribe || rawTitle);
  const parenMatch = source.match(/\(([^()]+)\)/u);
  const tokens = parenMatch
    ? parenMatch[1]
        .split("/")
        .map((token) => normalizeSpecValue(token))
        .filter(Boolean)
    : [];

  const screen = parseScreenSize(source) || parseScreenSize(rawTitle);
  const specs = [];

  if (category === "laptop") {
    const labels = ["處理器", "記憶體", "儲存", "作業系統", "顯示", "尺寸"];
    const values = tokens.slice(0, 6);

    values.forEach((value, index) => {
      specs.push({ label: labels[index], value });
    });

    if (screen && !specs.some((item) => item.label === "尺寸")) {
      specs.push({ label: "尺寸", value: screen });
    }
  } else {
    const labels = ["記憶體", "儲存", "網路"];
    const values = tokens.slice(0, 3);

    values.forEach((value, index) => {
      specs.push({ label: labels[index], value });
    });

    if (screen) {
      specs.unshift({ label: "螢幕", value: screen });
    }
  }

  return uniqueItems(
    specs.filter((item) => item.value),
    (item) => `${item.label}:${item.value}`,
    6,
  );
}

function parseYahooSpecs(hit, category) {
  const tags = Array.isArray(hit.ec_filtertags) ? hit.ec_filtertags : [];
  const tagMap = new Map();

  for (const tag of tags) {
    const raw = cleanText(tag.item || "");
    const parts = raw.split("_");
    if (parts.length < 2) {
      continue;
    }

    const label = parts[0];
    const value = parts.slice(1).join("_");
    if (!tagMap.has(label) && value) {
      tagMap.set(label, value);
    }
  }

  const specs = [];

  if (category === "laptop") {
    const picks = [
      ["中央處理器型號", "處理器"],
      ["記憶體容量", "記憶體"],
      ["固態硬碟 SSD/eMMC", "儲存"],
      ["螢幕尺寸(吋)", "螢幕"],
      ["作業系統", "作業系統"],
      ["螢幕解析度", "解析度"],
    ];

    picks.forEach(([from, label]) => {
      if (tagMap.has(from)) {
        specs.push({ label, value: tagMap.get(from) });
      }
    });
  } else {
    const picks = [
      ["螢幕尺寸", "螢幕"],
      ["RAM記憶體", "記憶體"],
      ["ROM/內建儲存空間", "儲存"],
      ["處理器型號", "處理器"],
      ["電池容量(mAh)", "電池"],
      ["作業系統", "作業系統"],
    ];

    picks.forEach(([from, label]) => {
      if (tagMap.has(from)) {
        specs.push({ label, value: tagMap.get(from) });
      }
    });
  }

  return uniqueItems(specs, (item) => `${item.label}:${item.value}`, 6);
}

function featureListFromDescription(value = "") {
  return uniqueItems(
    cleanText(value)
      .split(/[、]|　　　/u)
      .map((item) => cleanText(item))
      .filter(Boolean),
    (item) => item,
    5,
  );
}

function pchomeItems(relativePath, category) {
  const raw = readJson(relativePath);
  const mapped = raw.prods
    .map((product) => {
      const title = stripBundleTags(cleanText(product.name));
      const descriptionLine = stripBundleTags(cleanText(product.describe).split(/\r?\n/u)[0] || title);
      const displayTitle = descriptionLine.length > title.length ? descriptionLine : title;

      return {
        rawId: product.Id,
        source: "pchome",
        category,
        title: displayTitle,
        brand: inferBrand(descriptionLine, inferBrand(title)),
        price: Number(product.price) || 0,
        listPrice: Number(product.originPrice) || Number(product.price) || 0,
        image: pchomeImage(product.picB || product.picS || ""),
        url: formatSourceUrl("pchome", product.Id),
        sourceTitle: cleanText(product.describe || product.name),
      };
    })
    .filter((item) => item.title && !shouldSkipTitle(item.title));

  const picked = uniqueItems(mapped, (item) => canonicalKey(item.title, category), 10);

  return picked.map((item, index) => {
    const specs = parsePChomeSpecs(item.title, item.sourceTitle, category);
    const features = buildHighlights(
      category,
      item.title,
      specs.map((entry) => `${entry.label} ${entry.value}`),
    );

    return {
      id: `${item.source}-${category}-${index + 1}-${slugify(item.title)}`,
      title: item.title,
      brand: item.brand,
      category,
      categoryLabel: CATEGORY_META[category].label,
      source: item.source,
      sourceLabel: SOURCE_META[item.source].label,
      sourceShortLabel: SOURCE_META[item.source].shortLabel,
      themeTone: SOURCE_META[item.source].tone,
      price: item.price,
      listPrice: item.listPrice,
      image: item.image,
      url: item.url,
      rating: 4.7,
      badge: `${CATEGORY_META[category].badge} / ${SOURCE_META[item.source].shortLabel}`,
      heroTitle: CATEGORY_META[category].heroTitle,
      description: descriptionFromSpecs(
        category,
        item.title,
        specs.map((entry) => entry.value),
        SOURCE_META[item.source].label,
      ),
      features,
      specs,
      collectedAt: COLLECTED_AT,
    };
  });
}

function yahooItems(relativePath, category) {
  const html = readText(relativePath);
  const matched = html.match(/<script id="isoredux-data"[^>]*>([\s\S]*?)<\/script>/u);

  if (!matched) {
    throw new Error(`Unable to find Yahoo isoredux-data in ${relativePath}`);
  }

  const iso = JSON.parse(matched[1]);
  const hits = iso.search?.ecsearch?.hits || [];
  const mapped = hits
    .map((hit) => {
      const pres = hit.pres_data || {};
      const title = stripBundleTags(cleanText(pres.productname_disp || hit.ec_title || ""));
      return {
        rawId: pres.producturl || hit.ec_item_url || "",
        source: "yahoo",
        category,
        title,
        brand: cleanText(hit.ec_brand || inferBrand(title)),
        price: Number(hit.ec_price) || 0,
        listPrice: Number(hit.ec_listprice) || Number(hit.ec_price) || 0,
        image: cleanText(pres.pictureurl || hit.ec_image || ""),
        url: formatSourceUrl("yahoo", pres.producturl || hit.ec_item_url || ""),
        hit,
      };
    })
    .filter((item) => item.title && !shouldSkipTitle(item.title));

  const picked = uniqueItems(mapped, (item) => canonicalKey(item.title, category), 10);

  return picked.map((item, index) => {
    const specs = parseYahooSpecs(item.hit, category);
    const descriptionFeatures = featureListFromDescription(item.hit.ec_description || "");
    const features = buildHighlights(
      category,
      item.title,
      descriptionFeatures.length ? descriptionFeatures : specs.map((entry) => `${entry.label} ${entry.value}`),
    );

    return {
      id: `${item.source}-${category}-${index + 1}-${slugify(item.title)}`,
      title: item.title,
      brand: item.brand,
      category,
      categoryLabel: CATEGORY_META[category].label,
      source: item.source,
      sourceLabel: SOURCE_META[item.source].label,
      sourceShortLabel: SOURCE_META[item.source].shortLabel,
      themeTone: SOURCE_META[item.source].tone,
      price: item.price,
      listPrice: item.listPrice,
      image: item.image,
      url: item.url,
      rating: Number(item.hit.ec_global_rating) || 4.8,
      badge: `${CATEGORY_META[category].badge} / ${SOURCE_META[item.source].shortLabel}`,
      heroTitle: CATEGORY_META[category].heroTitle,
      description: descriptionFromSpecs(
        category,
        item.title,
        specs.map((entry) => entry.value),
        SOURCE_META[item.source].label,
      ),
      features,
      specs,
      collectedAt: COLLECTED_AT,
    };
  });
}

function buildData() {
  const products = [
    ...pchomeItems("pchome-laptops.json", "laptop"),
    ...pchomeItems("pchome-phones.json", "phone"),
    ...yahooItems("yahoo-laptops.html", "laptop"),
    ...yahooItems("yahoo-phones.html", "phone"),
  ];

  return {
    meta: {
      siteName: "Mercury 3C Select",
      collectedAt: COLLECTED_AT,
      totalProducts: products.length,
      sources: Object.values(SOURCE_META).map((item) => item.label),
      categories: Object.values(CATEGORY_META).map((item) => item.label),
    },
    products,
  };
}

function main() {
  const payload = buildData();
  const output = `window.STORE_PAYLOAD = ${JSON.stringify(payload, null, 2)};\n`;
  fs.writeFileSync(OUTPUT_FILE, output, "utf8");
  console.log(`Generated ${payload.products.length} products to ${OUTPUT_FILE}`);
}

main();
