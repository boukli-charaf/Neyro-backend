"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
function _export(target, all) {
    for(var name in all)Object.defineProperty(target, name, {
        enumerable: true,
        get: Object.getOwnPropertyDescriptor(all, name).get
    });
}
_export(exports, {
    get comparePassword () {
        return comparePassword;
    },
    get hashPassword () {
        return hashPassword;
    }
});
const _bcryptjs = /*#__PURE__*/ _interop_require_default(require("bcryptjs"));
function _interop_require_default(obj) {
    return obj && obj.__esModule ? obj : {
        default: obj
    };
}
async function hashPassword(password) {
    const saltRounds = 10;
    const salt = await _bcryptjs.default.genSalt(saltRounds);
    const hash = await _bcryptjs.default.hash(password, salt);
    return hash;
}
async function comparePassword(password, hashPassword) {
    return _bcryptjs.default.compare(password, hashPassword);
}

//# sourceMappingURL=hash-password.js.map