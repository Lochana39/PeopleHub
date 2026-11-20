package com.peoplehub.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record ManagementDashboardResponse(
        LocalDate date,
        String timezone,
        Instant asOf,
        boolean workingDay,
        Long departmentId,
        long totalEmployees,
        long activeEmployees,
        long totalDepartments,
        long presentToday,
        long onLeaveToday,
        long notCheckedInToday,
        long absentToday,
        long pendingLeaveRequests,
        long missingCheckOutsLast30Days,
        List<EmployeeResponse> recentEmployees,
        List<LeaveRequestResponse> pendingApprovals,
        List<LeaveRequestResponse> upcomingLeave,
        List<DailyAttendanceCount> attendanceLast7Days,
        List<DepartmentCount> departmentDistribution) {
}