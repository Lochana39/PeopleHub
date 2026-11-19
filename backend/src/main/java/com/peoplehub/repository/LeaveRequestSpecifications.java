package com.peoplehub.repository;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import org.springframework.data.jpa.domain.Specification;

import com.peoplehub.entity.LeaveRequest;
import com.peoplehub.entity.LeaveStatus;

import jakarta.persistence.criteria.Predicate;

public final class LeaveRequestSpecifications {

    private LeaveRequestSpecifications() {
    }

    /** "from" and "to" select requests that overlap that date range. */
    public static Specification<LeaveRequest> filter(Long employeeId, Long departmentId, Long leaveTypeId,
                                                     LeaveStatus status, LocalDate from, LocalDate to) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (employeeId != null) {
                predicates.add(cb.equal(root.get("employee").get("id"), employeeId));
            }
            if (departmentId != null) {
                predicates.add(cb.equal(root.get("employee").get("department").get("id"), departmentId));
            }
            if (leaveTypeId != null) {
                predicates.add(cb.equal(root.get("leaveType").get("id"), leaveTypeId));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (from != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.<LocalDate>get("endDate"), from));
            }
            if (to != null) {
                predicates.add(cb.lessThanOrEqualTo(root.<LocalDate>get("startDate"), to));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}