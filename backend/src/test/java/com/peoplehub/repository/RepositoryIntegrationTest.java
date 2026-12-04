package com.peoplehub.repository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.transaction.annotation.Transactional;

import com.peoplehub.entity.Attendance;
import com.peoplehub.entity.AttendanceStatus;
import com.peoplehub.entity.Department;
import com.peoplehub.entity.Designation;
import com.peoplehub.entity.Employee;
import com.peoplehub.entity.EmployeeStatus;
import com.peoplehub.entity.LeaveRequest;
import com.peoplehub.entity.LeaveStatus;
import com.peoplehub.entity.LeaveType;

/** Runs against an in-memory H2 database. Every test is rolled back, so nothing is left behind. */
@SpringBootTest
@Transactional
class RepositoryIntegrationTest {

    @Autowired private DepartmentRepository departmentRepository;
    @Autowired private DesignationRepository designationRepository;
    @Autowired private EmployeeRepository employeeRepository;
    @Autowired private AttendanceRepository attendanceRepository;
    @Autowired private LeaveTypeRepository leaveTypeRepository;
    @Autowired private LeaveRequestRepository leaveRequestRepository;

    private Department department;
    private Designation designation;

    @BeforeEach
    void setUp() {
        department = departmentRepository.save(new Department("Test Department", null));
        designation = designationRepository.save(new Designation("Tester"));
    }

    private Employee employee(String code, String firstName, String lastName, String email) {
        return employeeRepository.save(new Employee(code, firstName, lastName, email,
                LocalDate.of(2024, 1, 1), department, designation));
    }

    @Test
    void emailLookupIgnoresCase() {
        employee("T-1", "Alex", "One", "Person@Example.Test");

        assertThat(employeeRepository.existsByEmailIgnoreCase("person@example.test")).isTrue();
        assertThat(employeeRepository.existsByEmailIgnoreCase("someone.else@example.test")).isFalse();
    }

    @Test
    void theDatabaseRejectsADuplicateEmail() {
        employee("T-1", "Alex", "One", "same@example.test");

        assertThatThrownBy(() -> employeeRepository.saveAndFlush(
                new Employee("T-2", "Sam", "Two", "same@example.test",
                        LocalDate.of(2024, 1, 1), department, designation)))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void anEmployeeHasAtMostOneAttendanceRecordPerDay() {
        Employee person = employee("T-2", "Sam", "Two", "two@example.test");
        LocalDate day = LocalDate.of(2026, 11, 20);
        attendanceRepository.saveAndFlush(new Attendance(person, day,
                Instant.parse("2026-11-20T04:00:00Z"), null, AttendanceStatus.PRESENT));

        assertThatThrownBy(() -> attendanceRepository.saveAndFlush(new Attendance(person, day,
                Instant.parse("2026-11-20T05:00:00Z"), null, AttendanceStatus.LATE)))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void theOverlapCheckCountsOnlyPendingAndApprovedRequests() {
        LeaveType type = leaveTypeRepository.save(new LeaveType("Test Leave", null, 10, true));
        Employee person = employee("T-3", "Pat", "Three", "three@example.test");

        leaveRequestRepository.save(new LeaveRequest(person, type,
                LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 3), 3, "Trip"));
        LeaveRequest cancelled = leaveRequestRepository.save(new LeaveRequest(person, type,
                LocalDate.of(2026, 12, 10), LocalDate.of(2026, 12, 12), 3, "Trip"));
        cancelled.setStatus(LeaveStatus.CANCELLED);
        leaveRequestRepository.flush();

        List<LeaveStatus> active = List.of(LeaveStatus.PENDING, LeaveStatus.APPROVED);

        // Touches the pending request.
        assertThat(leaveRequestRepository.countOverlaps(person.getId(), active,
                LocalDate.of(2026, 12, 2), LocalDate.of(2026, 12, 5))).isEqualTo(1L);
        // Falls in the gap between the two requests.
        assertThat(leaveRequestRepository.countOverlaps(person.getId(), active,
                LocalDate.of(2026, 12, 4), LocalDate.of(2026, 12, 9))).isZero();
        // Overlaps only the cancelled request, which does not block anything.
        assertThat(leaveRequestRepository.countOverlaps(person.getId(), active,
                LocalDate.of(2026, 12, 10), LocalDate.of(2026, 12, 12))).isZero();
    }

    @Test
    void theEmployeeFilterSearchesNamesAndTreatsPercentAsPlainText() {
        employee("T-4", "Zed", "Quinn", "zed@example.test");

        assertThat(search("zed", null)).hasSize(1);
        assertThat(search("zed quinn", null)).hasSize(1);
        assertThat(search("100%", null)).isEmpty();
        assertThat(search(null, EmployeeStatus.INACTIVE)).isEmpty();
    }

    private List<Employee> search(String text, EmployeeStatus status) {
        return employeeRepository.findAll(
                EmployeeSpecifications.filter(text, null, null, status), PageRequest.of(0, 10)).getContent();
    }
}