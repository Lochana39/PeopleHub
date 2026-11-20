package com.peoplehub.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.peoplehub.dto.EmployeeDashboardResponse;
import com.peoplehub.dto.ManagementDashboardResponse;
import com.peoplehub.service.DashboardService;

@RestController
@RequestMapping("/api/v1/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/admin")
    public ManagementDashboardResponse admin(
            @RequestParam(name = "departmentId", required = false) Long departmentId) {
        return dashboardService.management(departmentId);
    }

    @GetMapping("/hr")
    public ManagementDashboardResponse hr(
            @RequestParam(name = "departmentId", required = false) Long departmentId) {
        return dashboardService.management(departmentId);
    }

    @GetMapping("/employee")
    public EmployeeDashboardResponse employee() {
        return dashboardService.employee();
    }
}