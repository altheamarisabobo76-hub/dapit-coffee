package com.dapitcoffee.repository;

import com.dapitcoffee.entity.AddOn;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AddOnRepository extends JpaRepository<AddOn, Long> {

    List<AddOn> findAllByOrderByDisplayOrderAscIdAsc();

    List<AddOn> findByActiveTrueOrderByDisplayOrderAscIdAsc();

    Optional<AddOn> findByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCase(String name);
}
