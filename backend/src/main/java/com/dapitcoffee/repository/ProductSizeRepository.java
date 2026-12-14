package com.dapitcoffee.repository;

import com.dapitcoffee.entity.ProductSize;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProductSizeRepository extends JpaRepository<ProductSize, Long> {

    List<ProductSize> findByProduct_IdOrderByDisplayOrderAscIdAsc(Long productId);

    long countByProduct_Id(Long productId);
}
