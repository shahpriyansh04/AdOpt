import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { v2 as cloudinary } from "cloudinary";

/** Used when Cloudinary is not configured. Lives beside the database, so one disk covers both. */
export function uploadsDir() {
  return path.resolve(process.env.UPLOADS_DIR || path.join(process.env.SQLITE_DIR || ".data", "uploads"));
}

export function hasCloudinary() {
  return Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
}

function saveLocally(buffer, mimeType) {
  const ext = { "image/jpeg": "jpg", "image/webp": "webp" }[mimeType] || "png";
  const name = `${randomUUID()}.${ext}`;
  fs.mkdirSync(uploadsDir(), { recursive: true });
  fs.writeFileSync(path.join(uploadsDir(), name), buffer);
  return `/uploads/${name}`;
}

/** Store an image and return its URL. Local files get a path relative to the API. */
export async function saveImage(buffer, mimeType, folder) {
  if (hasCloudinary()) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
    try {
      const result = await cloudinary.uploader.upload(`data:${mimeType};base64,${buffer.toString("base64")}`, {
        folder,
        resource_type: "image",
        format: "jpg",
        quality: "auto:best",
      });
      return result.secure_url;
    } catch (error) {
      console.error("Cloudinary upload failed, keeping the image locally:", error?.message);
    }
  }
  return saveLocally(buffer, mimeType);
}

export function deleteLocalImage(url) {
  if (!url?.startsWith("/uploads/")) return;
  fs.rmSync(path.join(uploadsDir(), path.basename(url)), { force: true });
}
