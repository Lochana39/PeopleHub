package com.peoplehub.config;

import java.time.LocalDate;


import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.peoplehub.entity.Department;
import com.peoplehub.entity.Designation;
import com.peoplehub.entity.Employee;
import com.peoplehub.entity.EmployeeStatus;
import com.peoplehub.repository.DepartmentRepository;
import com.peoplehub.repository.DesignationRepository;
import com.peoplehub.repository.EmployeeRepository;


/**
 * Fills an EMPTY database with demo data. Runs only when the "dev" profile is active,
 * so it never touches a production database.
 */
@Component
@Profile("dev")
@Order(1)
public class DevDataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DevDataSeeder.class);

    private final DepartmentRepository departmentRepository;
    private final DesignationRepository designationRepository;
    private final EmployeeRepository employeeRepository;

    public DevDataSeeder(DepartmentRepository departmentRepository,
                         DesignationRepository designationRepository,
                         EmployeeRepository employeeRepository) {
        this.departmentRepository = departmentRepository;
        this.designationRepository = designationRepository;
        this.employeeRepository = employeeRepository;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (departmentRepository.count() > 0
                || designationRepository.count() > 0
                || employeeRepository.count() > 0) {
            log.info("Development seed data skipped: the database already contains data");
            return;
        }

        Designation engManager = designationRepository.save(new Designation("Engineering Manager"));
        Designation softwareEngineer = designationRepository.save(new Designation("Software Engineer"));
        Designation qaEngineer = designationRepository.save(new Designation("QA Engineer"));
        Designation hrManager = designationRepository.save(new Designation("HR Manager"));
        Designation hrExecutive = designationRepository.save(new Designation("HR Executive"));
        Designation financeManager = designationRepository.save(new Designation("Finance Manager"));
        Designation accountant = designationRepository.save(new Designation("Accountant"));
        Designation salesManager = designationRepository.save(new Designation("Sales Manager"));
        Designation salesExecutive = designationRepository.save(new Designation("Sales Executive"));

        Department engineering = departmentRepository.save(
                new Department("Engineering", "Software development and quality"));
        Department hr = departmentRepository.save(
                new Department("Human Resources", "People operations and hiring"));
        Department finance = departmentRepository.save(
                new Department("Finance", "Accounts and budgeting"));
        Department sales = departmentRepository.save(
                new Department("Sales", "Customer acquisition and accounts"));

        Employee arun = hire("EMP-001", "Arun", "Kumar", engineering, engManager, LocalDate.of(2023, 4, 10));
        hire("EMP-002", "Divya", "Menon", engineering, softwareEngineer, LocalDate.of(2024, 1, 15));
        hire("EMP-003", "Karthik", "Raj", engineering, softwareEngineer, LocalDate.of(2024, 7, 1));
        hire("EMP-004", "Meena", "Iyer", engineering, qaEngineer, LocalDate.of(2025, 2, 17));
        Employee priya = hire("EMP-005", "Priya", "Sharma", hr, hrManager, LocalDate.of(2022, 9, 5));
        hire("EMP-006", "Suresh", "Babu", hr, hrExecutive, LocalDate.of(2025, 6, 2));
        Employee anita = hire("EMP-007", "Anita", "Das", finance, financeManager, LocalDate.of(2021, 11, 22));
        hire("EMP-008", "Ravi", "Nair", finance, accountant, LocalDate.of(2024, 3, 11));
        Employee lakshmi = hire("EMP-009", "Lakshmi", "Narayanan", sales, salesManager, LocalDate.of(2022, 2, 14));
        hire("EMP-010", "Vikram", "Patel", sales, salesExecutive, LocalDate.of(2025, 1, 6));
        hire("EMP-011", "Sneha", "Reddy", sales, salesExecutive, LocalDate.of(2025, 8, 18));

        // One inactive employee, so status filters have something to show.
        Employee manoj = hire("EMP-012", "Manoj", "Pillai", engineering, softwareEngineer, LocalDate.of(2023, 10, 9));
        manoj.setStatus(EmployeeStatus.INACTIVE);

        // Department heads (each head belongs to the department they lead).
        engineering.setHead(arun);
        hr.setHead(priya);
        finance.setHead(anita);
        sales.setHead(lakshmi);

        log.info("Development seed data created: {} departments, {} designations, {} employees",
                departmentRepository.count(), designationRepository.count(), employeeRepository.count());
    }

    private Employee hire(String code, String firstName, String lastName,
                          Department department, Designation designation, LocalDate joiningDate) {
        String email = (firstName + "." + lastName).toLowerCase() + "@peoplehub.test";
        Employee employee = new Employee(code, firstName, lastName, email, joiningDate, department, designation);
        return employeeRepository.save(employee);
    }
}