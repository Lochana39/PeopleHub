package com.peoplehub.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import com.peoplehub.entity.Attendance;

public interface AttendanceRepository extends JpaRepository<Attendance, Long>, JpaSpecificationExecutor<Attendance> {

    Optional<Attendance> findByEmployeeIdAndWorkDate(Long employeeId, LocalDate workDate);

    @Override
    @EntityGraph(attributePaths = {"employee", "employee.department"})
    Page<Attendance> findAll(Specification<Attendance> spec, Pageable pageable);

    @Override
    @EntityGraph(attributePaths = {"employee", "employee.department"})
    List<Attendance> findAll(Specification<Attendance> spec, Sort sort);
}