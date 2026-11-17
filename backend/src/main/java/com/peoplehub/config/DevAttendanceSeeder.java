package com.peoplehub.config;

import java.time.DayOfWeek;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.peoplehub.entity.Attendance;
import com.peoplehub.entity.Employee;
import com.peoplehub.entity.EmployeeStatus;
import com.peoplehub.repository.AttendanceRepository;
import com.peoplehub.repository.EmployeeRepository;

@Component
@Profile("dev")
@Order(3)
public class DevAttendanceSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DevAttendanceSeeder.class);

    private final AttendanceRepository attendanceRepository;
    private final EmployeeRepository employeeRepository;
    private final AttendancePolicy policy;

    public DevAttendanceSeeder(AttendanceRepository attendanceRepository,
                               EmployeeRepository employeeRepository,
                               AttendancePolicy policy) {
        this.attendanceRepository = attendanceRepository;
        this.employeeRepository = employeeRepository;
        this.policy = policy;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (attendanceRepository.count() > 0) {
            log.info("Development attendance data skipped: the attendance table already has data");
            return;
        }

        List<Employee> employees = employeeRepository.findAll(Sort.by("id")).stream()
                .filter(e -> e.getStatus() == EmployeeStatus.ACTIVE)
                .toList();

        // The 20 most recent weekdays before today. Today is left empty for live check-in tests.
        List<LocalDate> days = new ArrayList<>();
        for (LocalDate day = policy.today().minusDays(1); days.size() < 20; day = day.minusDays(1)) {
            DayOfWeek weekday = day.getDayOfWeek();
            if (weekday != DayOfWeek.SATURDAY && weekday != DayOfWeek.SUNDAY) {
                days.add(day);
            }
        }

        List<Attendance> records = new ArrayList<>();
        for (int e = 0; e < employees.size(); e++) {
            Employee employee = employees.get(e);
            for (int d = 0; d < days.size(); d++) {
                LocalDate day = days.get(d);
                if (day.isBefore(employee.getJoiningDate())) {
                    continue;
                }
                if ((e + d) % 11 == 0) {
                    continue; // no record that day
                }

                int inMinutes = 9 * 60 + 10 + ((e * 7 + d * 13) % 50); // between 09:10 and 09:59
                Instant checkIn = policy.toInstant(day, LocalTime.of(inMinutes / 60, inMinutes % 60));

                Instant checkOut;
                if ((e + d) % 23 == 5) {
                    checkOut = null; // forgot to check out: stays missing, never invented
                } else if ((e * 3 + d) % 17 == 0) {
                    checkOut = checkIn.plus(Duration.ofHours(3)); // short day
                } else {
                    int outMinutes = 17 * 60 + 30 + ((e * 5 + d * 3) % 60); // between 17:30 and 18:29
                    checkOut = policy.toInstant(day, LocalTime.of(outMinutes / 60, outMinutes % 60));
                }

                records.add(new Attendance(employee, day, checkIn, checkOut, policy.statusFor(checkIn, checkOut)));
            }
        }

        attendanceRepository.saveAll(records);
        log.info("Development attendance data created: {} records", records.size());
    }
}