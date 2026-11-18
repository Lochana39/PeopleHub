package com.peoplehub.config;

import java.time.LocalDate;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.peoplehub.entity.Holiday;
import com.peoplehub.entity.LeaveType;
import com.peoplehub.repository.HolidayRepository;
import com.peoplehub.repository.LeaveTypeRepository;

@Component
@Profile("dev")
@Order(4)
public class DevLeaveSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DevLeaveSeeder.class);

    private final LeaveTypeRepository leaveTypeRepository;
    private final HolidayRepository holidayRepository;

    public DevLeaveSeeder(LeaveTypeRepository leaveTypeRepository, HolidayRepository holidayRepository) {
        this.leaveTypeRepository = leaveTypeRepository;
        this.holidayRepository = holidayRepository;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (leaveTypeRepository.count() == 0) {
            leaveTypeRepository.saveAll(List.of(
                    new LeaveType("Annual Leave", "Planned time off", 18, true),
                    new LeaveType("Sick Leave", "Illness or medical appointments", 10, true),
                    new LeaveType("Casual Leave", "Short personal leave", 8, true),
                    new LeaveType("Unpaid Leave", "Leave without pay, no balance limit", 0, false)));
            log.info("Development leave types created: 4");
        }

        if (holidayRepository.count() == 0) {
            holidayRepository.saveAll(List.of(
                    new Holiday(LocalDate.of(2026, 10, 2), "Gandhi Jayanti"),
                    new Holiday(LocalDate.of(2026, 12, 25), "Christmas Day"),
                    new Holiday(LocalDate.of(2027, 1, 1), "New Year's Day"),
                    new Holiday(LocalDate.of(2027, 1, 26), "Republic Day")));
            log.info("Development holidays created: 4 (demo data, not an official calendar)");
        }
    }
}