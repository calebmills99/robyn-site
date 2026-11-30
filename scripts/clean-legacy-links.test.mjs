import assert from "node:assert/strict";
import test from "node:test";
import { cleanLegacyLinks } from "./clean-legacy-links.mjs";

test("updates scraped homepage link destinations while preserving labels", () => {
  const input = '[[www.golden-wings-robyn.com](http://www.golden-wings-robyn.com)] [Official Film Website](https://www.golden-wings-robyn.com/ "Golden Wings") <a href="https://www.golden-wings-robyn.com">Home</a>';
  const expected = '[[www.golden-wings-robyn.com](/)] [Official Film Website](/ "Golden Wings") <a href="/">Home</a>';
  assert.equal(cleanLegacyLinks(input), expected);

  const other = "[Press Kit](https://www.golden-wings-robyn.com/press-kit) [External](https://www.golden-wings-robyn.com.example)";
  assert.equal(cleanLegacyLinks(other), other);
});

test("unwraps taxonomy links without changing labels or other links", () => {
  assert.equal(
    cleanLegacyLinks("[Film & TV](/indie-doc-journey/category/Film+%26+TV)[#Film](/indie-doc-journey/tag/%23Film) [Journey](/indie-doc-journey)"),
    "Film & TV#Film [Journey](/indie-doc-journey)",
  );
});

test("decodes a Cloudflare email artifact", () => {
  assert.equal(
    cleanLegacyLinks("[email&#160;protected](/cdn-cgi/l/email-protection#660f0800092601090a0203084b110f0801154b1409041f084805090b)"),
    "[info@golden-wings-robyn.com](mailto:info@golden-wings-robyn.com)",
  );
});

test("leaves empty content and malformed email encodings unchanged", () => {
  for (const input of ["", "Plain text", "[email](/cdn-cgi/l/email-protection#0)", "[email](/cdn-cgi/l/email-protection#zz)", "[email](/cdn-cgi/l/email-protection#00ff)", "[email](/cdn-cgi/l/email-protection#006162)"]) {
    assert.equal(cleanLegacyLinks(input), input);
  }
});

test("decodes Cloudflare HTML attributes and fragment links", () => {
  const hex = "660f0800092601090a0203084b110f0801154b1409041f084805090b";
  const expected = '<a href="mailto:info@golden-wings-robyn.com">info@golden-wings-robyn.com</a>';
  for (const input of [
    `<a href="/cdn-cgi/l/email-protection" data-cfemail="${hex}">[email protected]</a>`,
    `<span class="__cf_email__" data-cfemail='${hex}'>[email protected]</span>`,
    `<span data-cfemail=${hex}>[email protected]</span>`,
    `<a href='/cdn-cgi/l/email-protection#${hex}'>[email protected]</a>`,
  ]) {
    assert.equal(cleanLegacyLinks(input), expected);
  }
  assert.equal(cleanLegacyLinks(`<span>Contact: <span data-cfemail="${hex}">hidden</span></span>`), `<span>Contact: ${expected}</span>`);
});

test("preserves unrelated HTML and malformed data-cfemail", () => {
  for (const input of [
    '<a href="mailto:info@example.com">Email</a>',
    '<span data-cfemail="">Empty</span>',
    '<span data-cfemail="zz">Invalid</span>',
    '<a data-cfemail="00ff">Invalid UTF-8</a>',
    '<span data-cfemail="006162">Not an email</span>',
    '<span data-cfemail="0">Odd hex</span>',
  ]) {
    assert.equal(cleanLegacyLinks(input), input);
  }
});
