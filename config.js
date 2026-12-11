/**
 * ============================================================================
 * НАСТРОЙКИ ЦИФРОВОЙ ВИЗИТКИ (CALAVERA STAMP EDITION)
 * ============================================================================
 * После публикации сайта откройте визитку по итоговому URL, нажмите «QR-код»
 * внизу экрана и скачайте единый QR-код для печати или телефона.
 */
window.CARD_CONFIG = {
  // Основное имя или творческий псевдоним
  name: "Natalia Calavera",

  // Короткая подпись над именем (без иероглифов)
  subtitleTag: "EST. INK · STAMP",

  // Специализация
  role: "Visual Artist · Dark & Folk Aesthetics",

  // Дополнительный адрес сайта для генерации QR-кода (если оставить пустым "",
  // будет автоматически использоваться текущий адрес страницы в браузере).
  qrTargetUrl: "",

  // Список социальных сетей (в нужном вам порядке)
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
