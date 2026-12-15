"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "PaginatedResponseDto", {
    enumerable: true,
    get: function() {
        return PaginatedResponseDto;
    }
});
let PaginatedResponseDto = class PaginatedResponseDto {
    static empty(page, limit) {
        return new PaginatedResponseDto([], page, limit, 0);
    }
    constructor(items, page, limit, total){
        this.items = items;
        this.pagination = {
            page,
            limit,
            total,
            totalPages: Math.max(1, Math.ceil(total / limit))
        };
    }
};

//# sourceMappingURL=paginated-response.dto.js.map