package com.peoplehub.dto;

import java.util.List;

public record EmployeeDashboardResponse(
        String welcomeMessage,
        EmployeeResponse profile,
        AttendanceTodayResponse attendanceToday,
        String month,
        AttendanceSummaryRow monthSummary,
        List<LeaveBalanceResponse> leaveBalances,
        long pendingLeaveRequests,
        List<AttendanceResponse> recentAttendance,
        List<LeaveRequestResponse> recentLeave) {
}