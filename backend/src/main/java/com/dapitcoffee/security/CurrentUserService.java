package com.dapitcoffee.security;

import com.dapitcoffee.entity.User;
import com.dapitcoffee.exception.ApiException;
import com.dapitcoffee.repository.UserRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class CurrentUserService {

    private final UserRepository userRepository;

    public CurrentUserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public User requireUser() {
        return currentUser().orElseThrow(() -> ApiException.unauthorized("Please sign in to continue."));
    }

    public Optional<User> currentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof UserPrincipal principal)) {
            return Optional.empty();
        }
        return userRepository.findById(principal.getId());
    }

    public boolean isStaff() {
        String role = requireUser().getRoleName();
        return "STAFF".equals(role) || "ADMIN".equals(role) || "SYSTEM_ADMIN".equals(role);
    }

    public boolean isAdmin() {
        String role = requireUser().getRoleName();
        return "ADMIN".equals(role) || "SYSTEM_ADMIN".equals(role);
    }
}
