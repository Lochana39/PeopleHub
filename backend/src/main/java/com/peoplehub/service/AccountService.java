package com.peoplehub.service;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.peoplehub.dto.AccountCredentials;
import com.peoplehub.dto.AuthUserResponse;
import com.peoplehub.entity.Employee;
import com.peoplehub.entity.EmployeeStatus;
import com.peoplehub.entity.Role;
import com.peoplehub.entity.User;
import com.peoplehub.exception.BusinessRuleException;
import com.peoplehub.exception.DuplicateResourceException;
import com.peoplehub.exception.ResourceNotFoundException;
import com.peoplehub.repository.EmployeeRepository;
import com.peoplehub.repository.UserRepository;
import com.peoplehub.security.PasswordGenerator;
import com.peoplehub.security.SecurityUtils;

@Service
@Transactional
public class AccountService {

    private final UserRepository userRepository;
    private final EmployeeRepository employeeRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;

    public AccountService(UserRepository userRepository, EmployeeRepository employeeRepository,
                          PasswordEncoder passwordEncoder, AuditService auditService) {
        this.userRepository = userRepository;
        this.employeeRepository = employeeRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditService = auditService;
    }

    /** ADMIN may assign any role. HR may only assign EMPLOYEE. */
    public void assertCanAssign(Role role) {
        Role actor = SecurityUtils.currentRole();
        boolean allowed = actor == Role.ADMIN || (actor == Role.HR && role == Role.EMPLOYEE);
        if (!allowed) {
            throw new AccessDeniedException("Not allowed to assign the role " + role);
        }
    }

    /**
     * HR may not edit ADMIN employees, and may only activate or deactivate EMPLOYEE accounts.
     * Employees without a login account count as EMPLOYEE.
     */
    public void assertActorMayManage(Long employeeId, boolean statusChange) {
        if (SecurityUtils.currentRole() != Role.HR) {
            return;
        }
        Role targetRole = userRepository.findByEmployeeId(employeeId)
                .map(User::getRole)
                .orElse(Role.EMPLOYEE);
        boolean allowed = statusChange ? targetRole == Role.EMPLOYEE : targetRole != Role.ADMIN;
        if (!allowed) {
            throw new AccessDeniedException("HR may not manage this account");
        }
    }

    /** Blocks removing the only active administrator. */
    public void assertNotLastActiveAdmin(Long employeeId) {
        userRepository.findByEmployeeId(employeeId)
                .filter(user -> user.getRole() == Role.ADMIN && user.isActive())
                .ifPresent(user -> {
                    if (userRepository.countActiveByRole(Role.ADMIN, EmployeeStatus.ACTIVE) <= 1) {
                        throw new BusinessRuleException("At least one active administrator is required");
                    }
                });
    }

    /** The login email always follows the employee's work email. */
    public void syncEmail(Long employeeId, String email) {
        userRepository.findByEmployeeId(employeeId).ifPresent(user -> user.setEmail(email));
    }

    public AccountCredentials createAccount(Long employeeId, Role role) {
        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Employee", employeeId));
        assertCanAssign(role);
        if (userRepository.existsByEmployeeId(employeeId)) {
            throw new DuplicateResourceException("This employee already has a login account");
        }
        return createAccountFor(employee, role);
    }

    public AccountCredentials createAccountFor(Employee employee, Role role) {
        String email = employee.getEmail().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("A login account with email '" + email + "' already exists");
        }

        String temporaryPassword = PasswordGenerator.generate();
        User user = new User(email, passwordEncoder.encode(temporaryPassword), role, employee);
        user.setMustChangePassword(true);
        userRepository.save(user);

        auditService.record("ACCOUNT_CREATED", "User", user.getId(),
                "Login account created for " + employee.getEmployeeCode() + " with role " + role);
        return new AccountCredentials(user.getId(), user.getEmail(), role, temporaryPassword, true);
    }

    public AuthUserResponse changeRole(Long employeeId, Role newRole) {
        User user = userRepository.findByEmployeeId(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Login account of employee", employeeId));

        if (employeeId.equals(SecurityUtils.currentEmployeeId())) {
            throw new BusinessRuleException("You cannot change your own role");
        }
        if (user.getRole() == Role.ADMIN && newRole != Role.ADMIN) {
            assertNotLastActiveAdmin(employeeId);
        }

        Role oldRole = user.getRole();
        user.setRole(newRole);
        auditService.record("ROLE_CHANGED", "User", user.getId(),
                "Role of " + user.getEmployee().getEmployeeCode() + " changed from " + oldRole + " to " + newRole);
        return AuthUserResponse.from(user);
    }
}