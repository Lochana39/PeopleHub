package com.peoplehub.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "leave_types")
public class LeaveType extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String name;

    @Column(length = 255)
    private String description;

    @Column(name = "annual_days", nullable = false)
    private int annualDays;

    /** false = no balance check (for example unpaid leave). */
    @Column(name = "requires_balance", nullable = false)
    private boolean requiresBalance;

    @Column(nullable = false)
    private boolean active = true;

    protected LeaveType() {
        // required by JPA
    }

    public LeaveType(String name, String description, int annualDays, boolean requiresBalance) {
        this.name = name;
        this.description = description;
        this.annualDays = annualDays;
        this.requiresBalance = requiresBalance;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public int getAnnualDays() {
        return annualDays;
    }

    public void setAnnualDays(int annualDays) {
        this.annualDays = annualDays;
    }

    public boolean isRequiresBalance() {
        return requiresBalance;
    }

    public void setRequiresBalance(boolean requiresBalance) {
        this.requiresBalance = requiresBalance;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }
}