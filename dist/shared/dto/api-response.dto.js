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
    get ApiErrorResponse () {
        return ApiErrorResponse;
    },
    get ApiSuccessResponse () {
        return ApiSuccessResponse;
    }
});
let ApiSuccessResponse = class ApiSuccessResponse {
    constructor(data, requestId){
        this.success = true;
        this.data = data;
        this.requestId = requestId;
    }
};
let ApiErrorResponse = class ApiErrorResponse {
    constructor(error, requestId){
        this.success = false;
        this.error = error;
        this.requestId = requestId;
    }
};

//# sourceMappingURL=api-response.dto.js.map