import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

const REMOTE_URL = "https://new.mayoche.info/data/animals.json";
const CACHE_DIR = path.join(process.cwd(), ".cache");
const CACHE_FILE = path.join(CACHE_DIR, "animals.json");
const PUBLIC_CACHE_DIR = path.join(process.cwd(), "public", "remote-cache");
const ONE_DAY = 24 * 60 * 60 * 1000;

async function ensureDir(dir: string) {
  try {
    await fs.mkdir(dir, { recursive: true });
  } catch (e) {
    // ignore
  }
}

async function fileIsFresh(filePath: string) {
  try {
    const st = await fs.stat(filePath);
    return Date.now() - st.mtimeMs < ONE_DAY;
  } catch (e) {
    return false;
  }
}

async function downloadImage(url: string, destPath: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to download ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await fs.writeFile(destPath, buf);
}

function stableFilenameFromUrl(url: string, ext = ".jpg") {
  const hash = crypto.createHash("sha1").update(url).digest("hex");
  return `${hash}${ext}`;
}

function normalizeItem(it: any) {
  const imgUrl = String(it.img || it.image || it.image_url || it.imageUrl || "");
  const title = it.title || it.name || it.label || "";
  const key = it.key || it.name || (title ? title.toLowerCase().replace(/\s+/g, "-") : undefined);
  return { original: it, key, title, imgUrl };
}

export async function GET() {
  await ensureDir(CACHE_DIR);
  await ensureDir(PUBLIC_CACHE_DIR);

  // If cached JSON exists and is fresh, return normalized data
  if (await fileIsFresh(CACHE_FILE)) {
    try {
      const raw = await fs.readFile(CACHE_FILE, "utf-8");
      const data = JSON.parse(raw);
      if (Array.isArray(data)) {
        const normalized = data.map((it: any) => {
          // If already normalized (has img/title/key) keep it
          if (it.img && it.title && it.key) return it;
          const n = normalizeItem(it);
          return { key: n.key, title: n.title, img: n.imgUrl || "" };
        });
        return NextResponse.json(normalized);
      }
      return NextResponse.json(data);
    } catch (e) {
      // fall through to refetch
    }
  }

  // Fetch remote JSON
  let remoteJson: any;
  try {
    const res = await fetch(REMOTE_URL);
    if (!res.ok) throw new Error("remote fetch failed");
    remoteJson = await res.json();
  } catch (e) {
    // If fetch failed but cache exists, return stale cache
    try {
      const raw = await fs.readFile(CACHE_FILE, "utf-8");
      const data = JSON.parse(raw);
      return NextResponse.json(data);
    } catch (err) {
      return NextResponse.error();
    }
  }

  // Ensure images are downloaded to public/remote-cache
  const items = Array.isArray(remoteJson) ? remoteJson : [];
  const out: any[] = [];

  for (const it of items) {
    try {
      const { key, title, imgUrl } = normalizeItem(it);
      if (!imgUrl) {
        out.push({ key, title, img: "" });
        continue;
      }

      let ext = path.extname(new URL(imgUrl).pathname) || ".jpg";
      if (!/\.(jpe?g|png|webp|gif|avif|svg)$/.test(ext)) ext = ".jpg";

      const filename = stableFilenameFromUrl(imgUrl, ext);
      const publicPath = path.join(PUBLIC_CACHE_DIR, filename);
      const publicUrl = `/remote-cache/${filename}`;

      try {
        await fs.stat(publicPath);
        // exists
      } catch (e) {
        // download
        try {
          await downloadImage(imgUrl, publicPath);
        } catch (err) {
          // if download fails, fallback to remote url
          out.push({ key, title, img: imgUrl });
          continue;
        }
      }

      out.push({ key, title, img: publicUrl });
    } catch (e) {
      out.push({ key: undefined, title: undefined, img: undefined });
    }
  }

  // Cache the transformed JSON
  try {
    await fs.writeFile(CACHE_FILE, JSON.stringify(out), "utf-8");
  } catch (e) {
    // ignore
  }

  return NextResponse.json(out);
}
