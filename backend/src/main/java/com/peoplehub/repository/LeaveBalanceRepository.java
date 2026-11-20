package com.peoplehub.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.peoplehub.entity.LeaveBalance;

public interface LeaveBalanceRepository extends JpaRepository<LeaveBalance, Long> {

    Optional<LeaveBalance> findByEmployeeIdAndLeaveTypeIdAndBalanceYear(Long employeeId, Long leaveTypeId,
                                                                        int balanceYear);

    List<LeaveBalance> findByBalanceYear(int balanceYear);
}