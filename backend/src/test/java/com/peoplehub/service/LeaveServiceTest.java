package com.peoplehub.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.test.util.ReflectionTestUtils;

import com.peoplehub.config.AttendancePolicy;
import com.peoplehub.dto.LeaveApplyRequest;
import com.peoplehub.dto.LeaveRequestResponse;
import com.peoplehub.entity.Department;
import com.peoplehub.entity.Designation;
import com.peoplehub.entity.Employee;
import com.peoplehub.entity.Holiday;
import com.peoplehub.entity.LeaveBalance;
import com.peoplehub.entity.LeaveRequest;
import com.peoplehub.entity.LeaveStatus;
import com.peoplehub.entity.LeaveType;
import com.peoplehub.entity.Role;
import com.peoplehub.exception.BadRequestException;
import com.peoplehub.exception.BusinessRuleException;
import com.peoplehub.exception.ResourceNotFoundException;
import com.peoplehub.mapper.LeaveMapper;
import com.peoplehub.repository.EmployeeRepository;
import com.peoplehub.repository.HolidayRepository;
import com.peoplehub.repository.LeaveBalanceRepository;
import com.peoplehub.repository.LeaveRequestRepository;
import com.peoplehub.repository.LeaveTypeRepository;
import com.peoplehub.security.PeopleHubAuthenticationToken;

@ExtendWith(MockitoExtension.class)
class LeaveServiceTest {

    @Mock private LeaveRequestRepository leaveRequestRepository;
    @Mock private LeaveBalanceRepository balanceRepository;
    @Mock private LeaveTypeRepository leaveTypeRepository;
    @Mock private EmployeeRepository employeeRepository;
    @Mock private HolidayRepository holidayRepository;
    @Mock private AuditService auditService;

    private LeaveService service;
    private Department department;
    private Designation designation;
    private Employee employee;
    private LeaveType annual;

    @BeforeEach
    void setUp() {
        // The clock is fixed at Friday 20 November 2026, 10:00 in India.
        Clock clock = Clock.fixed(Instant.parse("2026-11-20T04:30:00Z"), ZoneOffset.UTC);
        AttendancePolicy policy = new AttendancePolicy(clock, "Asia/Kolkata", "09:30", 15, 240);
        service = new LeaveService(leaveRequestRepository, balanceRepository, leaveTypeRepository,
                employeeRepository, holidayRepository, new LeaveMapper(), policy, auditService);

        department = new Department("Engineering", null);
        designation = new Designation("Software Engineer");
        employee = employee(7L, "EMP-100");

        annual = new LeaveType("Annual Leave", null, 18, true);
        ReflectionTestUtils.setField(annual, "id", 1L);

        // Sign in as that employee (user id 70, employee id 7).
        Jwt jwt = Jwt.withTokenValue("test-token").header("alg", "HS256").claim("uid", 70L).build();
        SecurityContextHolder.getContext().setAuthentication(new PeopleHubAuthenticationToken(
                jwt, List.of(new SimpleGrantedAuthority("ROLE_EMPLOYEE")), "test.user@example.test",
                70L, 7L, Role.EMPLOYEE, false));
    }

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    private Employee employee(Long id, String code) {
        Employee result = new Employee(code, "Test", "User", code.toLowerCase() + "@example.test",
                LocalDate.of(2024, 1, 1), department, designation);
        ReflectionTestUtils.setField(result, "id", id);
        return result;
    }

    private void stubEmployeeAndType() {
        when(employeeRepository.findByIdForUpdate(7L)).thenReturn(Optional.of(employee));
        when(leaveTypeRepository.findById(1L)).thenReturn(Optional.of(annual));
    }

    private LeaveApplyRequest apply(LocalDate start, LocalDate end) {
        return new LeaveApplyRequest(1L, start, end, "Family function");
    }

    // ---------- applying ----------

    @Test
    void startDateAfterEndDateIsRejected() {
        stubEmployeeAndType();

        assertThatThrownBy(() -> service.apply(apply(LocalDate.of(2026, 12, 3), LocalDate.of(2026, 12, 1))))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Start date cannot be after end date");
    }

    @Test
    void aRequestCannotSpanTwoCalendarYears() {
        stubEmployeeAndType();

        assertThatThrownBy(() -> service.apply(apply(LocalDate.of(2026, 12, 30), LocalDate.of(2027, 1, 2))))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("two calendar years");
    }

    @Test
    void leaveCannotStartMoreThanSevenDaysInThePast() {
        stubEmployeeAndType();

        // Today is 20 November, so 12 November is 8 days ago.
        assertThatThrownBy(() -> service.apply(apply(LocalDate.of(2026, 11, 12), LocalDate.of(2026, 11, 13))))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("7 days in the past");
    }

