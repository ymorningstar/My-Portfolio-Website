import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const outputDirectory = fileURLToPath(new URL('../public/audio/', import.meta.url));
const sfxSource = 'https://themushroomkingdom.net/sounds/wav/smb/';
const albumUrl = 'https://downloads.khinsider.com/game-soundtracks/album/super-mario-bros-complete-soundtrack-1985';
const sfxAssets = [
  ['jump.wav', 'smb_jump-small.wav'],
  ['coin.wav', 'smb_coin.wav'],
  ['pipe.wav', 'smb_pipe.wav'],
  ['secret.wav', 'smb_1-up.wav'],
];
const musicAssets = [
  { filename: 'overworld.mp3', title: /^Ground BGM$/i },
  { filename: 'underground.mp3', title: /^Underground BGM$/i },
  { filename: 'art-theme.mp3', title: /^Underwater BGM$/i },
  { filename: 'flagpole.mp3', title: /^Course Clear(?: Fanfare)?$/i },
];
const headers = {
  'user-agent': 'Mozilla/5.0 (compatible; PortfolioAudioFetcher/1.0)',
  accept: 'text/html,audio/mpeg,audio/*,*/*;q=0.8',
};
const decodeHtml = (value) => value
  .replaceAll('&amp;', '&')
  .replaceAll('&quot;', '"')
  .replaceAll('&#39;', "'")
  .replaceAll('&lt;', '<')
  .replaceAll('&gt;', '>');
const pageText = (value) => decodeHtml(value.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const fetchResource = async (url) => {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(20_000), redirect: 'follow' });
  if (!response.ok) throw new Error(`HTTP ${response.status} ${response.statusText}`);
  return response;
};
const fetchPage = async (url) => {
  const response = await fetchResource(url);
  const contentType = response.headers.get('content-type') ?? '';
  const html = await response.text();
  if ((!contentType.includes('html') && !contentType.includes('text')) || /^\s*</.test(html) === false) {
    throw new Error(`Expected an HTML page from ${url}`);
  }
  return html;
};
const isMp3 = (bytes) => bytes.length > 1024
  && (bytes.toString('ascii', 0, 3) === 'ID3' || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0))
  && !/^\s*(?:<!doctype|<html)/i.test(bytes.toString('ascii', 0, 100));

await mkdir(outputDirectory, { recursive: true });
console.log(`Downloading Mario audio into ${outputDirectory}`);
let failures = 0;

for (const [filename, remoteName] of sfxAssets) {
  const destination = `${outputDirectory}${filename}`;
  if (existsSync(destination)) {
    console.log(`✓ ${filename} already exists; leaving it unchanged.`);
    continue;
  }
  try {
    const response = await fetchResource(new URL(remoteName, sfxSource));
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length < 44 || bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WAVE') {
      throw new Error('the server did not return a valid WAV file');
    }
    await writeFile(destination, bytes, { flag: 'wx' });
    console.log(`✓ ${filename} (${(bytes.length / 1024).toFixed(1)} KiB)`);
  } catch (error) {
    failures += 1;
    console.warn(`⚠ Could not download ${filename}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

try {
  const album = await fetchPage(albumUrl);
  const links = [];
  for (const match of album.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const text = pageText(match[2] ?? '').replace(/^\d+\s*[-.]\s*/, '');
    const href = decodeHtml(match[1] ?? '');
    if (href) links.push({ text, url: new URL(href, albumUrl).href });
  }
  for (const asset of musicAssets) {
    const destination = `${outputDirectory}${asset.filename}`;
    if (existsSync(destination)) {
      console.log(`✓ ${asset.filename} already exists; leaving it unchanged.`);
      continue;
    }
    try {
      const track = links.find((link) => asset.title.test(link.text));
      if (!track) throw new Error(`track “${asset.title.source}” was not found on the album page`);
      const trackPage = (await fetchPage(track.url)).slice(0, 2_000_000);
      // Linear single-pass scan (no nested quantifiers) to avoid catastrophic backtracking on hostile pages.
      const mp3Href = [...trackPage.matchAll(/(?:href|src)=["']([^"']+)["']/gi)]
        .map((match) => match[1])
        .find((href) => /\.mp3(?:\?|$)/i.test(href));
      if (!mp3Href) throw new Error(`no direct MP3 link was found at ${track.url}`);
      const response = await fetchResource(new URL(decodeHtml(mp3Href), track.url));
      if ((response.headers.get('content-type') ?? '').includes('text/html')) throw new Error('the download returned HTML instead of audio');
      const bytes = Buffer.from(await response.arrayBuffer());
      if (!isMp3(bytes)) throw new Error('the server did not return a valid MP3 file');
      await writeFile(destination, bytes, { flag: 'wx' });
      console.log(`✓ ${asset.filename} (${(bytes.length / 1024).toFixed(1)} KiB)`);
    } catch (error) {
      failures += 1;
      console.warn(`⚠ Could not download ${asset.filename}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
} catch (error) {
  failures += musicAssets.filter((asset) => !existsSync(`${outputDirectory}${asset.filename}`)).length;
  console.warn(`⚠ Soundtrack album is unavailable: ${error instanceof Error ? error.message : String(error)}`);
  for (const asset of musicAssets) {
    if (!existsSync(`${outputDirectory}${asset.filename}`)) console.warn(`  ${asset.filename}: using the built-in chiptune fallback.`);
  }
}

console.log('\nEvery missing track or effect automatically uses the built-in chiptune synthesizer.');
if (failures) {
  console.warn(`${failures} audio download(s) failed. No invalid files were saved; retry later or check the source site.`);
  process.exitCode = 1;
}
