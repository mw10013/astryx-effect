import { localeOf } from "./locale.ts";

const messages = {
  en: {
    previousMonth: "Previous month",
    nextMonth: "Next month",
    datePlaceholder: "Select a date",
    dateDialog: "Choose date",
    calendarClose: "Close calendar",
    calendarOpen: "Open calendar",
    rangePlaceholder: "Select date range",
    rangeDialog: "Choose date range",
    rangePresets: "Preset date ranges",
    rangeOpened: "Date range calendar opened.",
    rangeStarted: "Start date {date}. Select an end date.",
    rangeSelected: "Selected range: {start} to {end}.",
    rangeCleared: "Date range cleared.",
    rangeCanceled: "Start date cleared. Select a start date.",
    timePlaceholder: "Select a time",
  },
  es: {
    previousMonth: "Mes anterior",
    nextMonth: "Mes siguiente",
    datePlaceholder: "Selecciona una fecha",
    dateDialog: "Elige una fecha",
    calendarClose: "Cerrar el calendario",
    calendarOpen: "Abrir el calendario",
    rangePlaceholder: "Selecciona un intervalo de fechas",
    rangeDialog: "Elige un intervalo de fechas",
    rangePresets: "Intervalos de fechas predefinidos",
    rangeOpened: "Se abrió el calendario de intervalos de fechas.",
    rangeStarted: "Fecha de inicio: {date}. Selecciona una fecha de fin.",
    rangeSelected: "Intervalo seleccionado: del {start} al {end}.",
    rangeCleared: "Se borró el intervalo de fechas.",
    rangeCanceled:
      "Se borró la fecha de inicio. Selecciona una fecha de inicio.",
    timePlaceholder: "Selecciona una hora",
  },
  fr: {
    previousMonth: "Mois précédent",
    nextMonth: "Mois suivant",
    datePlaceholder: "Sélectionner une date",
    dateDialog: "Choisir une date",
    calendarClose: "Fermer le calendrier",
    calendarOpen: "Ouvrir le calendrier",
    rangePlaceholder: "Sélectionner une plage de dates",
    rangeDialog: "Choisir une plage de dates",
    rangePresets: "Plages de dates prédéfinies",
    rangeOpened: "Le calendrier des plages de dates est ouvert.",
    rangeStarted: "Date de début : {date}. Sélectionnez une date de fin.",
    rangeSelected: "Plage sélectionnée : du {start} au {end}.",
    rangeCleared: "La plage de dates a été effacée.",
    rangeCanceled: "Date de début effacée. Sélectionnez une date de début.",
    timePlaceholder: "Sélectionner une heure",
  },
  ar: {
    previousMonth: "الشهر السابق",
    nextMonth: "الشهر التالي",
    datePlaceholder: "حدّد تاريخًا",
    dateDialog: "اختر التاريخ",
    calendarClose: "إغلاق التقويم",
    calendarOpen: "فتح التقويم",
    rangePlaceholder: "حدّد نطاق التاريخ",
    rangeDialog: "اختر نطاق التاريخ",
    rangePresets: "نطاقات تاريخ محدَّدة مسبقًا",
    rangeOpened: "تم فتح تقويم نطاق التاريخ.",
    rangeStarted: "تاريخ البدء {date}. حدّد تاريخ الانتهاء.",
    rangeSelected: "النطاق المحدد: من {start} إلى {end}.",
    rangeCleared: "تم مسح نطاق التاريخ.",
    rangeCanceled: "تم مسح تاريخ البدء. حدّد تاريخ البدء.",
    timePlaceholder: "حدّد وقتًا",
  },
  fa: {
    previousMonth: "ماه قبل",
    nextMonth: "ماه بعد",
    datePlaceholder: "تاریخ را انتخاب کنید",
    dateDialog: "انتخاب تاریخ",
    calendarClose: "بستن تقویم",
    calendarOpen: "باز کردن تقویم",
    rangePlaceholder: "بازهٔ تاریخ را انتخاب کنید",
    rangeDialog: "انتخاب بازهٔ تاریخ",
    rangePresets: "بازه‌های از پیش تعیین‌شده",
    rangeOpened: "تقویم بازهٔ تاریخ باز شد.",
    rangeStarted: "تاریخ شروع {date}. تاریخ پایان را انتخاب کنید.",
    rangeSelected: "بازهٔ انتخاب‌شده: از {start} تا {end}.",
    rangeCleared: "بازهٔ تاریخ پاک شد.",
    rangeCanceled: "تاریخ شروع پاک شد. تاریخ شروع را انتخاب کنید.",
    timePlaceholder: "زمان را انتخاب کنید",
  },
};

export const dateMessagesOf = (h: object) => {
  const [language] = localeOf(h).toLowerCase().split("-");
  return language === "ar" ||
    language === "es" ||
    language === "fa" ||
    language === "fr"
    ? messages[language]
    : messages.en;
};
