import { Duplex } from "node:stream";
import { constants, createGzip } from "node:zlib";

// Automatic compression can buffer the shell until a Suspense boundary resolves.
// Flush each HTML batch while retaining compression and stream backpressure.
export function compressStreamingHtml(request: Request, response: Response): Response {
  const encodings = request.headers.get("Accept-Encoding")?.split(",").map(value => {
    const [encoding, ...parameters] = value.trim().split(";");
    const quality = parameters.find(parameter => parameter.trim().startsWith("q="))?.trim().slice(2);
    return { encoding: encoding.toLowerCase(), quality: Number(quality ?? 1) };
  });
  const acceptsGzip = (encodings?.find(value => value.encoding === "gzip")
    ?? encodings?.find(value => value.encoding === "*"))?.quality;
  if (!(acceptsGzip && acceptsGzip > 0) || !response.body || response.status !== 200
    || !response.headers.get("Content-Type")?.startsWith("text/html") || response.headers.has("Content-Encoding")) return response;
  const headers = new Headers(response.headers);
  headers.set("Content-Encoding", "gzip");
  headers.delete("Content-Length");
  headers.append("Vary", "Accept-Encoding");
  const gzip = Duplex.toWeb(createGzip({ flush: constants.Z_SYNC_FLUSH })) as unknown as ReadableWritablePair<Uint8Array, Uint8Array>;
  const init: ResponseInit & { encodeBody: "manual" } = { status: response.status, headers, encodeBody: "manual" };
  return new Response(response.body.pipeThrough(gzip), init);
}
