package com.peoplehub.dto;

import java.time.LocalDate;

public record HolidayResponse(Long id, LocalDate date, String name) {
}