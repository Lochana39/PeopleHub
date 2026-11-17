package com.peoplehub.mapper;

import java.time.Duration;

import org.springframework.stereotype.Component;

import com.peoplehub.config.AttendancePolicy;
import com.peoplehub.dto.AttendanceResponse;
import com.peoplehub.entity.Attendance;
import com.peoplehub.entity.Employee;

@Component
public class AttendanceMapper {

    private final AttendancePolicy policy;

    public AttendanceMapper(AttendancePolicy policy) {
        this.policy = policy;
    }

    public AttendanceResponse toResponse(Attendance attendance) {
        Employee employee = attendance.getEmployee();
        boolean missingCheckOut = attendance.getCheckOutAt() == null
                && attendance.getWorkDate().isBefore(policy.today());
        Long workedMinutes = attendance.getCheckOutAt() == null
                ? null
                : Duration.between(attendance.getCheckInAt(), attendance.getCheckOutAt()).toMinutes();

        return new AttendanceResponse(
                attendance.getId(),
                employee.getId(),
                employee.getEmployeeCode(),
                employee.getFirstName() + " " + employee.getLastName(),
                employee.getDepartment().getName(),
                attendance.getWorkDate(),
                attendance.getCheckInAt(),
                attendance.getCheckOutAt(),
                policy.toLocal(attendance.getCheckInAt()),
                policy.toLocal(attendance.getCheckOutAt()),
                attendance.getStatus(),
                workedMinutes,
                missingCheckOut,
                attendance.isCorrected(),
                attendance.getCorrectionReason());
    }
}