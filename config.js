/**
 * ============================================================================
 * НАСТРОЙКИ ВАШЕЙ ЦИФРОВОЙ ВИЗИТКИ (DARK ZEN CARD)
 * ============================================================================
 * Отредактируйте данные ниже под себя — сайт обновится автоматически.
 * После публикации сайта откройте визитку по итоговому URL, нажмите «QR-код»
 * внизу экрана и скачайте единый QR-код для печати или телефона.
 */
window.CARD_CONFIG = {
  // Основное имя или творческий псевдоним
  name: "KAIRO VOID",

  // Небольшой иероглиф / печать (ханко) на алой печати.
  // Примеры: "禅" (Дзэн), "墨" (Тушь), "無" (Пустота), "影" (Тень), "道" (Путь)
  sealKanji: "禅",

  // Тонкий иероглифический акцент над именем (можно оставить пустым "")
  kanjiSubtitle: "静寂 · 無常 · 墨",

  // Короткое описание / специализация (1–2 лаконичные строки)
  role: "Dark Concept Artist · 3D & Digital Aesthetics",

  // Дополнительный адрес сайта для генерации QR-кода (если оставить пустым "",
  // будет автоматически использоваться текущий адрес страницы в браузере).
  // Пример: "https://username.github.io/card/"
  qrTargetUrl: "",

  // Список социальных сетей (в нужном вам порядке)
  // Чтобы скрыть какую-то соцсеть, просто удалите её объект или задайте enabled: false
  socials: [
    {
      id: "telegram",
      label: "Telegram",
      handle: "@your_telegram",
      url: "https://t.me/your_telegram",
      enabled: true,
    },
    {
      id: "instagram",
      label: "Instagram",
      handle: "@your_instagram",
      url: "https://instagram.com/your_instagram",
      enabled: true,
    },
    {
      id: "whatsapp",
      label: "WhatsApp",
      handle: "+7 999 000-00-00",
      // Формат ссылки wa.me: только цифры без "+" и пробелов
      url: "https://wa.me/79990000000",
      enabled: true,
    },
    {
      id: "artstation",
      label: "ArtStation",
      handle: "artstation.com/your_profile",
      url: "https://www.artstation.com/your_profile",
      enabled: true,
    },
    {
      id: "facebook",
      label: "Facebook",
      handle: "fb.com/your_profile",
      url: "https://www.facebook.com/your_profile",
      enabled: true,
    },
  ],
};
