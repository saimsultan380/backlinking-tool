import crypto from "node:crypto";
import { ssrfSafeFetch } from "@/lib/seo/ssrf-safe-fetch";

export function generateIndexNowKey(): string {
  return crypto.randomBytes(16).toString("hex");
}

export async function verifyIndexNowKeyFile(params: {
  host: string;
  apiKey: string;
}): Promise<{ verified: boolean; keyLocation: string; message: string }> {
  const keyLocation = `https://${params.host}/${params.apiKey}.txt`;
  try {
    const res = await ssrfSafeFetch(keyLocation);
    if (res.status !== 200) {
      return {
        verified: false,
        keyLocation,
        message: `Key file returned HTTP ${res.status} (expected 200)`,
      };
    }
    const body = res.body.trim();
    if (body !== params.apiKey) {
      return {
        verified: false,
        keyLocation,
        message: "Key file content does not match the expected IndexNow key.",
      };
    }
    return {
      verified: true,
      keyLocation,
      message: "IndexNow key file verified on host.",
    };
  } catch (err) {
    return {
      verified: false,
      keyLocation,
      message:
        err instanceof Error ? err.message : "Failed to verify key file",
    };
  }
}

/**
 * Submits URLs to participating IndexNow search engines (Bing, Yandex, Seznam, Naver).
 * Note: IndexNow notifications do NOT confirm Google indexing.
 */
export async function submitToIndexNow(params: {
  host: string;
  apiKey: string;
  keyLocation: string;
  urlList: string[];
}): Promise<{ httpStatus: number; ok: boolean; summary: string }> {
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: params.host,
      key: params.apiKey,
      keyLocation: params.keyLocation,
      urlList: params.urlList,
    }),
  });

  const ok = res.status === 200 || res.status === 202;
  return {
    httpStatus: res.status,
    ok,
    summary: ok
      ? `IndexNow accepted ${params.urlList.length} URL(s) (HTTP ${res.status}). Participating engines: Bing, Yandex, Seznam, Naver.`
      : `IndexNow returned HTTP ${res.status}.`,
  };
}
