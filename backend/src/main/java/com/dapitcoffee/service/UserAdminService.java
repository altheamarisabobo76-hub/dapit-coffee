package com.dapitcoffee.service;

import com.dapitcoffee.dto.ApiDtos.*;
import com.dapitcoffee.exception.ApiException;
import com.dapitcoffee.entity.Order;
import com.dapitcoffee.entity.Role;
import com.dapitcoffee.entity.User;
import com.dapitcoffee.repository.OrderRepository;
import com.dapitcoffee.repository.RoleRepository;
import com.dapitcoffee.repository.UserRepository;
import com.dapitcoffee.security.CurrentUserService;
import com.dapitcoffee.security.Roles;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class UserAdminService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final OrderRepository orderRepository;
    private final PasswordEncoder passwordEncoder;
    private final CurrentUserService currentUserService;
    private final ActivityLogService activityLogService;

    public UserAdminService(UserRepository userRepository,
                            RoleRepository roleRepository,
                            OrderRepository orderRepository,
                            PasswordEncoder passwordEncoder,
                            CurrentUserService currentUserService,
                            ActivityLogService activityLogService) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.orderRepository = orderRepository;
        this.passwordEncoder = passwordEncoder;
        this.currentUserService = currentUserService;
        this.activityLogService = activityLogService;
    }

    @Transactional(readOnly = true)
    public List<CustomerResponse> customers() {
        List<Order> orders = orderRepository.findAllByOrderByCreatedAtDesc();
        Map<Long, long[]> counts = new HashMap<>();
        Map<Long, BigDecimal> spend = new HashMap<>();
        for (Order order : orders) {
            Long id = order.getCustomer().getId();
            long[] count = counts.computeIfAbsent(id, key -> new long[1]);
            count[0]++;
            if (order.getPaymentStatus() == com.dapitcoffee.entity.PaymentStatus.PAID) {
                spend.merge(id, order.getTotal(), BigDecimal::add);
            }
        }
        return userRepository.findAllByRole_NameOrderByCreatedAtDesc("CUSTOMER").stream()
                .map(user -> new CustomerResponse(
                        user.getId(),
                        user.getFullName(),
                        user.getEmail(),
                        user.getPhone(),
                        user.getAddress(),
                        user.isActive(),
                        user.getCreatedAt(),
                        counts.getOrDefault(user.getId(), new long[1])[0],
                        spend.getOrDefault(user.getId(), BigDecimal.ZERO)))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<UserResponse> staff() {
        return userRepository.findAllByRole_NameInOrderByCreatedAtDesc(Roles.STAFF_ROLES)
                .stream()
                .map(user -> new UserResponse(user.getId(), user.getFullName(), user.getEmail(), user.getPhone(),
                        user.getAddress(), user.getRoleName(), user.isActive(), user.getCreatedAt(), null, null))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<UserResponse> allUsers() {
        return userRepository.findAll().stream()
                .map(user -> new UserResponse(user.getId(), user.getFullName(), user.getEmail(), user.getPhone(),
                        user.getAddress(), user.getRoleName(), user.isActive(), user.getCreatedAt(), null, null))
                .toList();
    }

    @Transactional
    public UserResponse createStaff(StaffCreateRequest request) {
        User actor = currentUserService.requireUser();
        String roleName = request.role() == null || request.role().isBlank()
                ? "STAFF" : request.role().trim().toUpperCase(Locale.ROOT);
        if (!Roles.STAFF_ROLES.contains(roleName)) {
            throw ApiException.badRequest(
                    "Role must be STAFF, CASHIER, BARISTA, INVENTORY_STAFF, ADMIN, or SYSTEM_ADMIN.");
        }
        if ("SYSTEM_ADMIN".equals(roleName) && !"SYSTEM_ADMIN".equals(actor.getRoleName())) {
            throw ApiException.forbidden("Only a system administrator can create another system administrator.");
        }
        if (userRepository.existsByEmailIgnoreCase(request.email().trim())) {
            throw ApiException.conflict("An account with that email already exists.");
        }
        Role role = roleRepository.findByName(roleName)
                .orElseThrow(() -> ApiException.notFound("Role is not configured."));
        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(request.email().trim().toLowerCase(Locale.ROOT));
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setPhone(request.phone());
        user.setAddress(request.address());
        user.setRole(role);
        user.setActive(true);
        userRepository.save(user);
        activityLogService.log(actor, "STAFF_ACCOUNT_CREATED",
                "Created " + roleName + " account for " + user.getEmail());
        return new UserResponse(user.getId(), user.getFullName(), user.getEmail(), user.getPhone(), user.getAddress(),
                user.getRoleName(), user.isActive(), user.getCreatedAt(), null, null);
    }

    @Transactional
    public UserResponse updateStatus(Long userId, StatusUpdateRequest request) {
        User actor = currentUserService.requireUser();
        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.notFound("User not found."));
        if (user.getId().equals(actor.getId()) && !request.active()) {
            throw ApiException.badRequest("You cannot deactivate your own account.");
        }
        user.setActive(request.active());
        userRepository.save(user);
        activityLogService.log(actor, "USER_STATUS_UPDATED",
                (request.active() ? "Activated " : "Deactivated ") + user.getEmail());
        return new UserResponse(user.getId(), user.getFullName(), user.getEmail(), user.getPhone(), user.getAddress(),
                user.getRoleName(), user.isActive(), user.getCreatedAt(), null, null);
    }

    @Transactional
    public UserResponse updateRole(Long userId, RoleUpdateRequest request) {
        User actor = currentUserService.requireUser();
        if (!"SYSTEM_ADMIN".equals(actor.getRoleName())) {
            throw ApiException.forbidden("Only a system administrator can change roles.");
        }
        String roleName = request.role().trim().toUpperCase(Locale.ROOT);
        Role role = roleRepository.findByName(roleName)
                .orElseThrow(() -> ApiException.badRequest("Unknown role: " + roleName));
        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.notFound("User not found."));
        if (user.getId().equals(actor.getId()) && !"SYSTEM_ADMIN".equals(roleName)) {
            throw ApiException.badRequest("You cannot remove your own system administrator role.");
        }
        user.setRole(role);
        userRepository.save(user);
        activityLogService.log(actor, "USER_ROLE_UPDATED", "Changed " + user.getEmail() + " to role " + roleName);
        return new UserResponse(user.getId(), user.getFullName(), user.getEmail(), user.getPhone(), user.getAddress(),
                user.getRoleName(), user.isActive(), user.getCreatedAt(), null, null);
    }

}
