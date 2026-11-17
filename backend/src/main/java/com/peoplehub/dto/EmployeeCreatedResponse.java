package com.peoplehub.dto;

public record EmployeeCreatedResponse(EmployeeResponse employee, AccountCredentials account) {
}