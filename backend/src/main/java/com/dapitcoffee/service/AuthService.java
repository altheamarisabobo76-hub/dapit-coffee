package com.dapitcoffee.service;

import com.dapitcoffee.dto.ApiDtos.*;
import com.dapitcoffee.dto.DtoMapper;
import com.dapitcoffee.entity.Role;
import com.dapitcoffee.entity.User;
import com.dapitcoffee.exception.ApiException;
import com.dapitcoffee.messaging.EventPublisher;
import com.dapitcoffee.messaging.NotificationEvent;
import com.dapitcoffee.repository.RoleRepository;
import com.dapitcoffee.repository.UserRepository;
import com.dapitcoffee.security.CurrentUserService;
import com.dapitcoffee.security.JwtService;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final DtoMapper mapper;
    private final CurrentUserService currentUserService;
    private final ActivityLogService activityLogService;
    private final EventPublisher eventPublisher;

    public AuthService(UserRepository userRepository,
                       RoleRepository roleRepository,
                       PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager,
                       JwtService jwtService,
                       DtoMapper mapper,
                       CurrentUserService currentUserService,
                       ActivityLogService activityLogService,
                       EventPublisher eventPublisher) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.mapper = mapper;
        this.currentUserService = currentUserService;
        this.activityLogService = activityLogService;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("An account with that email already exists. Please sign in instead.");
        }
        Role customerRole = roleRepository.findByName("CUSTOMER")
                .orElseThrow(() -> ApiException.notFound("Customer role is not configured."));

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setPhone(request.phone());
        user.setAddress(request.address());
        user.setRole(customerRole);
        user.setActive(true);
        userRepository.save(user);

        activityLogService.log(user, "CUSTOMER_REGISTERED", "New customer account created: " + email);
        notifyAdminsOfRegistration(user);

        return new AuthResponse(jwtService.generateToken(user), "Bearer", mapper.user(user));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.email().trim().toLowerCase(), request.password()));
        User user = userRepository.findByEmailIgnoreCase(request.email().trim())
                .orElseThrow(() -> ApiException.unauthorized("Invalid email or password."));
        if (!user.isActive()) {
            throw ApiException.forbidden("This account has been deactivated. Please contact the administrator.");
        }
        return new AuthResponse(jwtService.generateToken(user), "Bearer", mapper.user(user));
    }

    @Transactional(readOnly = true)
    public UserResponse me() {
        return mapper.user(currentUserService.requireUser());
    }

    @Transactional
    public UserResponse updateProfile(ProfileUpdateRequest request) {
        User user = currentUserService.requireUser();
        user.setFullName(request.fullName().trim());
        user.setPhone(request.phone());
        user.setAddress(request.address());
        userRepository.save(user);
        activityLogService.log(user, "PROFILE_UPDATED", "Profile details updated");
        return mapper.user(user);
    }

    @Transactional
    public MessageResponse changePassword(ChangePasswordRequest request) {
        User user = currentUserService.requireUser();
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw ApiException.badRequest("Your current password is incorrect.");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
        activityLogService.log(user, "PASSWORD_CHANGED", "Account password changed");
        return new MessageResponse("Your password has been updated.");
    }

    private void notifyAdminsOfRegistration(User customer) {
        List<Long> recipients = new ArrayList<>();
        userRepository.findAllByRole_NameInOrderByCreatedAtDesc(List.of("ADMIN", "SYSTEM_ADMIN"))
                .forEach(admin -> recipients.add(admin.getId()));
        if (!recipients.isEmpty()) {
            eventPublisher.publish(new NotificationEvent(
                    recipients,
                    "New customer registration",
                    customer.getFullName() + " (" + customer.getEmail() + ") just created an account.",
                    "ACCOUNT",
                    "/admin/customers"
            ));
        }
    }
}