    @Test
    void aWeekendOnlyRequestHasNoWorkingDays() {
        stubEmployeeAndType();

        // 5 and 6 December 2026 are a Saturday and a Sunday.
        assertThatThrownBy(() -> service.apply(apply(LocalDate.of(2026, 12, 5), LocalDate.of(2026, 12, 6))))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("no working days");
    }

    @Test
    void holidaysAndWeekendsAreNotCountedAndPendingDaysAreReserved() {
        stubEmployeeAndType();
        when(holidayRepository.findByHolidayDateBetweenOrderByHolidayDate(any(LocalDate.class), any(LocalDate.class)))
                .thenReturn(List.of(new Holiday(LocalDate.of(2026, 12, 25), "Christmas Day")));
        LeaveBalance balance = new LeaveBalance(employee, annual, 2026, 18);
        when(balanceRepository.findByEmployeeIdAndLeaveTypeIdAndBalanceYear(7L, 1L, 2026))
                .thenReturn(Optional.of(balance));
        when(leaveRequestRepository.save(any(LeaveRequest.class))).thenAnswer(call -> call.getArgument(0));

        // Thursday 24 to Monday 28 December: only the 24th and the 28th are working days.
        LeaveRequestResponse response = service.apply(apply(LocalDate.of(2026, 12, 24), LocalDate.of(2026, 12, 28)));

        assertThat(response.days()).isEqualTo(2);
        assertThat(response.status()).isEqualTo(LeaveStatus.PENDING);
        assertThat(balance.getPendingDays()).isEqualTo(2);
        assertThat(balance.getAvailableDays()).isEqualTo(16);
    }

    @Test
    void notEnoughBalanceIsRejectedAndNothingIsSaved() {
        stubEmployeeAndType();
        when(balanceRepository.findByEmployeeIdAndLeaveTypeIdAndBalanceYear(7L, 1L, 2026))
                .thenReturn(Optional.of(new LeaveBalance(employee, annual, 2026, 2)));

        // 1 to 3 December 2026 is Tuesday to Thursday: 3 working days, but only 2 are available.
        assertThatThrownBy(() -> service.apply(apply(LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 3))))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("Insufficient Annual Leave balance: 2 day(s) available, 3 requested");

        verify(leaveRequestRepository, never()).save(any(LeaveRequest.class));
    }

    @Test
    void anOverlappingRequestIsRejected() {
        stubEmployeeAndType();
        when(leaveRequestRepository.countOverlaps(eq(7L), any(), any(LocalDate.class), any(LocalDate.class)))
                .thenReturn(1L);

        assertThatThrownBy(() -> service.apply(apply(LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 3))))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("overlap");
    }

    // ---------- cancelling ----------

    @Test
    void cancellingAPendingRequestGivesTheReservedDaysBack() {
        LeaveBalance balance = new LeaveBalance(employee, annual, 2026, 18);
        balance.setPendingDays(3);
        LeaveRequest request = pendingRequest(employee);
        when(employeeRepository.findByIdForUpdate(7L)).thenReturn(Optional.of(employee));
        when(leaveRequestRepository.fetchById(55L)).thenReturn(Optional.of(request));
        when(balanceRepository.findByEmployeeIdAndLeaveTypeIdAndBalanceYear(7L, 1L, 2026))
                .thenReturn(Optional.of(balance));

        LeaveRequestResponse response = service.cancel(55L);

        assertThat(response.status()).isEqualTo(LeaveStatus.CANCELLED);
        assertThat(balance.getPendingDays()).isZero();
        assertThat(balance.getAvailableDays()).isEqualTo(18);
    }

    @Test
    void anApprovedRequestCannotBeCancelled() {
        LeaveRequest request = pendingRequest(employee);
        request.setStatus(LeaveStatus.APPROVED);
        when(employeeRepository.findByIdForUpdate(7L)).thenReturn(Optional.of(employee));
        when(leaveRequestRepository.fetchById(55L)).thenReturn(Optional.of(request));

        assertThatThrownBy(() -> service.cancel(55L))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("Only pending requests can be cancelled");
    }

    @Test
    void anotherEmployeesRequestLooksLikeItDoesNotExist() {
        Employee other = employee(8L, "EMP-200");
        LeaveRequest request = pendingRequest(other);
        when(employeeRepository.findByIdForUpdate(7L)).thenReturn(Optional.of(employee));
        when(leaveRequestRepository.fetchById(55L)).thenReturn(Optional.of(request));

        assertThatThrownBy(() -> service.cancel(55L)).isInstanceOf(ResourceNotFoundException.class);
    }

    private LeaveRequest pendingRequest(Employee owner) {
        LeaveRequest request = new LeaveRequest(owner, annual, LocalDate.of(2026, 12, 1),
                LocalDate.of(2026, 12, 3), 3, "Family function");
        ReflectionTestUtils.setField(request, "id", 55L);
        return request;
    }
}