package com.peoplehub;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.DayOfWeek;
import java.time.LocalDate;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

import com.jayway.jsonpath.JsonPath;
import com.peoplehub.entity.Department;
import com.peoplehub.entity.Designation;
import com.peoplehub.entity.Employee;
import com.peoplehub.entity.EmployeeStatus;
import com.peoplehub.entity.LeaveType;
import com.peoplehub.entity.Role;
import com.peoplehub.entity.User;
import com.peoplehub.repository.DepartmentRepository;
import com.peoplehub.repository.DesignationRepository;
import com.peoplehub.repository.EmployeeRepository;
import com.peoplehub.repository.LeaveTypeRepository;
import com.peoplehub.repository.UserRepository;

/**
 * Sends real HTTP-style requests through the real security filters, against an in-memory database.
 * Every test is rolled back.
 */
@SpringBootTest
@Transactional
class SecurityIntegrationTest {

    private static final String PASSWORD = "TestPassw0rd"; // used only by these tests

    @Autowired private WebApplicationContext context;
    @Autowired private DepartmentRepository departmentRepository;
    @Autowired private DesignationRepository designationRepository;
    @Autowired private EmployeeRepository employeeRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private LeaveTypeRepository leaveTypeRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    private MockMvc mockMvc;
    private Department department;
    private Designation designation;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();

        department = departmentRepository.save(new Department("Security Test Dept", null));
        designation = designationRepository.save(new Designation("Security Tester"));

