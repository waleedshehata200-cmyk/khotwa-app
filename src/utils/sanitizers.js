// أدوات تنقية النصوص

export function sanitizeHTML(text) {
  if (typeof text !== "string") return text;
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}
