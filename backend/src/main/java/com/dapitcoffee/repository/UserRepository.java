package com.dapitcoffee.repository;

import com.dapitcoffee.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    List<User> findAllByRole_NameOrderByCreatedAtDesc(String role);
    List<User> findAllByRole_NameInOrderByCreatedAtDesc(Collection<String> roles);
    long countByRole_Name(String role);
    long countByRole_NameAndActiveTrue(String role);
}
