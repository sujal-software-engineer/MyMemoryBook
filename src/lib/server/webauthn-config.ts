export function resolveWebAuthnConfig(request: Request): {
  rpID: string;
  expectedOrigin: string;
  rpName: string;
} {
  const envOrigin = process.env.APP_ORIGIN?.trim().replace(/\/+$/, "");
  const envRpId = process.env.RP_ID?.trim();

  if (process.env.NODE_ENV === "production" && envOrigin && envRpId) {
    return {
      rpID: envRpId,
      expectedOrigin: envOrigin,
      rpName: "MyMemoryBook",
    };
  }

  const reqOrigin = request.headers.get("origin")?.trim().replace(/\/+$/, "");
  if (reqOrigin) {
    try {
      const parsed = new URL(reqOrigin);
      return {
        rpID: envRpId || parsed.hostname,
        expectedOrigin: reqOrigin,
        rpName: "MyMemoryBook",
      };
    } catch {
      // Fallback to env defaults
    }
  }

  return {
    rpID: envRpId || "localhost",
    expectedOrigin: envOrigin || "http://localhost:3000",
    rpName: "MyMemoryBook",
  };
}
