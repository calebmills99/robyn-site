function decodeEmail(hex) {
  if (!/^[0-9a-f]+$/i.test(hex) || hex.length < 4 || hex.length % 2 !== 0) return null;
  const bytes = Buffer.from(hex, "hex");
  const address = new TextDecoder("utf-8", { fatal: true });
  try {
    const email = address.decode(bytes.subarray(1).map((byte) => byte ^ bytes[0]));
    if (!/^[^\s<>()[\]"'`\\&]+@[^\s<>()[\]"'`\\&]+$/.test(email)) return null;
    return email;
  } catch {
    return null;
  }
}

export function cleanLegacyLinks(markdown) {
  return markdown
    .replace(/(\]\(<?|\bhref\s*=\s*["'])https?:\/\/www\.golden-wings-robyn\.com\/?(?=[>)"'\s])/gi, "$1/")
    .replace(/\[([^\]\n]*)\]\(\/indie-doc-journey\/(?:category|tag)\/[^\s)]*\)/g, "$1")
    .replace(/\[[^\]\n]*\]\(\/cdn-cgi\/l\/email-protection#([0-9a-f]+)\)/gi, (link, hex) => {
      const email = decodeEmail(hex);
      return email ? `[${email}](mailto:${email})` : link;
    })
    .replace(/<(a|span)\b(?=[^>]*\b(?:data-cfemail\s*=|href\s*=\s*["']\/cdn-cgi\/l\/email-protection#))([^>]*)>[\s\S]*?<\/\1\s*>/gi, (markup, tag, attrs) => {
      const encoded = attrs.match(/\bdata-cfemail\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
      const fragment = tag.toLowerCase() === "a"
        ? attrs.match(/\bhref\s*=\s*["']\/cdn-cgi\/l\/email-protection#([0-9a-f]+)["']/i)
        : null;
      const hex = encoded ? encoded[1] ?? encoded[2] ?? encoded[3] : fragment?.[1];
      const email = hex ? decodeEmail(hex) : null;
      return email ? `<a href="mailto:${email}">${email}</a>` : markup;
    });
}
