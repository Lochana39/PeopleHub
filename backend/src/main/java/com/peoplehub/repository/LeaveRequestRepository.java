package com.peoplehub.repository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.peoplehub.entity.LeaveRequest;
import com.peoplehub.entity.LeaveStatus;

public interface LeaveRequestRepository extends JpaRepository<LeaveRequest, Long> {

    @EntityGraph(attributePaths = {"leaveType", "employee", "employee.department",
            "decidedBy", "decidedBy.employee"})
    Page<LeaveRequest> findByEmployeeId(Long employeeId, Pageable pageable);

    @EntityGraph(attributePaths = {"leaveType", "employee", "employee.department",
            "decidedBy", "decidedBy.employee"})
    Page<LeaveRequest> findByEmployeeIdAndStatus(Long employeeId, LeaveStatus status, Pageable pageable);

    @Query("select r from LeaveRequest r join fetch r.leaveType join fetch r.employee e "
            + "join fetch e.department left join fetch r.decidedBy d left join fetch d.employee "
            + "where r.id = :id")
    Optional<LeaveRequest> fetchById(@Param("id") Long id);

    /** How many requests in the given statuses overlap the date range [startDate, endDate]. */
    @Query("select count(r) from LeaveRequest r where r.employee.id = :employeeId "
            + "and r.status in :statuses and r.startDate <= :endDate and r.endDate >= :startDate")
    long countOverlaps(@Param("employeeId") Long employeeId,
                       @Param("statuses") Collection<LeaveStatus> statuses,
                       @Param("startDate") LocalDate startDate,
                       @Param("endDate") LocalDate endDate);
}