/**
 * @purpose SHA-256 helpers shared by the validator, the release builder and the tests.
 * @why     One way to hash, so the manifest, the tarball check and the tests cannot disagree.
 */
import { createHash } from "node:crypto";

export const sha256 = (data: string | Uint8Array): string => createHash("sha256").update(data).digest("hex");
