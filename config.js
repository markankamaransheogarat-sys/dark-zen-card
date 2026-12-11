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
  name: "Natalia Calavera",

  // Небольшой иероглиф / печать (ханко) на алой печати.
  // Примеры: "禅" (Дзэн), "墨" (Тушь), "無" (Пустота), "影" (Тень), "道" (Путь)
  sealKanji: "禅",

  // Тонкий иероглифический акцент над именем (можно оставить пустым "")
  kanjiSubtitle: "静寂 · 無常 · 墨",

  // Короткое описание / специализация (1–2 лаконичные строки)
  role: "Visual Artist · Dark Aesthetics",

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
      handle: "@NataliaCalavera",
      url: "https://t.me/NataliaCalavera",
      enabled: true,
    },
    {
      id: "instagram",
      label: "Instagram",
      handle: "@natashacalavera",
      url: "https://www.instagram.com/natashacalavera?utm_source=qr&lqvp=bWdnY2FycnR0MnUz",
      enabled: true,
    },
    {
      id: "whatsapp",
      label: "WhatsApp",
      handle: "+7 952 369-36-99",
      // Формат ссылки wa.me: только цифры без "+" и пробелов
      url: "https://wa.me/79523693699?s=t",
      enabled: true,
    },
    {
      id: "artstation",
      label: "ArtStation",
      handle: "nataliacalavera.artstation.com",
      url: "https://nataliacalavera.artstation.com/",
      enabled: true,
    },
    {
      id: "facebook",
      label: "Facebook",
      handle: "Facebook Profile",
      url: "https://www.facebook.com/share/1AK9gr4wVi/",
      enabled: true,
    },
  ],
};
