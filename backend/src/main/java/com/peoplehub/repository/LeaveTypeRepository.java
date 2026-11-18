package com.peoplehub.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.peoplehub.entity.LeaveType;

public interface LeaveTypeRepository extends JpaRepository<LeaveType, Long> {

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);

    List<LeaveType> findByActiveTrueOrderByNameAsc();

    List<LeaveType> findAllByOrderByNameAsc();
}