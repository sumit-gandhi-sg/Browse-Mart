import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const bufferModule = require("buffer");

// Node 25+ removed buffer.SlowBuffer, which legacy transitive deps (jwa/buffer-equal-constant-time via jsonwebtoken) access on load.
if (!bufferModule.SlowBuffer) {
  bufferModule.SlowBuffer = bufferModule.Buffer;
}
