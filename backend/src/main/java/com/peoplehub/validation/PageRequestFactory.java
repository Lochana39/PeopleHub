package com.peoplehub.validation;

import java.util.List;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import com.peoplehub.exception.BadRequestException;

public final class PageRequestFactory {

    private static final int MAX_PAGE_SIZE = 100;

    private PageRequestFactory() {
    }

    public static Pageable create(int page, int size, String sortBy, String direction,
                                  List<String> allowedSortFields, String defaultSortField) {
        if (page < 0) {
            throw new BadRequestException("Page index must be 0 or greater");
        }
        if (size < 1 || size > MAX_PAGE_SIZE) {
            throw new BadRequestException("Page size must be between 1 and " + MAX_PAGE_SIZE);
        }

        String field = (sortBy == null || sortBy.isBlank()) ? defaultSortField : sortBy;
        if (!allowedSortFields.contains(field)) {
            throw new BadRequestException("Cannot sort by '" + field + "'. Allowed fields: "
                    + String.join(", ", allowedSortFields));
        }

        Sort.Direction sortDirection;
        try {
            sortDirection = Sort.Direction.fromString(direction);
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Sort direction must be 'asc' or 'desc'");
        }

        return PageRequest.of(page, size, Sort.by(sortDirection, field));
    }
}