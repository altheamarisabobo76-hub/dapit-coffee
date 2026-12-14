package com.dapitcoffee.service;

import com.dapitcoffee.dto.ApiDtos.*;
import com.dapitcoffee.dto.DtoMapper;
import com.dapitcoffee.entity.Supplier;
import com.dapitcoffee.exception.ApiException;
import com.dapitcoffee.repository.InventoryItemRepository;
import com.dapitcoffee.repository.SupplierRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class SupplierService {

    private final SupplierRepository supplierRepository;
    private final InventoryItemRepository inventoryItemRepository;
    private final DtoMapper mapper;
    private final ActivityLogService activityLogService;

    public SupplierService(SupplierRepository supplierRepository,
                           InventoryItemRepository inventoryItemRepository,
                           DtoMapper mapper,
                           ActivityLogService activityLogService) {
        this.supplierRepository = supplierRepository;
        this.inventoryItemRepository = inventoryItemRepository;
        this.mapper = mapper;
        this.activityLogService = activityLogService;
    }

    @Transactional(readOnly = true)
    public List<SupplierResponse> list(boolean activeOnly) {
        List<Supplier> suppliers = activeOnly
                ? supplierRepository.findByActiveTrueOrderByNameAsc()
                : supplierRepository.findAllByOrderByNameAsc();
        return suppliers.stream()
                .map(supplier -> mapper.supplier(supplier,
                        inventoryItemRepository.countBySupplier_Id(supplier.getId())))
                .toList();
    }

    @Transactional
    public SupplierResponse create(SupplierRequest request) {
        if (supplierRepository.existsByNameIgnoreCase(request.name().trim())) {
            throw ApiException.conflict("A supplier with that name already exists.");
        }
        Supplier supplier = new Supplier();
        apply(supplier, request);
        supplierRepository.save(supplier);
        activityLogService.logCurrent("SUPPLIER_CREATED", "Added supplier " + supplier.getName());
        return mapper.supplier(supplier, 0);
    }

    @Transactional
    public SupplierResponse update(Long id, SupplierRequest request) {
        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Supplier not found."));
        supplierRepository.findByNameIgnoreCase(request.name().trim())
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw ApiException.conflict("A supplier with that name already exists.");
                });
        apply(supplier, request);
        supplierRepository.save(supplier);
        activityLogService.logCurrent("SUPPLIER_UPDATED", "Updated supplier " + supplier.getName());
        return mapper.supplier(supplier, inventoryItemRepository.countBySupplier_Id(id));
    }

    @Transactional
    public MessageResponse delete(Long id) {
        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Supplier not found."));
        supplier.setActive(false);
        supplierRepository.save(supplier);
        activityLogService.logCurrent("SUPPLIER_DEACTIVATED", "Deactivated supplier " + supplier.getName());
        return new MessageResponse(supplier.getName() + " has been deactivated.");
    }

    private void apply(Supplier supplier, SupplierRequest request) {
        supplier.setName(request.name().trim());
        supplier.setContactPerson(request.contactPerson());
        supplier.setPhone(request.phone());
        supplier.setEmail(request.email());
        supplier.setAddress(request.address());
        supplier.setNotes(request.notes());
        supplier.setActive(request.active() == null || request.active());
    }
}