        String hash = passwordEncoder.encode(PASSWORD);
        account("admin@sec.test", "SEC-1", Role.ADMIN, EmployeeStatus.ACTIVE, false, hash);
        account("hr@sec.test", "SEC-2", Role.HR, EmployeeStatus.ACTIVE, false, hash);
        account("emp@sec.test", "SEC-3", Role.EMPLOYEE, EmployeeStatus.ACTIVE, false, hash);
        account("emp2@sec.test", "SEC-4", Role.EMPLOYEE, EmployeeStatus.ACTIVE, false, hash);
        account("inactive@sec.test", "SEC-5", Role.EMPLOYEE, EmployeeStatus.INACTIVE, false, hash);
        account("temp@sec.test", "SEC-6", Role.EMPLOYEE, EmployeeStatus.ACTIVE, true, hash);
    }

    // ---------- login ----------

    @Test
    void aWrongPasswordIsRejected() throws Exception {
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody("emp@sec.test", "WrongPassword1")))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
    }

    @Test
    void anUnknownEmailGetsTheSameAnswerAsAWrongPassword() throws Exception {
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody("nobody@sec.test", PASSWORD)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"))
                .andExpect(jsonPath("$.message").value("Invalid email or password"));
    }

    @Test
    void aDeactivatedEmployeeCannotLogIn() throws Exception {
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody("inactive@sec.test", PASSWORD)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
    }

    // ---------- 401 and 403 ----------

    @Test
    void aRequestWithoutATokenIsRejected() throws Exception {
        mockMvc.perform(get("/api/v1/employees"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    @Test
    void aGarbageTokenIsRejected() throws Exception {
        mockMvc.perform(get("/api/v1/employees").header(HttpHeaders.AUTHORIZATION, "Bearer abc"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    @Test
    void anEmployeeCannotListEmployees() throws Exception {
        mockMvc.perform(get("/api/v1/employees").header(HttpHeaders.AUTHORIZATION, bearer("emp@sec.test")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));
    }

    @Test
    void hrCanListEmployees() throws Exception {
        mockMvc.perform(get("/api/v1/employees").header(HttpHeaders.AUTHORIZATION, bearer("hr@sec.test")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray());
    }

    @Test
    void hrCannotCreateADepartment() throws Exception {
        mockMvc.perform(post("/api/v1/departments")
                        .header(HttpHeaders.AUTHORIZATION, bearer("hr@sec.test"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Brand New Dept\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void anAdminCanCreateADepartment() throws Exception {
        mockMvc.perform(post("/api/v1/departments")
                        .header(HttpHeaders.AUTHORIZATION, bearer("admin@sec.test"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Brand New Dept\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Brand New Dept"));
    }

    @Test
    void onlyAnAdminCanReadTheAuditLog() throws Exception {
        mockMvc.perform(get("/api/v1/audit-logs").header(HttpHeaders.AUTHORIZATION, bearer("emp@sec.test")))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/audit-logs").header(HttpHeaders.AUTHORIZATION, bearer("hr@sec.test")))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/audit-logs").header(HttpHeaders.AUTHORIZATION, bearer("admin@sec.test")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray());
    }

    // ---------- business rules through the API ----------

    @Test
    void aTemporaryPasswordBlocksEverythingExceptChangingIt() throws Exception {
        String token = bearer("temp@sec.test");

        mockMvc.perform(get("/api/v1/me/profile").header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("PASSWORD_CHANGE_REQUIRED"));
        mockMvc.perform(get("/api/v1/auth/me").header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mustChangePassword").value(true));
    }

    @Test
    void anEmployeeCanCheckInOnlyOncePerDay() throws Exception {
        String token = bearer("emp@sec.test");

        mockMvc.perform(post("/api/v1/attendance/check-in").header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/v1/attendance/check-in").header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("BUSINESS_RULE_VIOLATION"));
    }

    @Test
    void anEmployeeCannotSeeAnotherEmployeesLeaveRequest() throws Exception {
        LeaveType type = leaveTypeRepository.save(new LeaveType("Security Leave", null, 10, true));
        LocalDate day = nextWorkingDay(LocalDate.now().plusDays(14));
        String body = """
                {"leaveTypeId": %d, "startDate": "%s", "endDate": "%s", "reason": "Security test"}
                """.formatted(type.getId(), day, day);

        String response = mockMvc.perform(post("/api/v1/leaves")
                        .header(HttpHeaders.AUTHORIZATION, bearer("emp@sec.test"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andReturn().getResponse().getContentAsString();
        Number id = JsonPath.read(response, "$.id");

        // The owner and HR can see it, another employee gets "not found".
        mockMvc.perform(get("/api/v1/leaves/" + id).header(HttpHeaders.AUTHORIZATION, bearer("emp@sec.test")))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/leaves/" + id).header(HttpHeaders.AUTHORIZATION, bearer("hr@sec.test")))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/leaves/" + id).header(HttpHeaders.AUTHORIZATION, bearer("emp2@sec.test")))
                .andExpect(status().isNotFound());
    }

    // ---------- reports and documentation ----------

    @Test
    void reportsAreForAdminAndHrOnly() throws Exception {
        mockMvc.perform(get("/api/v1/reports/department-summary")
                        .header(HttpHeaders.AUTHORIZATION, bearer("emp@sec.test")))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/reports/department-summary")
                        .header(HttpHeaders.AUTHORIZATION, bearer("hr@sec.test")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.columns").isArray());

        mockMvc.perform(get("/api/v1/reports/department-summary").param("format", "csv")
                        .header(HttpHeaders.AUTHORIZATION, bearer("hr@sec.test")))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("text/csv"))
                .andExpect(result -> assertThat(result.getResponse().getHeader(HttpHeaders.CONTENT_DISPOSITION))
                        .contains("attachment"));
    }

    @Test
    void theApiDocumentationIsOpenWithoutAToken() throws Exception {
        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.openapi").exists());
    }

    // ---------- helpers ----------

    private void account(String email, String code, Role role, EmployeeStatus status,
                         boolean mustChangePassword, String hash) {
        Employee employee = new Employee(code, "Test", code, email,
                LocalDate.of(2024, 1, 1), department, designation);
        employee.setStatus(status);
        employeeRepository.save(employee);

        User user = new User(email, hash, role, employee);
        user.setMustChangePassword(mustChangePassword);
        userRepository.save(user);
    }

    private String loginBody(String email, String password) {
        return "{\"email\":\"%s\",\"password\":\"%s\"}".formatted(email, password);
    }

    private String bearer(String email) throws Exception {
        String response = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody(email, PASSWORD)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String token = JsonPath.read(response, "$.accessToken");
        return "Bearer " + token;
    }

    private LocalDate nextWorkingDay(LocalDate from) {
        LocalDate day = from;
        while (day.getDayOfWeek() == DayOfWeek.SATURDAY || day.getDayOfWeek() == DayOfWeek.SUNDAY) {
            day = day.plusDays(1);
        }
        return day;
    }
}