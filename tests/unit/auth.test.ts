import { createHmac } from "crypto";
import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { signSessionToken, verifySessionToken } from "@/lib/auth/token";
import { loginInputSchema, registerInputSchema } from "@/lib/validations/auth";

const TEST_SECRET = "test_auth_secret_0123456789abcdef";

describe("manual authentication primitives", () => {
  it("matches Node native HMAC-SHA256 signatures bit-for-bit", async () => {
    const payload = { sid: "sess-xyz", uid: "user-789", exp: 4102444800 };
    const token = await signSessionToken(payload, TEST_SECRET);
    const [encodedPayload, encodedSig] = token.split(".");

    const expectedNativeSig = createHmac("sha256", TEST_SECRET)
      .update(encodedPayload)
      .digest("base64url");
    expect(encodedSig).toBe(expectedNativeSig);

    // Also test long secret > 64 bytes (exercises HMAC key pre-hashing)
    const longSecret = "x".repeat(80);
    const longToken = await signSessionToken(payload, longSecret);
    const [longPayload, longSig] = longToken.split(".");
    const expectedLongSig = createHmac("sha256", longSecret)
      .update(longPayload)
      .digest("base64url");
    expect(longSig).toBe(expectedLongSig);
    expect(await verifySessionToken(longToken, longSecret)).toEqual(payload);
  });
  it("hashes passwords with unique salts and verifies in constant time", async () => {
    const hash1 = await hashPassword("StrongPass!123");
    const hash2 = await hashPassword("StrongPass!123");

    expect(hash1).toMatch(/^scrypt:[0-9a-f]{32}:[0-9a-f]{128}$/);
    expect(hash1).not.toBe(hash2);
    expect(await verifyPassword("StrongPass!123", hash1)).toBe(true);
    expect(await verifyPassword("WrongPassword", hash1)).toBe(false);
    expect(await verifyPassword("StrongPass!123", "invalid-format")).toBe(
      false
    );
  });

  it("signs and verifies HMAC session tokens and rejects tampering or expiry", async () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    const token = await signSessionToken(
      { sid: "sess-abc", uid: "user-123", exp: futureExp },
      TEST_SECRET
    );

    const verified = await verifySessionToken(token, TEST_SECRET);
    expect(verified).toEqual({
      sid: "sess-abc",
      uid: "user-123",
      exp: futureExp,
    });

    // Tamper signature
    const [payloadPart, sigPart] = token.split(".");
    const tamperedSig = `${payloadPart}.${sigPart.slice(0, -2)}AA`;
    expect(await verifySessionToken(tamperedSig, TEST_SECRET)).toBeNull();

    // Wrong secret
    expect(
      await verifySessionToken(token, "different_secret_0123456789abcdef")
    ).toBeNull();

    // Expired token
    const expiredToken = await signSessionToken(
      { sid: "sess-old", uid: "user-123", exp: 1000 },
      TEST_SECRET
    );
    expect(await verifySessionToken(expiredToken, TEST_SECRET)).toBeNull();
  });

  it("validates registration and login payloads", () => {
    const regOk = registerInputSchema.safeParse({
      name: "  Tejas Nigam ",
      email: "TEJAS@Example.com",
      password: "Password123!",
    });
    expect(regOk.success).toBe(true);
    if (regOk.success) {
      expect(regOk.data.name).toBe("Tejas Nigam");
      expect(regOk.data.email).toBe("tejas@example.com");
    }

    expect(
      registerInputSchema.safeParse({
        name: "T",
        email: "bad-email",
        password: "short",
      }).success
    ).toBe(false);

    expect(
      loginInputSchema.safeParse({
        email: "user@example.com",
        password: "",
      }).success
    ).toBe(false);
  });
});
