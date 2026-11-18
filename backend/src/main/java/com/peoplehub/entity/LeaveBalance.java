package com.peoplehub.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(name = "leave_balances",
        uniqueConstraints = @UniqueConstraint(name = "uk_leave_balance",
                columnNames = {"employee_id", "leave_type_id", "balance_year"}))
public class LeaveBalance extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "employee_id", nullable = false)
    private Employee employee;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "leave_type_id", nullable = false)
    private LeaveType leaveType;

    @Column(name = "balance_year", nullable = false)
    private int balanceYear;

    @Column(name = "allocated_days", nullable = false)
    private int allocatedDays;

    /** Days of APPROVED leave. */
    @Column(name = "used_days", nullable = false)
    private int usedDays;

    /** Days reserved by PENDING requests. */
    @Column(name = "pending_days", nullable = false)
    private int pendingDays;

    protected LeaveBalance() {
        // required by JPA
    }

    public LeaveBalance(Employee employee, LeaveType leaveType, int balanceYear, int allocatedDays) {
        this.employee = employee;
        this.leaveType = leaveType;
        this.balanceYear = balanceYear;
        this.allocatedDays = allocatedDays;
    }

    public int getAvailableDays() {
        return allocatedDays - usedDays - pendingDays;
    }

    public Long getId() {
        return id;
    }

    public Employee getEmployee() {
        return employee;
    }

    public LeaveType getLeaveType() {
        return leaveType;
    }

    public int getBalanceYear() {
        return balanceYear;
    }

    public int getAllocatedDays() {
        return allocatedDays;
    }

    public int getUsedDays() {
        return usedDays;
    }

    public void setUsedDays(int usedDays) {
        this.usedDays = usedDays;
    }

    public int getPendingDays() {
        return pendingDays;
    }

    public void setPendingDays(int pendingDays) {
        this.pendingDays = pendingDays;
    }
}