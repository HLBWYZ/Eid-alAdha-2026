const employeeNameInput = document.getElementById("employeeName");
const previewButton = document.getElementById("previewButton");
const downloadButton = document.getElementById("downloadButton");
const nameOverlay = document.getElementById("nameOverlay");
const statusMessage = document.getElementById("statusMessage");
const cardImage = document.getElementById("cardImage");
const downloadCanvas = document.getElementById("downloadCanvas");
const cardPreview = document.getElementById("cardPreview");
const langArButton = document.getElementById("langArButton");
const langEnButton = document.getElementById("langEnButton");
const translatableNodes = document.querySelectorAll("[data-i18n]");

const IMAGE_FILE_NAME = "imageH.jpeg";
const FONT_FAMILY = "\"Adobe Arabic Bold\", \"Adobe Arabic\", \"Cairo\", Arial, sans-serif";
const DEFAULT_NAMES = {
  ar: "اسم الموظف",
  en: "Employee Name",
};

const translations = {
  ar: {
    eyebrow: "بطاقة معايدة الموظفين",
    title: "بطاقة تهنئة عيد الأضحى",
    description: "اكتب اسم الموظف، ثم اضغط على عرض الاسم لمعاينة البطاقة، وبعدها يمكنك تنزيل الصورة بالاسم في منتصفها.",
    nameLabel: "اسم الموظف",
    namePlaceholder: "اكتب الاسم هنا",
    previewButton: "عرض الاسم",
    downloadButton: "تنزيل الصورة",
    statusReady: "اكتب الاسم ثم اضغط <strong>عرض الاسم</strong> أو نزّل البطاقة مباشرة.",
    statusError: `تعذر تحميل الصورة الآن. أعد تحميل الصفحة أو تأكد من وجود الملف <strong>${IMAGE_FILE_NAME}</strong>.`,
    statusInitial: "اكتب الاسم ثم اضغط <strong>عرض الاسم</strong> وبعدها نزّل البطاقة.",
    statusEmpty: "اكتب اسم الموظف أولًا قبل تنزيل البطاقة.",
    statusPreview: "تم عرض الاسم <strong>{name}</strong> على البطاقة.",
    statusDone: "تم تجهيز البطاقة باسم <strong>{name}</strong> للتنزيل.",
    statusNeedImage: `لا يمكن تنزيل البطاقة قبل إضافة الملف <strong>${IMAGE_FILE_NAME}</strong>.`,
    statusNewTab: "تم فتح البطاقة في تبويب جديد من أجل الحفظ لأن هذا المتصفح لا يدعم التنزيل المباشر.",
  },
  en: {
    eyebrow: "Employee Greeting Card",
    title: "Eid Al Adha Greeting Card",
    description: "Type the employee name, preview it on the card, then download the image with the name centered on the card.",
    nameLabel: "Employee Name",
    namePlaceholder: "Type the name here",
    previewButton: "Preview Name",
    downloadButton: "Download Image",
    statusReady: "Type the name, then click <strong>Preview Name</strong> or download the card directly.",
    statusError: `Unable to load the image right now. Reload the page or make sure <strong>${IMAGE_FILE_NAME}</strong> exists.`,
    statusInitial: "Type the name, click <strong>Preview Name</strong>, then download the card.",
    statusEmpty: "Type the employee name before downloading the card.",
    statusPreview: "The name <strong>{name}</strong> is now shown on the card.",
    statusDone: "The card for <strong>{name}</strong> is ready for download.",
    statusNeedImage: `You cannot download the card before adding <strong>${IMAGE_FILE_NAME}</strong>.`,
    statusNewTab: "The card was opened in a new tab for saving because this browser does not support direct download.",
  },
};

let imageReady = false;
let currentLanguage = "ar";
let currentStatusKey = "statusInitial";
let currentStatusName = "";

function sanitizeName(value) {
  return value.replace(/\s+/g, " ").trim();
}

function getDisplayName() {
  const value = sanitizeName(employeeNameInput.value);
  return value || DEFAULT_NAMES[currentLanguage];
}

function formatMessage(template, replacements = {}) {
  return template.replace(/\{(\w+)\}/g, (_, key) => replacements[key] ?? "");
}

function renderStatus() {
  const template = translations[currentLanguage][currentStatusKey];
  statusMessage.innerHTML = formatMessage(template, { name: currentStatusName });
}

function setStatus(statusKey, name = "") {
  currentStatusKey = statusKey;
  currentStatusName = name;
  renderStatus();
}

function updatePreview() {
  nameOverlay.textContent = getDisplayName();
}

function updateImageState(isReady) {
  imageReady = isReady;
  downloadButton.disabled = !isReady;
  setStatus(isReady ? "statusReady" : "statusError");
}

function updatePreviewRatio() {
  if (!cardImage.naturalWidth || !cardImage.naturalHeight) {
    return;
  }

  const ratio = `${cardImage.naturalWidth} / ${cardImage.naturalHeight}`;
  cardPreview.style.aspectRatio = ratio;
}

