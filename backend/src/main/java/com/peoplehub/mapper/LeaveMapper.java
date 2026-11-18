package com.peoplehub.mapper;

import org.springframework.stereotype.Component;

import com.peoplehub.dto.LeaveRequestResponse;
import com.peoplehub.dto.LeaveTypeResponse;
import com.peoplehub.entity.Employee;
import com.peoplehub.entity.LeaveRequest;
import com.peoplehub.entity.LeaveType;

@Component
public class LeaveMapper {

    public LeaveTypeResponse toTypeResponse(LeaveType type) {
        return new LeaveTypeResponse(type.getId(), type.getName(), type.getDescription(),
                type.getAnnualDays(), type.isRequiresBalance(), type.isActive());
    }

    public LeaveRequestResponse toRequestResponse(LeaveRequest request) {
        Employee employee = request.getEmployee();

        String decidedByName = null;
        if (request.getDecidedBy() != null) {
            Employee decider = request.getDecidedBy().getEmployee();
            decidedByName = decider.getFirstName() + " " + decider.getLastName();
        }

        return new LeaveRequestResponse(
                request.getId(),
                employee.getId(),
                employee.getEmployeeCode(),
                employee.getFirstName() + " " + employee.getLastName(),
                employee.getDepartment().getName(),
                request.getLeaveType().getId(),
                request.getLeaveType().getName(),
                request.getStartDate(),
                request.getEndDate(),
                request.getDays(),
                request.getReason(),
                request.getStatus(),
                decidedByName,
                request.getDecidedAt(),
                request.getRejectionReason(),
                request.getCreatedAt());
    }
}