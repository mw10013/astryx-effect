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
