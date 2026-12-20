import { randomBytes } from "node:crypto";

export type PhotoPart = { data: Buffer; filename: string; contentType: string };

/** Builds a multipart/form-data body: `data` = JSON text, optional `photo` file (PS §5.2). */
export function multipart(data: unknown, photo?: PhotoPart) {
  const boundary = `----geoassets${randomBytes(8).toString("hex")}`;
  const chunks: Buffer[] = [
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="data"\r\n\r\n${typeof data === "string" ? data : JSON.stringify(data)}\r\n`,
    ),
  ];
  if (photo) {
    chunks.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="photo"; filename="${photo.filename}"\r\nContent-Type: ${photo.contentType}\r\n\r\n`,
      ),
      photo.data,
      Buffer.from("\r\n"),
    );
  }
  chunks.push(Buffer.from(`--${boundary}--\r\n`));
  return {
    payload: Buffer.concat(chunks),
    contentType: `multipart/form-data; boundary=${boundary}`,
  };
}
