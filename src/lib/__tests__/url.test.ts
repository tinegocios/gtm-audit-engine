import { describe, it, expect } from "vitest";
import { normalizeUrl, UrlValidationError } from "../url";

describe("normalizeUrl", () => {
  it("normaliza una URL válida", () => {
    expect(normalizeUrl("https://tinegocios.com")).toBe("https://tinegocios.com/");
    expect(normalizeUrl("http://example.com/path#frag")).toBe("http://example.com/path");
  });

  it("rechaza protocolos no http", () => {
    expect(() => normalizeUrl("ftp://example.com")).toThrow(UrlValidationError);
    expect(() => normalizeUrl("file:///etc/passwd")).toThrow(UrlValidationError);
  });

  it("rechaza hosts privados y localhost", () => {
    for (const u of [
      "http://localhost:3000",
      "http://127.0.0.1/admin",
      "http://192.168.1.1",
      "http://10.0.0.5",
      "http://169.254.169.254/latest/meta-data",
      "http://foo.localhost",
    ]) {
      expect(() => normalizeUrl(u)).toThrow(UrlValidationError);
    }
  });

  it("rechaza credenciales en la URL", () => {
    expect(() => normalizeUrl("https://user:pass@example.com")).toThrow(UrlValidationError);
  });

  it("rechaza basura", () => {
    expect(() => normalizeUrl("not a url")).toThrow(UrlValidationError);
  });
});
