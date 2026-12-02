export function extractHtml(message: unknown): string | null {
  if (typeof message !== "string") {
    return null;
  }
  const start = message.indexOf("<!DOCTYPE html>");
  const end = message.indexOf("</html>");
  if (start === -1 || end === -1 || end < start) {
    return null;
  }
  return message.slice(start, end + "</html>".length);
}
