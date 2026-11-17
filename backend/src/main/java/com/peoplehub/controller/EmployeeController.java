package com.peoplehub.controller;

import java.net.URI;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import com.peoplehub.dto.AccountCredentials;
import com.peoplehub.dto.AuthUserResponse;
import com.peoplehub.dto.EmployeeCreateRequest;
import com.peoplehub.dto.EmployeeCreatedResponse;
import com.peoplehub.dto.EmployeeRequest;
import com.peoplehub.dto.EmployeeResponse;
import com.peoplehub.dto.EmployeeStatusRequest;
import com.peoplehub.dto.PageResponse;
import com.peoplehub.dto.RoleRequest;
import com.peoplehub.entity.EmployeeStatus;
import com.peoplehub.service.AccountService;
import com.peoplehub.service.EmployeeService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/employees")
public class EmployeeController {

    private final EmployeeService employeeService;
    private final AccountService accountService;

    public EmployeeController(EmployeeService employeeService, AccountService accountService) {
        this.employeeService = employeeService;
        this.accountService = accountService;
    }

    @GetMapping
    public PageResponse<EmployeeResponse> list(
            @RequestParam(name = "search", required = false) String search,
            @RequestParam(name = "departmentId", required = false) Long departmentId,
            @RequestParam(name = "designationId", required = false) Long designationId,
            @RequestParam(name = "status", required = false) EmployeeStatus status,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size,
            @RequestParam(name = "sortBy", required = false) String sortBy,
            @RequestParam(name = "direction", defaultValue = "asc") String direction) {
        return employeeService.list(search, departmentId, designationId, status, page, size, sortBy, direction);
    }

    @GetMapping("/{id}")
    public EmployeeResponse get(@PathVariable("id") Long id) {
        return employeeService.get(id);
    }

    @PostMapping
    public ResponseEntity<EmployeeCreatedResponse> create(@Valid @RequestBody EmployeeCreateRequest request) {
        EmployeeCreatedResponse created = employeeService.create(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(created.employee().id()).toUri();
        // The response holds a temporary password, so it must never be cached.
        return ResponseEntity.created(location)
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(created);
    }

    @PutMapping("/{id}")
    public EmployeeResponse update(@PathVariable("id") Long id,
                                   @Valid @RequestBody EmployeeRequest request) {
        return employeeService.update(id, request);
    }

    @PatchMapping("/{id}/status")
    public EmployeeResponse changeStatus(@PathVariable("id") Long id,
                                         @Valid @RequestBody EmployeeStatusRequest request) {
        return employeeService.changeStatus(id, request);
    }

    @PostMapping("/{id}/account")
    public ResponseEntity<AccountCredentials> createAccount(@PathVariable("id") Long id,
                                                            @Valid @RequestBody RoleRequest request) {
        AccountCredentials credentials = accountService.createAccount(id, request.role());
        return ResponseEntity.status(HttpStatus.CREATED)
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(credentials);
    }

    @PatchMapping("/{id}/role")
    public AuthUserResponse changeRole(@PathVariable("id") Long id,
                                       @Valid @RequestBody RoleRequest request) {
        return accountService.changeRole(id, request.role());
    }
}