function fitFontSize(context, text, maxWidth, initialSize, minSize) {
  let fontSize = initialSize;

  while (fontSize > minSize) {
    context.font = `700 ${fontSize}px ${FONT_FAMILY}`;
    if (context.measureText(text).width <= maxWidth) {
      return fontSize;
    }
    fontSize -= 4;
  }

  return minSize;
}

async function ensureFontsReady() {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }
}

function triggerDownload(url, filename) {
  const downloadLink = document.createElement("a");
  const supportsDownloadAttribute = "download" in HTMLAnchorElement.prototype;
  downloadLink.href = url;
  if (supportsDownloadAttribute) {
    downloadLink.download = filename;
  } else {
    downloadLink.target = "_blank";
  }
  downloadLink.rel = "noopener";
  document.body.appendChild(downloadLink);
  downloadLink.click();
  document.body.removeChild(downloadLink);

  return supportsDownloadAttribute;
}

function canvasToBlob(canvas) {
  return new Promise((resolve) => {
    if (canvas.toBlob) {
      canvas.toBlob(resolve, "image/png");
      return;
    }

    const dataUrl = canvas.toDataURL("image/png");
    const parts = dataUrl.split(",");
    const mime = parts[0].match(/:(.*?);/)[1];
    const binary = atob(parts[1]);
    const length = binary.length;
    const bytes = new Uint8Array(length);

    for (let index = 0; index < length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }

    resolve(new Blob([bytes], { type: mime }));
  });
}

function applyLanguage(language) {
  currentLanguage = language;
  const isArabic = language === "ar";
  document.documentElement.lang = isArabic ? "ar" : "en";
  document.documentElement.dir = isArabic ? "rtl" : "ltr";
  employeeNameInput.placeholder = translations[language].namePlaceholder;

  translatableNodes.forEach((node) => {
    const key = node.dataset.i18n;
    if (translations[language][key]) {
      node.textContent = translations[language][key];
    }
  });

  langArButton.classList.toggle("is-active", isArabic);
  langEnButton.classList.toggle("is-active", !isArabic);
  updatePreview();
  renderStatus();
}

async function downloadCard() {
  const enteredName = sanitizeName(employeeNameInput.value);

  if (!enteredName) {
    setStatus("statusEmpty");
    employeeNameInput.focus();
    return;
  }

  if (!imageReady) {
    setStatus("statusNeedImage");
    return;
  }

  await ensureFontsReady();

  const context = downloadCanvas.getContext("2d");
  downloadCanvas.width = cardImage.naturalWidth;
  downloadCanvas.height = cardImage.naturalHeight;

  context.clearRect(0, 0, downloadCanvas.width, downloadCanvas.height);
  context.drawImage(cardImage, 0, 0, downloadCanvas.width, downloadCanvas.height);

  const maxWidth = downloadCanvas.width * 0.72;
  const fontSize = fitFontSize(
    context,
    enteredName,
    maxWidth,
    60,
    60,
  );

  context.direction = currentLanguage === "ar" ? "rtl" : "ltr";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = `700 ${fontSize}px ${FONT_FAMILY}`;
  context.fillStyle = "#F6AE42";
  context.strokeStyle = "rgba(0, 0, 0, 0.28)";
  context.lineWidth = Math.max(2, Math.floor(fontSize * 0.08));
  context.shadowColor = "rgba(0, 0, 0, 0.22)";
  context.shadowBlur = Math.max(6, Math.floor(fontSize * 0.18));
  context.shadowOffsetY = Math.max(2, Math.floor(fontSize * 0.08));

  const centerX = downloadCanvas.width / 2;
  const centerY = downloadCanvas.height / 2;
  context.strokeText(enteredName, centerX, centerY, maxWidth);
  context.fillText(enteredName, centerX, centerY, maxWidth);

  const fileName = `eid-card-${enteredName}.png`;

  if (window.navigator.msSaveOrOpenBlob) {
    const blob = await canvasToBlob(downloadCanvas);
    window.navigator.msSaveOrOpenBlob(blob, fileName);
  } else {
    const blob = await canvasToBlob(downloadCanvas);

    if (blob) {
      const blobUrl = URL.createObjectURL(blob);
      const downloaded = triggerDownload(blobUrl, fileName);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);

      if (!downloaded) {
        setStatus("statusNewTab");
        return;
      }
    } else {
      const downloaded = triggerDownload(downloadCanvas.toDataURL("image/png"), fileName);
      if (!downloaded) {
        setStatus("statusNewTab");
        return;
      }
    }
  }

  setStatus("statusDone", enteredName);
}

previewButton.addEventListener("click", () => {
  updatePreview();
  setStatus("statusPreview", getDisplayName());
});

downloadButton.addEventListener("click", downloadCard);
employeeNameInput.addEventListener("input", updatePreview);
langArButton.addEventListener("click", () => applyLanguage("ar"));
langEnButton.addEventListener("click", () => applyLanguage("en"));

cardImage.addEventListener("load", () => {
  updatePreviewRatio();
  updateImageState(true);
});
cardImage.addEventListener("error", () => updateImageState(false));

updatePreview();
setStatus("statusInitial");
applyLanguage("ar");
if (cardImage.complete && cardImage.naturalWidth > 0) {
  updatePreviewRatio();
  updateImageState(true);
}
