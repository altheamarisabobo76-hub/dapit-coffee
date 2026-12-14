package com.dapitcoffee.security;

import java.util.List;

/** Canonical role names and grouped role lists used across the application. */
public final class Roles {

    public static final String CUSTOMER = "CUSTOMER";
    public static final String STAFF = "STAFF";
    public static final String CASHIER = "CASHIER";
    public static final String BARISTA = "BARISTA";
    public static final String INVENTORY_STAFF = "INVENTORY_STAFF";
    public static final String ADMIN = "ADMIN";
    public static final String SYSTEM_ADMIN = "SYSTEM_ADMIN";

    /** Every account that can open a staff workspace. */
    public static final List<String> STAFF_ROLES = List.of(
            STAFF, CASHIER, BARISTA, INVENTORY_STAFF, ADMIN, SYSTEM_ADMIN);

    /** Accounts that can manage the shop. */
    public static final List<String> MANAGEMENT_ROLES = List.of(ADMIN, SYSTEM_ADMIN);

    /** Accounts that can take payments and verify GCash references. */
    public static final List<String> PAYMENT_ROLES = List.of(
            STAFF, CASHIER, ADMIN, SYSTEM_ADMIN);

    /** Accounts that can manage stock, recipes, suppliers and alerts. */
    public static final List<String> INVENTORY_ROLES = List.of(
            STAFF, INVENTORY_STAFF, ADMIN, SYSTEM_ADMIN);

    /** Accounts that can move orders through preparation. */
    public static final List<String> ORDER_ROLES = List.of(
            STAFF, CASHIER, BARISTA, ADMIN, SYSTEM_ADMIN);

    private Roles() {
    }

    public static boolean isStaff(String role) {
        return role != null && STAFF_ROLES.contains(role);
    }
}
