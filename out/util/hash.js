"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createHashId = createHashId;
const crypto_1 = require("crypto");
function createHashId(input) {
    return (0, crypto_1.createHash)('sha256').update(input).digest('hex').slice(0, 32);
}
//# sourceMappingURL=hash.js.map