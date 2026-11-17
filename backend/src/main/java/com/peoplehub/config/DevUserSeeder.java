package com.peoplehub.config;

import java.time.LocalDate;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.peoplehub.entity.Department;
import com.peoplehub.entity.Designation;
import com.peoplehub.entity.Employee;
import com.peoplehub.entity.Role;
import com.peoplehub.entity.User;
import com.peoplehub.repository.DepartmentRepository;
import com.peoplehub.repository.DesignationRepository;
import com.peoplehub.repository.EmployeeRepository;
import com.peoplehub.repository.UserRepository;

@Component
@Profile("dev")
@Order(2)
public class DevUserSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DevUserSeeder.class);
    private static final String ADMIN_EMAIL = "asha.admin@peoplehub.test";

    private final UserRepository userRepository;
    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final DesignationRepository designationRepository;
    private final PasswordEncoder passwordEncoder;
    private final String seedPassword;

    public DevUserSeeder(UserRepository userRepository,
                         EmployeeRepository employeeRepository,
                         DepartmentRepository departmentRepository,
                         DesignationRepository designationRepository,
                         PasswordEncoder passwordEncoder,
                         @Value("${peoplehub.seed.password:}") String seedPassword) {
        this.userRepository = userRepository;
        this.employeeRepository = employeeRepository;
        this.departmentRepository = departmentRepository;
        this.designationRepository = designationRepository;
        this.passwordEncoder = passwordEncoder;
        this.seedPassword = seedPassword;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (seedPassword == null || seedPassword.length() < 8) {
            log.warn("Demo accounts NOT created: set the SEED_PASSWORD environment variable (8 to 72 characters)");
            return;
        }
        if (userRepository.count() > 0) {
            log.info("Demo accounts skipped: the users table already has data");
            return;
        }

        Employee admin = ensureAdminEmployee();
        if (admin == null) {
            log.warn("Demo accounts NOT created: no departments exist yet (the dev data seeder must run first)");
            return;
        }

        createUser(admin, Role.ADMIN);
        createUserFor("priya.sharma@peoplehub.test", Role.HR);
        createUserFor("divya.menon@peoplehub.test", Role.EMPLOYEE);
        createUserFor("karthik.raj@peoplehub.test", Role.EMPLOYEE);
        // Manoj is INACTIVE in the seed data, so he must NOT be able to sign in.
        createUserFor("manoj.pillai@peoplehub.test", Role.EMPLOYEE);

        log.info("Demo accounts created: {} users", userRepository.count());
    }

    private Employee ensureAdminEmployee() {
        return employeeRepository.findByEmailIgnoreCase(ADMIN_EMAIL).orElseGet(() -> {
            Department department = departmentRepository.findAll().stream().findFirst().orElse(null);
            if (department == null) {
                return null;
            }
            Designation designation = designationRepository.findByTitleIgnoreCase("System Administrator")
                    .orElseGet(() -> designationRepository.save(new Designation("System Administrator")));
            return employeeRepository.save(new Employee("EMP-000", "Asha", "Admin", ADMIN_EMAIL,
                    LocalDate.of(2022, 1, 3), department, designation));
        });
    }

    private void createUserFor(String email, Role role) {
        employeeRepository.findByEmailIgnoreCase(email).ifPresentOrElse(
                employee -> createUser(employee, role),
                () -> log.warn("No employee with email {}: account skipped", email));
    }

    private void createUser(Employee employee, Role role) {
        User user = new User(employee.getEmail().toLowerCase(),
                passwordEncoder.encode(seedPassword), role, employee);
        // Dev-only demo accounts (created only in the "dev" profile). Accounts made through the API
        // always get a temporary password that must be changed.
        user.setMustChangePassword(false);
        userRepository.save(user);
    }
}