-- ============================================================================
--  DAPIT COFFEE SHOP MANAGEMENT SYSTEM
--  Complete MySQL database schema + sample data
--  Database : dapit_coffee_shop
--  Engine   : InnoDB / utf8mb4
--  Tested   : MySQL 8.0
--
--  Import (Windows CMD):
--    "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p < "database\dapit_coffee_shop.sql"
--  Import (Windows PowerShell — PowerShell has no "<" redirection):
--    cmd /c '"C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p < "database\dapit_coffee_shop.sql"'
--  Import (MySQL 8 --execute):
--    & "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p -e "SOURCE C:/path/to/database/dapit_coffee_shop.sql"
--
--  Import (MySQL Workbench): Server > Data Import > Import from Self-Contained File
--  Import (phpMyAdmin / XAMPP): Import tab > choose this file > Go
--
--  Demo accounts (passwords are BCrypt hashed below):
--    System Admin : sysadmin@dapitcoffee.com  / SysAdmin@123
--    Owner/Admin  : admin@dapitcoffee.com     / Admin@123
--    Cashier      : cashier@dapitcoffee.com   / Staff@123
--    Barista      : barista@dapitcoffee.com   / Staff@123
--    Inventory    : inventory@dapitcoffee.com / Staff@123
--    Staff        : staff@dapitcoffee.com     / Staff@123
--    Customer     : customer@example.com      / Customer@123
--    Customer     : juan@example.com          / Customer@123
--
--  The backend uses ddl-auto=update, so importing this file is optional when
--  the application has permission to create its own schema and seed data.
-- ============================================================================



/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `dapit_coffee_shop` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;

USE `dapit_coffee_shop`;
DROP TABLE IF EXISTS `activity_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `activity_logs` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `action` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `details` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `ip_address` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `user_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FK5bm1lt4f4eevt8lv2517soakd` (`user_id`),
  CONSTRAINT `FK5bm1lt4f4eevt8lv2517soakd` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `activity_logs` WRITE;
/*!40000 ALTER TABLE `activity_logs` DISABLE KEYS */;
INSERT INTO `activity_logs` VALUES (1,'SYSTEM_SETUP','2026-12-13 08:41:21.809388','Dapit Coffee initial data created by the application seeder.','127.0.0.1',2);
/*!40000 ALTER TABLE `activity_logs` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `add_ons`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `add_ons` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `active` bit(1) NOT NULL,
  `display_order` int NOT NULL,
  `name` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `price` decimal(10,2) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKf6fbv6of4pqkknc6mhrtpx2yc` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `add_ons` WRITE;
/*!40000 ALTER TABLE `add_ons` DISABLE KEYS */;
INSERT INTO `add_ons` VALUES (1,_binary '',1,'Extra Espresso Shot',30.00),(2,_binary '',2,'Oat Milk',35.00),(3,_binary '',3,'Vanilla Syrup',20.00),(4,_binary '',4,'Caramel Drizzle',20.00),(5,_binary '',5,'Extra Ice',0.00),(6,_binary '',6,'Whipped Cream',15.00);
/*!40000 ALTER TABLE `add_ons` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `categories` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `active` bit(1) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `display_order` int NOT NULL,
  `name` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKt8o6pivur7nn124jehx7cygw5` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `categories` WRITE;
/*!40000 ALTER TABLE `categories` DISABLE KEYS */;
INSERT INTO `categories` VALUES (1,_binary '','2026-12-13 08:41:16.367071','Espresso-based hot coffee drinks',1,'Hot Coffee','2026-12-13 08:41:16.367071'),(2,_binary '','2026-12-13 08:41:16.395630','Chilled espresso and coffee drinks',2,'Iced Coffee','2026-12-13 08:41:16.395630'),(3,_binary '','2026-12-13 08:41:16.425233','Matcha, milk, and fruit drinks',3,'Non-Coffee','2026-12-13 08:41:16.426237'),(4,_binary '','2026-12-13 08:41:16.431257','Fruity sodas served ice-cold',4,'Sodas','2026-12-13 08:41:16.431257'),(5,_binary '','2026-12-13 08:41:16.439216','Hearty rice meals and savory plates',5,'Rice Meals','2026-12-13 08:41:16.439216'),(6,_binary '','2026-12-13 08:41:16.447745','Fries, wraps, and shareable bites',6,'Snacks','2026-12-13 08:41:16.447745');
/*!40000 ALTER TABLE `categories` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `inventory_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inventory_items` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `active` bit(1) NOT NULL,
  `category` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `current_stock` decimal(12,2) NOT NULL,
  `expiration_date` date DEFAULT NULL,
  `minimum_stock` decimal(12,2) NOT NULL,
  `name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `unit` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `unit_cost` decimal(10,2) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `supplier_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKp37oh98vsdhluakfdog2xr480` (`name`),
  KEY `FKhc7q0chmfralakw27k36ds0c1` (`supplier_id`),
  CONSTRAINT `FKhc7q0chmfralakw27k36ds0c1` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=42 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `inventory_items` WRITE;
/*!40000 ALTER TABLE `inventory_items` DISABLE KEYS */;
INSERT INTO `inventory_items` VALUES (1,_binary '','Coffee','2026-12-13 08:41:16.518207',2500.00,'2027-03-13',300.00,'Coffee Beans','g',0.90,'2026-12-13 08:41:16.518207',1),(2,_binary '','Dairy','2026-12-13 08:41:16.535770',8000.00,'2026-12-20',1500.00,'Fresh Milk','ml',0.08,'2026-12-13 08:41:16.535770',2),(3,_binary '','Dairy','2026-12-13 08:41:16.547287',1500.00,'2026-12-27',300.00,'Cream','ml',0.18,'2026-12-13 08:41:16.547287',2),(4,_binary '','Dry Goods','2026-12-13 08:41:16.560855',8000.00,NULL,1000.00,'Sugar','g',0.05,'2026-12-13 08:41:16.560855',4),(5,_binary '','Powders','2026-12-13 08:41:16.571601',600.00,'2027-04-12',150.00,'Matcha Powder','g',1.20,'2026-12-13 08:41:16.571601',1),(6,_binary '','Syrups','2026-12-13 08:41:16.586382',1500.00,'2027-02-11',400.00,'Chocolate Syrup','ml',0.15,'2026-12-13 08:41:16.586382',3),(7,_binary '','Syrups','2026-12-13 08:41:16.599669',1500.00,'2027-02-11',400.00,'Caramel Syrup','ml',0.20,'2026-12-13 08:41:16.599669',3),(8,_binary '','Syrups','2026-12-13 08:41:16.612778',1200.00,'2027-02-11',300.00,'Vanilla Syrup','ml',0.20,'2026-12-13 08:41:16.612778',3),(9,_binary '','Syrups','2026-12-13 08:41:16.628692',1000.00,'2027-02-11',250.00,'Hazelnut Syrup','ml',0.22,'2026-12-13 08:41:16.628692',3),(10,_binary '','Syrups','2026-12-13 08:41:16.644712',900.00,'2027-01-27',200.00,'Biscoff Spread','g',0.45,'2026-12-13 08:41:16.644712',3),(11,_binary '','Syrups','2026-12-13 08:41:16.654243',900.00,'2027-01-27',200.00,'Nutella','g',0.40,'2026-12-13 08:41:16.655251',3),(12,_binary '','Dry Goods','2026-12-13 08:41:16.670257',700.00,'2027-02-11',150.00,'Oreo Crumbs','g',0.35,'2026-12-13 08:41:16.670257',4),(13,_binary '','Syrups','2026-12-13 08:41:16.681835',800.00,'2027-02-11',200.00,'Pistachio Syrup','ml',0.30,'2026-12-13 08:41:16.681835',3),(14,_binary '','Syrups','2026-12-13 08:41:16.693890',900.00,'2027-01-27',250.00,'Blueberry Syrup','ml',0.20,'2026-12-13 08:41:16.693890',3),(15,_binary '','Syrups','2026-12-13 08:41:16.704477',900.00,'2027-01-27',250.00,'Green Apple Syrup','ml',0.20,'2026-12-13 08:41:16.704477',3),(16,_binary '','Syrups','2026-12-13 08:41:16.716515',900.00,'2027-01-27',250.00,'Lychee Syrup','ml',0.20,'2026-12-13 08:41:16.716515',3),(17,_binary '','Syrups','2026-12-13 08:41:16.727512',900.00,'2027-01-27',250.00,'Four Seasons Syrup','ml',0.20,'2026-12-13 08:41:16.727512',3),(18,_binary '','Syrups','2026-12-13 08:41:16.737098',900.00,'2027-01-27',250.00,'Lemonade Concentrate','ml',0.15,'2026-12-13 08:41:16.737098',3),(19,_binary '','Syrups','2026-12-13 08:41:16.751081',900.00,'2027-01-27',300.00,'Strawberry Syrup','ml',0.20,'2026-12-13 08:41:16.751081',3),(20,_binary '','Dry Goods','2026-12-13 08:41:16.762700',500.00,NULL,100.00,'Sea Salt','g',0.10,'2026-12-13 08:41:16.762700',4),(21,_binary '','Dry Goods','2026-12-13 08:41:16.773933',200.00,'2027-04-12',50.00,'Kit Kat','pcs',12.00,'2026-12-13 08:41:16.773933',4),(22,_binary '','Beverages','2026-12-13 08:41:16.784609',10000.00,NULL,2000.00,'Soda Water','ml',0.03,'2026-12-13 08:41:16.784609',3),(23,_binary '','Dairy','2026-12-13 08:41:16.796705',1000.00,'2027-01-02',250.00,'Whipped Cream','ml',0.25,'2026-12-13 08:41:16.796705',2),(24,_binary '','Supplies','2026-12-13 08:41:16.808271',15000.00,NULL,3000.00,'Ice','g',0.01,'2026-12-13 08:41:16.808271',5),(25,_binary '','Dry Goods','2026-12-13 08:41:16.819269',10000.00,NULL,2000.00,'Rice','g',0.02,'2026-12-13 08:41:16.819269',4),(26,_binary '','Meat','2026-12-13 08:41:16.830759',2500.00,'2026-12-16',500.00,'Pork','g',0.28,'2026-12-13 08:41:16.830759',6),(27,_binary '','Meat','2026-12-13 08:41:16.839825',3500.00,'2026-12-16',700.00,'Chicken','g',0.24,'2026-12-13 08:41:16.839825',6),(28,_binary '','Dairy','2026-12-13 08:41:16.850859',60.00,'2026-12-27',24.00,'Eggs','pcs',8.00,'2026-12-13 08:41:16.850859',2),(29,_binary '','Dry Goods','2026-12-13 08:41:16.860468',150.00,'2027-01-12',30.00,'Tortilla','pcs',15.00,'2026-12-13 08:41:16.860468',4),(30,_binary '','Produce','2026-12-13 08:41:16.869048',4000.00,'2026-12-27',800.00,'Potatoes','g',0.05,'2026-12-13 08:41:16.869048',6),(31,_binary '','Dry Goods','2026-12-13 08:41:16.877963',1500.00,'2027-02-11',400.00,'Nacho Chips','g',0.12,'2026-12-13 08:41:16.877963',4),(32,_binary '','Dairy','2026-12-13 08:41:16.891563',1200.00,'2027-01-02',300.00,'Cheese','g',0.40,'2026-12-13 08:41:16.891563',2),(33,_binary '','Produce','2026-12-13 08:41:16.904623',2500.00,'2026-12-20',500.00,'Vegetables','g',0.06,'2026-12-13 08:41:16.904623',6),(34,_binary '','Dry Goods','2026-12-13 08:41:16.916300',2000.00,NULL,400.00,'Cooking Oil','ml',0.08,'2026-12-13 08:41:16.916300',4),(35,_binary '','Syrups','2026-12-13 08:41:16.929320',1200.00,'2027-01-12',300.00,'Shawarma Sauce','g',0.15,'2026-12-13 08:41:16.929320',3),(36,_binary '','Dry Goods','2026-12-13 08:41:16.943897',500.00,'2027-03-13',100.00,'Sisig Seasoning','g',0.20,'2026-12-13 08:41:16.943897',4),(37,_binary '','Packaging','2026-12-13 08:41:16.960412',500.00,NULL,100.00,'Paper Cups','pcs',3.00,'2026-12-13 08:41:16.960412',5),(38,_binary '','Packaging','2026-12-13 08:41:16.976303',500.00,NULL,100.00,'Plastic Cups','pcs',2.50,'2026-12-13 08:41:16.976303',5),(39,_binary '','Packaging','2026-12-13 08:41:16.994475',700.00,NULL,150.00,'Cup Lids','pcs',1.00,'2026-12-13 08:41:16.994475',5),(40,_binary '','Packaging','2026-12-13 08:41:17.012297',800.00,NULL,150.00,'Straws','pcs',0.50,'2026-12-13 08:41:17.013345',5),(41,_binary '','Packaging','2026-12-13 08:41:17.034367',400.00,NULL,100.00,'Meal Box','pcs',6.00,'2026-12-13 08:41:17.034367',5);
/*!40000 ALTER TABLE `inventory_items` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `inventory_transactions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inventory_transactions` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) NOT NULL,
  `new_stock` decimal(12,2) NOT NULL,
  `previous_stock` decimal(12,2) NOT NULL,
  `quantity` decimal(12,2) NOT NULL,
  `reason` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `reference` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `transaction_type` enum('ADJUSTMENT','INITIAL','ORDER_DEDUCTION','ORDER_RESTORE','STOCK_IN') COLLATE utf8mb4_unicode_ci NOT NULL,
  `inventory_item_id` bigint NOT NULL,
  `performed_by_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FK540uvcs6ertd1k2pkpg2abvcs` (`inventory_item_id`),
  KEY `FKql8j5pauyi4uvxbpnvobgskha` (`performed_by_id`),
  CONSTRAINT `FK540uvcs6ertd1k2pkpg2abvcs` FOREIGN KEY (`inventory_item_id`) REFERENCES `inventory_items` (`id`),
  CONSTRAINT `FKql8j5pauyi4uvxbpnvobgskha` FOREIGN KEY (`performed_by_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `inventory_transactions` WRITE;
/*!40000 ALTER TABLE `inventory_transactions` DISABLE KEYS */;
/*!40000 ALTER TABLE `inventory_transactions` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notifications` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) NOT NULL,
  `is_read` bit(1) NOT NULL,
  `link` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `message` varchar(1000) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `type` enum('ACCOUNT','INVENTORY','ORDER','PAYMENT','SYSTEM') COLLATE utf8mb4_unicode_ci NOT NULL,
  `recipient_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FKqqnsjxlwleyjbxlmm213jaj3f` (`recipient_id`),
  CONSTRAINT `FKqqnsjxlwleyjbxlmm213jaj3f` FOREIGN KEY (`recipient_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `notifications` WRITE;
/*!40000 ALTER TABLE `notifications` DISABLE KEYS */;
/*!40000 ALTER TABLE `notifications` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `order_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `order_items` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `add_on_names` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `product_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `quantity` int NOT NULL,
  `size_name` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `special_instructions` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `subtotal` decimal(10,2) NOT NULL,
  `sugar_level` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `unit_price` decimal(10,2) NOT NULL,
  `order_id` bigint NOT NULL,
  `product_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FKbioxgbv59vetrxe0ejfubep1w` (`order_id`),
  KEY `FKocimc7dtr037rh4ls4l95nlfi` (`product_id`),
  CONSTRAINT `FKbioxgbv59vetrxe0ejfubep1w` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`),
  CONSTRAINT `FKocimc7dtr037rh4ls4l95nlfi` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `order_items` WRITE;
/*!40000 ALTER TABLE `order_items` DISABLE KEYS */;
/*!40000 ALTER TABLE `order_items` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `orders` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `cancellation_reason` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `contact_number` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `customer_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `discount_amount` decimal(10,2) NOT NULL,
  `order_type` enum('DINE_IN','TAKE_OUT') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `payment_method` enum('CASH','GCASH') COLLATE utf8mb4_unicode_ci NOT NULL,
  `payment_status` enum('PAID','PENDING_VERIFICATION','REFUNDED','REJECTED','UNPAID') COLLATE utf8mb4_unicode_ci NOT NULL,
  `pickup_time` datetime(6) DEFAULT NULL,
  `promo_code` varchar(40) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `reference` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `special_instructions` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('ACCEPTED','CANCELLED','COMPLETED','PENDING','PREPARING','READY_FOR_PICKUP') COLLATE utf8mb4_unicode_ci NOT NULL,
  `subtotal` decimal(10,2) NOT NULL,
  `total` decimal(10,2) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `customer_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKmsasak5ul79vpg5fimli8jwrd` (`reference`),
  KEY `FKsjfs85qf6vmcurlx43cnc16gy` (`customer_id`),
  CONSTRAINT `FKsjfs85qf6vmcurlx43cnc16gy` FOREIGN KEY (`customer_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `orders` WRITE;
/*!40000 ALTER TABLE `orders` DISABLE KEYS */;
/*!40000 ALTER TABLE `orders` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `payment_verifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payment_verifications` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `action` enum('REFUNDED','REJECTED','VERIFIED') COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `expected_amount` decimal(10,2) NOT NULL,
  `gcash_reference` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `notes` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `submitted_amount` decimal(10,2) DEFAULT NULL,
  `payment_id` bigint NOT NULL,
  `staff_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FKf2flptpamug846p0axi8teu5h` (`payment_id`),
  KEY `FK6o1wmyaes0tqacl0xx04gaxqa` (`staff_id`),
  CONSTRAINT `FK6o1wmyaes0tqacl0xx04gaxqa` FOREIGN KEY (`staff_id`) REFERENCES `users` (`id`),
  CONSTRAINT `FKf2flptpamug846p0axi8teu5h` FOREIGN KEY (`payment_id`) REFERENCES `payments` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `payment_verifications` WRITE;
/*!40000 ALTER TABLE `payment_verifications` DISABLE KEYS */;
/*!40000 ALTER TABLE `payment_verifications` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `payments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payments` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) NOT NULL,
  `expected_amount` decimal(10,2) NOT NULL,
  `gcash_reference` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `method` enum('CASH','GCASH') COLLATE utf8mb4_unicode_ci NOT NULL,
  `proof_content_type` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `proof_file_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `proof_storage_path` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `proof_uploaded_at` datetime(6) DEFAULT NULL,
  `rejection_reason` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('PAID','PENDING_VERIFICATION','REFUNDED','REJECTED','UNPAID') COLLATE utf8mb4_unicode_ci NOT NULL,
  `submitted_amount` decimal(10,2) DEFAULT NULL,
  `submitted_at` datetime(6) DEFAULT NULL,
  `updated_at` datetime(6) NOT NULL,
  `verified_at` datetime(6) DEFAULT NULL,
  `customer_id` bigint NOT NULL,
  `order_id` bigint NOT NULL,
  `verified_by_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK8vo36cen604as7etdfwmyjsxt` (`order_id`),
  UNIQUE KEY `UKg6noogl33og721aofuru7jn6v` (`gcash_reference`),
  KEY `FKd1qot1f3alweegm6ledjow6nj` (`customer_id`),
  KEY `FKeuiwhfb7r0c9cyg5dgwjcubel` (`verified_by_id`),
  CONSTRAINT `FK81gagumt0r8y3rmudcgpbk42l` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`),
  CONSTRAINT `FKd1qot1f3alweegm6ledjow6nj` FOREIGN KEY (`customer_id`) REFERENCES `users` (`id`),
  CONSTRAINT `FKeuiwhfb7r0c9cyg5dgwjcubel` FOREIGN KEY (`verified_by_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `payments` WRITE;
/*!40000 ALTER TABLE `payments` DISABLE KEYS */;
/*!40000 ALTER TABLE `payments` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `product_sizes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_sizes` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `active` bit(1) NOT NULL,
  `display_order` int NOT NULL,
  `name` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL,
  `price_adjustment` decimal(10,2) NOT NULL,
  `product_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FK4isa0j51hpdn7cx04m831jic4` (`product_id`),
  CONSTRAINT `FK4isa0j51hpdn7cx04m831jic4` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=97 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `product_sizes` WRITE;
/*!40000 ALTER TABLE `product_sizes` DISABLE KEYS */;
INSERT INTO `product_sizes` VALUES (1,_binary '',1,'Small',0.00,1),(2,_binary '',2,'Medium',25.00,1),(3,_binary '',3,'Large',45.00,1),(4,_binary '',1,'Small',0.00,2),(5,_binary '',2,'Medium',25.00,2),(6,_binary '',3,'Large',45.00,2),(7,_binary '',1,'Small',0.00,3),(8,_binary '',2,'Medium',25.00,3),(9,_binary '',3,'Large',45.00,3),(10,_binary '',1,'Small',0.00,4),(11,_binary '',2,'Medium',25.00,4),(12,_binary '',3,'Large',45.00,4),(13,_binary '',1,'Small',0.00,5),(14,_binary '',2,'Medium',25.00,5),(15,_binary '',3,'Large',45.00,5),(16,_binary '',1,'Small',0.00,6),(17,_binary '',2,'Medium',25.00,6),(18,_binary '',3,'Large',45.00,6),(19,_binary '',1,'Small',0.00,7),(20,_binary '',2,'Medium',25.00,7),(21,_binary '',3,'Large',45.00,7),(22,_binary '',1,'Small',0.00,8),(23,_binary '',2,'Medium',25.00,8),(24,_binary '',3,'Large',45.00,8),(25,_binary '',1,'Small',0.00,9),(26,_binary '',2,'Medium',25.00,9),(27,_binary '',3,'Large',45.00,9),(28,_binary '',1,'Small',0.00,10),(29,_binary '',2,'Medium',25.00,10),(30,_binary '',3,'Large',45.00,10),(31,_binary '',1,'Small',0.00,11),(32,_binary '',2,'Medium',25.00,11),(33,_binary '',3,'Large',45.00,11),(34,_binary '',1,'Small',0.00,12),(35,_binary '',2,'Medium',25.00,12),(36,_binary '',3,'Large',45.00,12),(37,_binary '',1,'Small',0.00,13),(38,_binary '',2,'Medium',25.00,13),(39,_binary '',3,'Large',45.00,13),(40,_binary '',1,'Small',0.00,14),(41,_binary '',2,'Medium',25.00,14),(42,_binary '',3,'Large',45.00,14),(43,_binary '',1,'Small',0.00,15),(44,_binary '',2,'Medium',25.00,15),(45,_binary '',3,'Large',45.00,15),(46,_binary '',1,'Small',0.00,16),(47,_binary '',2,'Medium',25.00,16),(48,_binary '',3,'Large',45.00,16),(49,_binary '',1,'Small',0.00,17),(50,_binary '',2,'Medium',25.00,17),(51,_binary '',3,'Large',45.00,17),(52,_binary '',1,'Small',0.00,18),(53,_binary '',2,'Medium',25.00,18),(54,_binary '',3,'Large',45.00,18),(55,_binary '',1,'Small',0.00,19),(56,_binary '',2,'Medium',25.00,19),(57,_binary '',3,'Large',45.00,19),(58,_binary '',1,'Small',0.00,20),(59,_binary '',2,'Medium',25.00,20),(60,_binary '',3,'Large',45.00,20),(61,_binary '',1,'Small',0.00,21),(62,_binary '',2,'Medium',25.00,21),(63,_binary '',3,'Large',45.00,21),(64,_binary '',1,'Small',0.00,22),(65,_binary '',2,'Medium',25.00,22),(66,_binary '',3,'Large',45.00,22),(67,_binary '',1,'Small',0.00,23),(68,_binary '',2,'Medium',25.00,23),(69,_binary '',3,'Large',45.00,23),(70,_binary '',1,'Small',0.00,24),(71,_binary '',2,'Medium',25.00,24),(72,_binary '',3,'Large',45.00,24),(73,_binary '',1,'Small',0.00,25),(74,_binary '',2,'Medium',25.00,25),(75,_binary '',3,'Large',45.00,25),(76,_binary '',1,'Small',0.00,26),(77,_binary '',2,'Medium',25.00,26),(78,_binary '',3,'Large',45.00,26),(79,_binary '',1,'Small',0.00,27),(80,_binary '',2,'Medium',25.00,27),(81,_binary '',3,'Large',45.00,27),(82,_binary '',1,'Small',0.00,28),(83,_binary '',2,'Medium',25.00,28),(84,_binary '',3,'Large',45.00,28),(85,_binary '',1,'Small',0.00,29),(86,_binary '',2,'Medium',25.00,29),(87,_binary '',3,'Large',45.00,29),(88,_binary '',1,'Small',0.00,30),(89,_binary '',2,'Medium',25.00,30),(90,_binary '',3,'Large',45.00,30),(91,_binary '',1,'Regular',0.00,31),(92,_binary '',1,'Regular',0.00,32),(93,_binary '',1,'Regular',0.00,33),(94,_binary '',1,'Regular',0.00,34),(95,_binary '',1,'Regular',0.00,35),(96,_binary '',1,'Regular',0.00,36);
/*!40000 ALTER TABLE `product_sizes` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `products` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `active` bit(1) NOT NULL,
  `available` bit(1) NOT NULL,
  `best_seller` bit(1) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `description` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `featured` bit(1) NOT NULL,
  `image_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `manually_disabled` bit(1) NOT NULL,
  `name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `category_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FKog2rp4qthbtt2lfyhfo32lsw9` (`category_id`),
  CONSTRAINT `FKog2rp4qthbtt2lfyhfo32lsw9` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=37 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `products` WRITE;
/*!40000 ALTER TABLE `products` DISABLE KEYS */;
INSERT INTO `products` VALUES (1,_binary '',_binary '',_binary '','2026-12-13 08:41:17.096159','A buttery caramel latte with a movie-night twist and a soft vanilla finish.',_binary '','https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=80',_binary '\0','Cinema Latte',145.00,'2026-12-13 08:41:17.097166',1),(2,_binary '',_binary '',_binary '','2026-12-13 08:41:17.107259','Espresso mellowed with sweet condensed-style milk. Smooth and comforting.',_binary '\0','https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=800&q=80',_binary '\0','Spanish Latte',100.00,'2026-12-13 08:41:17.107259',1),(3,_binary '',_binary '',_binary '','2026-12-13 08:41:17.114843','Vanilla-kissed milk, bold espresso, and a caramel drizzle finish.',_binary '\0','https://images.unsplash.com/photo-1485808191679-5f86510681a2?auto=format&fit=crop&w=800&q=80',_binary '\0','Caramel Macchiato',100.00,'2026-12-13 08:41:17.114843',1),(4,_binary '',_binary '',_binary '\0','2026-12-13 08:41:17.121870','Toasty hazelnut folded into steamed milk and a double shot of espresso.',_binary '\0','https://images.unsplash.com/photo-1541167760496-1628856ab772?auto=format&fit=crop&w=800&q=80',_binary '\0','Hazelnut Latte',100.00,'2026-12-13 08:41:17.121870',1),(5,_binary '',_binary '',_binary '\0','2026-12-13 08:41:17.129018','Silky latte swirled with spiced Biscoff cookie spread.',_binary '','https://images.unsplash.com/photo-1572442388796-11668a67e53d?auto=format&fit=crop&w=800&q=80',_binary '\0','Biscoff Latte',125.00,'2026-12-13 08:41:17.129018',1),(6,_binary '',_binary '',_binary '\0','2026-12-13 08:41:17.137012','A clean double espresso lengthened with hot water.',_binary '\0','https://images.unsplash.com/photo-1497935586351-b67a49e012bf?auto=format&fit=crop&w=800&q=80',_binary '\0','Americano',85.00,'2026-12-13 08:41:17.137012',1),(7,_binary '',_binary '',_binary '\0','2026-12-13 08:41:17.142665','Classic espresso and steamed milk with a warm vanilla note.',_binary '\0','https://images.unsplash.com/photo-1541167760496-1628856ab772?auto=format&fit=crop&w=800&q=80',_binary '\0','Vanilla Latte',100.00,'2026-12-13 08:41:17.142665',1),(8,_binary '',_binary '',_binary '\0','2026-12-13 08:41:17.149665','Creamy latte finished with a delicate sea-salt foam.',_binary '\0','https://images.unsplash.com/photo-1572442388796-11668a67e53d?auto=format&fit=crop&w=800&q=80',_binary '\0','Sea Salt Latte',100.00,'2026-12-13 08:41:17.149665',1),(9,_binary '',_binary '',_binary '\0','2026-12-13 08:41:17.154769','Sweet caramel and a pinch of sea salt over espresso and milk.',_binary '\0','https://images.unsplash.com/photo-1485808191679-5f86510681a2?auto=format&fit=crop&w=800&q=80',_binary '\0','Salted Caramel',105.00,'2026-12-13 08:41:17.155754',1),(10,_binary '',_binary '',_binary '\0','2026-12-13 08:41:17.160769','Chilled espresso, chocolate, and milk poured over ice.',_binary '','https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=800&q=80',_binary '\0','Ice Cafe Mocha',110.00,'2026-12-13 08:41:17.160769',2),(11,_binary '',_binary '',_binary '\0','2026-12-13 08:41:17.167205','Espresso and milk blended with rich Nutella and served cold.',_binary '','https://images.unsplash.com/photo-1578314675249-a6910f80cc4e?auto=format&fit=crop&w=800&q=80',_binary '\0','Nutella Latte',120.00,'2026-12-13 08:41:17.167205',2),(12,_binary '',_binary '',_binary '\0','2026-12-13 08:41:17.172225','An energising layer of matcha over a bold espresso base.',_binary '\0','https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=800&q=80',_binary '\0','Matcha Espresso',130.00,'2026-12-13 08:41:17.173238',2),(13,_binary '',_binary '',_binary '\0','2026-12-13 08:41:17.178247','Iced matcha latte with a gentle sea-salt cream finish.',_binary '\0','https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=800&q=80',_binary '\0','Matcha Seasalt',130.00,'2026-12-13 08:41:17.179304',2),(14,_binary '',_binary '',_binary '\0','2026-12-13 08:41:17.184307','Matcha and milk brightened with sweet strawberry syrup.',_binary '\0','https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=800&q=80',_binary '\0','Matcha Berry',125.00,'2026-12-13 08:41:17.184307',2),(15,_binary '',_binary '',_binary '','2026-12-13 08:41:17.189288','A creamy chocolate coffee shake blended with crunchy Kit Kat pieces.',_binary '','https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=800&q=80',_binary '\0','Creamy Kit Kat',130.00,'2026-12-13 08:41:17.190396',2),(16,_binary '',_binary '',_binary '','2026-12-13 08:41:17.197030','Ceremonial-grade matcha whisked with milk for an earthy, gently sweet cup.',_binary '','https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=800&q=80',_binary '\0','Matcha Latte',120.00,'2026-12-13 08:41:17.197030',3),(17,_binary '',_binary '',_binary '\0','2026-12-13 08:41:17.204662','Matcha latte sweetened with spiced Biscoff spread.',_binary '\0','https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=800&q=80',_binary '\0','Matcha Biscoff',130.00,'2026-12-13 08:41:17.204662',3),(18,_binary '',_binary '',_binary '\0','2026-12-13 08:41:17.214660','Matcha milk blended with crunchy Oreo cookie crumbs.',_binary '\0','https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=800&q=80',_binary '\0','Matcha Oreo',125.00,'2026-12-13 08:41:17.214660',3),(19,_binary '',_binary '',_binary '\0','2026-12-13 08:41:17.221224','Fresh milk shaken with ripe strawberry syrup and ice.',_binary '\0','https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=800&q=80',_binary '\0','Strawberry Milk',100.00,'2026-12-13 08:41:17.222224',3),(20,_binary '',_binary '',_binary '\0','2026-12-13 08:41:17.229319','Creamy milk with a bright blueberry swirl, served over ice.',_binary '\0','https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=800&q=80',_binary '\0','Blueberry Milk',100.00,'2026-12-13 08:41:17.229319',3),(21,_binary '',_binary '',_binary '\0','2026-12-13 08:41:17.236306','Nutty pistachio and vanilla milk for a smooth, dessert-like sip.',_binary '\0','https://images.unsplash.com/photo-1572442388796-11668a67e53d?auto=format&fit=crop&w=800&q=80',_binary '\0','Pistachio Vanilla',130.00,'2026-12-13 08:41:17.236306',3),(22,_binary '',_binary '',_binary '\0','2026-12-13 08:41:17.244233','Cold milk blended with chocolate cookie crumbs and a soft cream finish.',_binary '\0','https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=800&q=80',_binary '\0','Oreo Milk',100.00,'2026-12-13 08:41:17.244750',3),(23,_binary '',_binary '',_binary '\0','2026-12-13 08:41:17.250783','Rich chocolate-hazelnut milk, shaken with ice.',_binary '\0','https://images.unsplash.com/photo-1578314675249-a6910f80cc4e?auto=format&fit=crop&w=800&q=80',_binary '\0','Nutella Milk',120.00,'2026-12-13 08:41:17.250783',3),(24,_binary '',_binary '',_binary '\0','2026-12-13 08:41:17.257847','Creamy milk with a generous swirl of spiced Biscoff spread.',_binary '\0','https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=800&q=80',_binary '\0','Biscoff Milk',130.00,'2026-12-13 08:41:17.257847',3),(25,_binary '',_binary '',_binary '','2026-12-13 08:41:17.263860','Sparkling soda with a sweet-tart blueberry finish.',_binary '\0','/products/blueberry-soda.jpg',_binary '\0','Blueberry Soda',55.00,'2026-12-13 08:41:17.263860',4),(26,_binary '',_binary '',_binary '\0','2026-12-13 08:41:17.272349','Crisp green-apple soda with a refreshing fizzy bite.',_binary '\0','/products/green-apple-soda.jpg',_binary '\0','Green Apple Soda',55.00,'2026-12-13 08:41:17.272349',4),(27,_binary '',_binary '',_binary '\0','2026-12-13 08:41:17.279417','Strawberry soda served ice-cold and lightly sparkling.',_binary '\0','/products/strawberry-soda.jpg',_binary '\0','Strawberry Soda',55.00,'2026-12-13 08:41:17.280025',4),(28,_binary '',_binary '',_binary '','2026-12-13 08:41:17.286781','Fragrant lychee soda with a clean, floral sweetness.',_binary '\0','/products/lychee-soda.jpg',_binary '\0','Lychee Soda',55.00,'2026-12-13 08:41:17.287782',4),(29,_binary '',_binary '',_binary '\0','2026-12-13 08:41:17.295324','A tropical mix of citrus and fruit flavours over sparkling water.',_binary '','/products/four-seasons-soda.jpg',_binary '\0','Four Seasons Soda',55.00,'2026-12-13 08:41:17.295324',4),(30,_binary '',_binary '',_binary '\0','2026-12-13 08:41:17.304420','Tangy lemonade with a blueberry twist, served over ice.',_binary '','/products/blue-lemonade.jpg',_binary '\0','Blue Lemonade',55.00,'2026-12-13 08:41:17.304420',4),(31,_binary '',_binary '',_binary '','2026-12-13 08:41:17.312598','Sizzling pork sisig with calamansi, egg, and steamed rice.',_binary '','https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=800&q=80',_binary '\0','Sisig Rice',89.00,'2026-12-13 08:41:17.312598',5),(32,_binary '',_binary '',_binary '\0','2026-12-13 08:41:17.322005','Seasoned chicken shawarma over rice with garlic sauce and vegetables.',_binary '','https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=800&q=80',_binary '\0','Shawarma Rice',89.00,'2026-12-13 08:41:17.322005',5),(33,_binary '',_binary '',_binary '\0','2026-12-13 08:41:17.330651','Tender chicken in a rich cream sauce served with steamed rice.',_binary '\0','https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=800&q=80',_binary '\0','Creamy Chicken',89.00,'2026-12-13 08:41:17.330651',5),(34,_binary '',_binary '',_binary '','2026-12-13 08:41:17.339678','Golden shoestring fries tossed with sea salt.',_binary '','https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=800&q=80',_binary '\0','Fries',50.00,'2026-12-13 08:41:17.339678',6),(35,_binary '',_binary '',_binary '\0','2026-12-13 08:41:17.348241','Warm tortilla filled with chicken shawarma, vegetables, and garlic sauce.',_binary '','https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=800&q=80',_binary '\0','Shawarma Wrap',69.00,'2026-12-13 08:41:17.349237',6),(36,_binary '',_binary '',_binary '\0','2026-12-13 08:41:17.357336','Crunchy nacho chips topped with melted cheese and fresh vegetables.',_binary '','https://images.unsplash.com/photo-1582169296194-e4d644c48063?auto=format&fit=crop&w=800&q=80',_binary '\0','Nachos',50.00,'2026-12-13 08:41:17.358284',6);
/*!40000 ALTER TABLE `products` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `promotions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `promotions` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `active` bit(1) NOT NULL,
  `code` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `description` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `discount_type` enum('FIXED','PERCENT') COLLATE utf8mb4_unicode_ci NOT NULL,
  `discount_value` decimal(10,2) NOT NULL,
  `ends_at` datetime(6) DEFAULT NULL,
  `minimum_spend` decimal(10,2) NOT NULL,
  `name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `starts_at` datetime(6) DEFAULT NULL,
  `updated_at` datetime(6) NOT NULL,
  `usage_limit` int DEFAULT NULL,
  `used_count` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKjdho73ymbyu46p2hh562dk4kk` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `promotions` WRITE;
/*!40000 ALTER TABLE `promotions` DISABLE KEYS */;
INSERT INTO `promotions` VALUES (1,_binary '','DAPIT10','2026-12-13 08:41:18.156379','Take 10% off any order with no minimum spend.','PERCENT',10.00,NULL,0.00,'10% Off Your Order',NULL,'2026-12-13 08:41:18.156379',500,0),(2,_binary '','COFFEE50','2026-12-13 08:41:18.165387','Save PHP 50 on orders of PHP 300 or more.','FIXED',50.00,NULL,300.00,'PHP 50 Off Coffee Runs',NULL,'2026-12-13 08:41:18.165387',200,0),(3,_binary '','WELCOME15','2026-12-13 08:41:18.171915','15% off your very first Dapit Coffee order.','PERCENT',15.00,NULL,150.00,'New Customer Welcome',NULL,'2026-12-13 08:41:18.171915',100,0);
/*!40000 ALTER TABLE `promotions` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `recipe_ingredients`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `recipe_ingredients` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `notes` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `quantity` decimal(12,2) NOT NULL,
  `inventory_item_id` bigint NOT NULL,
  `recipe_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_recipe_ingredient` (`recipe_id`,`inventory_item_id`),
  KEY `FKmxrj7kjt83tm7fkefypbm06et` (`inventory_item_id`),
  CONSTRAINT `FKcqlw8sor5ut10xsuj3jnttkc` FOREIGN KEY (`recipe_id`) REFERENCES `recipes` (`id`),
  CONSTRAINT `FKmxrj7kjt83tm7fkefypbm06et` FOREIGN KEY (`inventory_item_id`) REFERENCES `inventory_items` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=236 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `recipe_ingredients` WRITE;
/*!40000 ALTER TABLE `recipe_ingredients` DISABLE KEYS */;
INSERT INTO `recipe_ingredients` VALUES (1,NULL,18.00,1,1),(2,NULL,180.00,2,1),(3,NULL,10.00,4,1),(4,NULL,15.00,7,1),(5,NULL,5.00,8,1),(6,NULL,1.00,37,1),(7,NULL,1.00,39,1),(8,NULL,20.00,1,2),(9,NULL,140.00,2,2),(10,NULL,15.00,4,2),(11,NULL,1.00,37,2),(12,NULL,1.00,39,2),(13,NULL,18.00,1,3),(14,NULL,180.00,2,3),(15,NULL,10.00,4,3),(16,NULL,20.00,7,3),(17,NULL,1.00,37,3),(18,NULL,1.00,39,3),(19,NULL,18.00,1,4),(20,NULL,180.00,2,4),(21,NULL,10.00,4,4),(22,NULL,20.00,9,4),(23,NULL,1.00,37,4),(24,NULL,1.00,39,4),(25,NULL,18.00,1,5),(26,NULL,180.00,2,5),(27,NULL,10.00,4,5),(28,NULL,25.00,10,5),(29,NULL,1.00,37,5),(30,NULL,1.00,39,5),(31,NULL,18.00,1,6),(32,NULL,1.00,37,6),(33,NULL,1.00,39,6),(34,NULL,18.00,1,7),(35,NULL,180.00,2,7),(36,NULL,10.00,4,7),(37,NULL,20.00,8,7),(38,NULL,1.00,37,7),(39,NULL,1.00,39,7),(40,NULL,18.00,1,8),(41,NULL,180.00,2,8),(42,NULL,8.00,4,8),(43,NULL,2.00,20,8),(44,NULL,1.00,37,8),(45,NULL,1.00,39,8),(46,NULL,18.00,1,9),(47,NULL,160.00,2,9),(48,NULL,10.00,4,9),(49,NULL,20.00,7,9),(50,NULL,2.00,20,9),(51,NULL,1.00,37,9),(52,NULL,1.00,39,9),(53,NULL,20.00,1,10),(54,NULL,120.00,2,10),(55,NULL,25.00,6,10),(56,NULL,10.00,4,10),(57,NULL,150.00,24,10),(58,NULL,1.00,38,10),(59,NULL,1.00,39,10),(60,NULL,1.00,40,10),(61,NULL,20.00,1,11),(62,NULL,150.00,2,11),(63,NULL,25.00,11,11),(64,NULL,8.00,4,11),(65,NULL,150.00,24,11),(66,NULL,1.00,38,11),(67,NULL,1.00,39,11),(68,NULL,1.00,40,11),(69,NULL,6.00,5,12),(70,NULL,18.00,1,12),(71,NULL,150.00,2,12),(72,NULL,10.00,4,12),(73,NULL,150.00,24,12),(74,NULL,1.00,38,12),(75,NULL,1.00,39,12),(76,NULL,1.00,40,12),(77,NULL,8.00,5,13),(78,NULL,180.00,2,13),(79,NULL,12.00,4,13),(80,NULL,2.00,20,13),(81,NULL,150.00,24,13),(82,NULL,1.00,38,13),(83,NULL,1.00,39,13),(84,NULL,1.00,40,13),(85,NULL,8.00,5,14),(86,NULL,160.00,2,14),(87,NULL,25.00,19,14),(88,NULL,10.00,4,14),(89,NULL,150.00,24,14),(90,NULL,1.00,38,14),(91,NULL,1.00,39,14),(92,NULL,1.00,40,14),(93,NULL,18.00,1,15),(94,NULL,150.00,2,15),(95,NULL,20.00,6,15),(96,NULL,1.00,21,15),(97,NULL,10.00,4,15),(98,NULL,150.00,24,15),(99,NULL,30.00,23,15),(100,NULL,1.00,38,15),(101,NULL,1.00,39,15),(102,NULL,1.00,40,15),(103,NULL,8.00,5,16),(104,NULL,180.00,2,16),(105,NULL,15.00,4,16),(106,NULL,1.00,37,16),(107,NULL,1.00,39,16),(108,NULL,8.00,5,17),(109,NULL,180.00,2,17),(110,NULL,25.00,10,17),(111,NULL,10.00,4,17),(112,NULL,150.00,24,17),(113,NULL,1.00,38,17),(114,NULL,1.00,39,17),(115,NULL,1.00,40,17),(116,NULL,8.00,5,18),(117,NULL,180.00,2,18),(118,NULL,20.00,12,18),(119,NULL,12.00,4,18),(120,NULL,150.00,24,18),(121,NULL,1.00,38,18),(122,NULL,1.00,39,18),(123,NULL,1.00,40,18),(124,NULL,200.00,2,19),(125,NULL,40.00,19,19),(126,NULL,10.00,4,19),(127,NULL,150.00,24,19),(128,NULL,1.00,38,19),(129,NULL,1.00,39,19),(130,NULL,1.00,40,19),(131,NULL,200.00,2,20),(132,NULL,40.00,14,20),(133,NULL,10.00,4,20),(134,NULL,150.00,24,20),(135,NULL,1.00,38,20),(136,NULL,1.00,39,20),(137,NULL,1.00,40,20),(138,NULL,200.00,2,21),(139,NULL,25.00,13,21),(140,NULL,10.00,8,21),(141,NULL,10.00,4,21),(142,NULL,150.00,24,21),(143,NULL,1.00,38,21),(144,NULL,1.00,39,21),(145,NULL,1.00,40,21),(146,NULL,200.00,2,22),(147,NULL,25.00,12,22),(148,NULL,12.00,4,22),(149,NULL,150.00,24,22),(150,NULL,1.00,38,22),(151,NULL,1.00,39,22),(152,NULL,1.00,40,22),(153,NULL,200.00,2,23),(154,NULL,30.00,11,23),(155,NULL,8.00,4,23),(156,NULL,150.00,24,23),(157,NULL,1.00,38,23),(158,NULL,1.00,39,23),(159,NULL,1.00,40,23),(160,NULL,200.00,2,24),(161,NULL,30.00,10,24),(162,NULL,8.00,4,24),(163,NULL,150.00,24,24),(164,NULL,1.00,38,24),(165,NULL,1.00,39,24),(166,NULL,1.00,40,24),(167,NULL,30.00,14,25),(168,NULL,250.00,22,25),(169,NULL,150.00,24,25),(170,NULL,1.00,38,25),(171,NULL,1.00,39,25),(172,NULL,1.00,40,25),(173,NULL,30.00,15,26),(174,NULL,250.00,22,26),(175,NULL,150.00,24,26),(176,NULL,1.00,38,26),(177,NULL,1.00,39,26),(178,NULL,1.00,40,26),(179,NULL,30.00,19,27),(180,NULL,250.00,22,27),(181,NULL,150.00,24,27),(182,NULL,1.00,38,27),(183,NULL,1.00,39,27),(184,NULL,1.00,40,27),(185,NULL,30.00,16,28),(186,NULL,250.00,22,28),(187,NULL,150.00,24,28),(188,NULL,1.00,38,28),(189,NULL,1.00,39,28),(190,NULL,1.00,40,28),(191,NULL,30.00,17,29),(192,NULL,250.00,22,29),(193,NULL,150.00,24,29),(194,NULL,1.00,38,29),(195,NULL,1.00,39,29),(196,NULL,1.00,40,29),(197,NULL,40.00,18,30),(198,NULL,15.00,14,30),(199,NULL,220.00,22,30),(200,NULL,150.00,24,30),(201,NULL,1.00,38,30),(202,NULL,1.00,39,30),(203,NULL,1.00,40,30),(204,NULL,200.00,25,31),(205,NULL,120.00,26,31),(206,NULL,30.00,33,31),(207,NULL,1.00,28,31),(208,NULL,10.00,34,31),(209,NULL,8.00,36,31),(210,NULL,1.00,41,31),(211,NULL,200.00,25,32),(212,NULL,120.00,27,32),(213,NULL,30.00,33,32),(214,NULL,25.00,35,32),(215,NULL,8.00,34,32),(216,NULL,1.00,41,32),(217,NULL,200.00,25,33),(218,NULL,150.00,27,33),(219,NULL,60.00,3,33),(220,NULL,30.00,33,33),(221,NULL,8.00,34,33),(222,NULL,1.00,41,33),(223,NULL,200.00,30,34),(224,NULL,30.00,34,34),(225,NULL,2.00,20,34),(226,NULL,1.00,41,34),(227,NULL,1.00,29,35),(228,NULL,100.00,27,35),(229,NULL,30.00,33,35),(230,NULL,20.00,35,35),(231,NULL,1.00,41,35),(232,NULL,100.00,31,36),(233,NULL,50.00,32,36),(234,NULL,20.00,33,36),(235,NULL,1.00,41,36);
/*!40000 ALTER TABLE `recipe_ingredients` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `recipes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `recipes` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `active` bit(1) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `instructions` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `product_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKhqsqo8si9hwl6tg7pv7e7gh1q` (`product_id`),
  CONSTRAINT `FK5ewephkw3pi9x9ahdd6ayhkrv` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=37 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `recipes` WRITE;
/*!40000 ALTER TABLE `recipes` DISABLE KEYS */;
INSERT INTO `recipes` VALUES (1,_binary '','2026-12-13 08:41:18.379034','Pull espresso, steam milk, add caramel and vanilla, then finish with a light foam.','Cinema Latte Recipe','2026-12-13 08:41:18.379034',1),(2,_binary '','2026-12-13 08:41:18.489728','Pull espresso, stir in sweetened condensed-style milk, top with hot milk.','Spanish Latte Recipe','2026-12-13 08:41:18.489728',2),(3,_binary '','2026-12-13 08:41:18.570442','Add caramel to the cup, pour steamed milk and espresso, finish with caramel drizzle.','Caramel Macchiato Recipe','2026-12-13 08:41:18.570442',3),(4,_binary '','2026-12-13 08:41:18.646229','Pull espresso, add hazelnut syrup and steamed milk, stir gently.','Hazelnut Latte Recipe','2026-12-13 08:41:18.647373',4),(5,_binary '','2026-12-13 08:41:18.709504','Melt Biscoff into espresso, add steamed milk, and top with a little foam.','Biscoff Latte Recipe','2026-12-13 08:41:18.709504',5),(6,_binary '','2026-12-13 08:41:18.753189','Pull a double espresso, then add hot water. Serve hot.','Americano Recipe','2026-12-13 08:41:18.753189',6),(7,_binary '','2026-12-13 08:41:18.804160','Pull espresso, add vanilla syrup and steamed milk, finish with foam.','Vanilla Latte Recipe','2026-12-13 08:41:18.804160',7),(8,_binary '','2026-12-13 08:41:18.867263','Pull espresso, steam milk with a pinch of sea salt, and pour.','Sea Salt Latte Recipe','2026-12-13 08:41:18.867263',8),(9,_binary '','2026-12-13 08:41:18.942337','Combine espresso, caramel syrup, steamed milk, and a pinch of sea salt.','Salted Caramel Recipe','2026-12-13 08:41:18.942337',9),(10,_binary '','2026-12-13 08:41:19.015032','Mix espresso with chocolate and milk, pour over ice, and stir.','Ice Cafe Mocha Recipe','2026-12-13 08:41:19.015032',10),(11,_binary '','2026-12-13 08:41:19.103438','Blend Nutella with warm espresso, add cold milk and ice.','Nutella Latte Recipe','2026-12-13 08:41:19.103438',11),(12,_binary '','2026-12-13 08:41:19.192078','Pour matcha and milk over ice, then float a fresh espresso shot on top.','Matcha Espresso Recipe','2026-12-13 08:41:19.192078',12),(13,_binary '','2026-12-13 08:41:19.294361','Whisk matcha with milk, add a sea-salt cream layer, and serve over ice.','Matcha Seasalt Recipe','2026-12-13 08:41:19.294361',13),(14,_binary '','2026-12-13 08:41:19.457848','Mix matcha and milk, add strawberry syrup, and pour over ice.','Matcha Berry Recipe','2026-12-13 08:41:19.457848',14),(15,_binary '','2026-12-13 08:41:19.596913','Blend espresso, milk, chocolate, and Kit Kat with ice; top with whipped cream.','Creamy Kit Kat Recipe','2026-12-13 08:41:19.596913',15),(16,_binary '','2026-12-13 08:41:19.670363','Whisk matcha with a little warm water, add milk and sugar, serve.','Matcha Latte Recipe','2026-12-13 08:41:19.670363',16),(17,_binary '','2026-12-13 08:41:19.746159','Whisk matcha with milk, stir in Biscoff, and serve over ice.','Matcha Biscoff Recipe','2026-12-13 08:41:19.746159',17),(18,_binary '','2026-12-13 08:41:19.825169','Mix matcha and milk, add Oreo crumbs, and pour over ice.','Matcha Oreo Recipe','2026-12-13 08:41:19.825169',18),(19,_binary '','2026-12-13 08:41:19.884207','Shake milk, strawberry syrup, and sugar with ice.','Strawberry Milk Recipe','2026-12-13 08:41:19.884207',19),(20,_binary '','2026-12-13 08:41:19.962008','Shake milk, blueberry syrup, and sugar with ice.','Blueberry Milk Recipe','2026-12-13 08:41:19.962008',20),(21,_binary '','2026-12-13 08:41:20.048176','Shake milk with pistachio and vanilla syrups, then pour over ice.','Pistachio Vanilla Recipe','2026-12-13 08:41:20.048176',21),(22,_binary '','2026-12-13 08:41:20.144906','Blend milk, Oreo crumbs, and sugar with ice until smooth.','Oreo Milk Recipe','2026-12-13 08:41:20.144906',22),(23,_binary '','2026-12-13 08:41:20.240618','Blend milk with Nutella and sugar, then pour over ice.','Nutella Milk Recipe','2026-12-13 08:41:20.240618',23),(24,_binary '','2026-12-13 08:41:20.340168','Blend milk with Biscoff spread and sugar, then pour over ice.','Biscoff Milk Recipe','2026-12-13 08:41:20.340168',24),(25,_binary '','2026-12-13 08:41:20.431019','Pour blueberry syrup into a cup, add soda water and ice, and stir.','Blueberry Soda Recipe','2026-12-13 08:41:20.431019',25),(26,_binary '','2026-12-13 08:41:20.516443','Pour green apple syrup into a cup, add soda water and ice, and stir.','Green Apple Soda Recipe','2026-12-13 08:41:20.516443',26),(27,_binary '','2026-12-13 08:41:20.609064','Pour strawberry syrup into a cup, add soda water and ice, and stir.','Strawberry Soda Recipe','2026-12-13 08:41:20.609064',27),(28,_binary '','2026-12-13 08:41:20.695145','Pour lychee syrup into a cup, add soda water and ice, and stir.','Lychee Soda Recipe','2026-12-13 08:41:20.695145',28),(29,_binary '','2026-12-13 08:41:20.749550','Mix four seasons syrup with soda water and ice.','Four Seasons Soda Recipe','2026-12-13 08:41:20.749550',29),(30,_binary '','2026-12-13 08:41:20.835072','Combine lemonade concentrate, blueberry syrup, soda water, and ice.','Blue Lemonade Recipe','2026-12-13 08:41:20.835072',30),(31,_binary '','2026-12-13 08:41:20.932252','Saute pork with sisig seasoning, serve over rice with vegetables and egg.','Sisig Rice Recipe','2026-12-13 08:41:20.932252',31),(32,_binary '','2026-12-13 08:41:21.023135','Cook seasoned chicken, serve over rice with vegetables and garlic sauce.','Shawarma Rice Recipe','2026-12-13 08:41:21.023135',32),(33,_binary '','2026-12-13 08:41:21.101220','Simmer chicken in cream, season, and serve with rice and vegetables.','Creamy Chicken Recipe','2026-12-13 08:41:21.101220',33),(34,_binary '','2026-12-13 08:41:21.165672','Cut potatoes into strips, fry until golden, and season with sea salt.','Fries Recipe','2026-12-13 08:41:21.165672',34),(35,_binary '','2026-12-13 08:41:21.233937','Fill a warm tortilla with chicken, vegetables, and garlic sauce, then roll.','Shawarma Wrap Recipe','2026-12-13 08:41:21.234936',35),(36,_binary '','2026-12-13 08:41:21.293882','Top nacho chips with melted cheese and fresh vegetables.','Nachos Recipe','2026-12-13 08:41:21.293882',36);
/*!40000 ALTER TABLE `recipes` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `roles` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `name` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKofx66keruapi6vyqpv6f2or37` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `roles` WRITE;
/*!40000 ALTER TABLE `roles` DISABLE KEYS */;
INSERT INTO `roles` VALUES (1,'System owner with full platform and security access','SYSTEM_ADMIN'),(2,'Shop administrator / owner','ADMIN'),(3,'General staff with cashier and barista access','STAFF'),(4,'Cashier: order intake, cash recording and GCash verification','CASHIER'),(5,'Barista: order preparation and status updates','BARISTA'),(6,'Inventory staff: stock, recipes, suppliers and alerts','INVENTORY_STAFF'),(7,'Online ordering customer','CUSTOMER');
/*!40000 ALTER TABLE `roles` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `stock_alerts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_alerts` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `alert_type` enum('LOW_STOCK','OUT_OF_STOCK') COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `message` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `resolved` bit(1) NOT NULL,
  `resolved_at` datetime(6) DEFAULT NULL,
  `inventory_item_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FK3o106cg6yrntragpa5e0q3iny` (`inventory_item_id`),
  CONSTRAINT `FK3o106cg6yrntragpa5e0q3iny` FOREIGN KEY (`inventory_item_id`) REFERENCES `inventory_items` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `stock_alerts` WRITE;
/*!40000 ALTER TABLE `stock_alerts` DISABLE KEYS */;
/*!40000 ALTER TABLE `stock_alerts` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `suppliers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `suppliers` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `active` bit(1) NOT NULL,
  `address` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `contact_person` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(6) NOT NULL,
  `email` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `notes` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `phone` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `updated_at` datetime(6) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKeegixpn11chp14nb25tl3ucv0` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `suppliers` WRITE;
/*!40000 ALTER TABLE `suppliers` DISABLE KEYS */;
INSERT INTO `suppliers` VALUES (1,_binary '','14 Highlands Ave, Benguet','Rina Salazar','2026-12-13 08:41:16.466510','orders@dapitroasters.ph','Dapit Coffee Roasters','Single-origin beans, roasted weekly.','0917 555 0101','2026-12-13 08:41:16.466510'),(2,_binary '','88 Farm Road, Laguna','Mark Tan','2026-12-13 08:41:16.470509','sales@valleyfresh.ph','Valley Fresh Dairy','Fresh milk, butter, cream cheese, eggs.','0917 555 0102','2026-12-13 08:41:16.472025'),(3,_binary '','22B Commerce St, Metro Manila','Joy Lim','2026-12-13 08:41:16.476042','hello@sweetleaf.ph','Sweetleaf Syrups PH','Caramel, vanilla, chocolate and fruit syrups.','0917 555 0103','2026-12-13 08:41:16.476042'),(4,_binary '','55 Baker Lane, Cavite','Ella Cruz','2026-12-13 08:41:16.482079','support@bakeandbrew.ph','Bake & Brew Supply','Flour, sugar, matcha and dry goods.','0917 555 0104','2026-12-13 08:41:16.482079'),(5,_binary '','9 Industrial Park, Bulacan','Ronnie Uy','2026-12-13 08:41:16.487254','orders@ecopack.ph','EcoPack Solutions','Paper cups, lids and packaging.','0917 555 0105','2026-12-13 08:41:16.487254'),(6,_binary '','Public Market, Dapit','Lito Garcia','2026-12-13 08:41:16.492252','orders@poblacionfresh.ph','Poblacion Fresh Market','Fresh meat, vegetables and daily produce.','0917 555 0106','2026-12-13 08:41:16.492252');
/*!40000 ALTER TABLE `suppliers` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `system_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `system_settings` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `setting_key` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `setting_value` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `updated_at` datetime(6) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKnm18l4pyovtvd8y3b3x0l2y64` (`setting_key`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `system_settings` WRITE;
/*!40000 ALTER TABLE `system_settings` DISABLE KEYS */;
INSERT INTO `system_settings` VALUES (1,'Public shop display name','shop.name','Dapit Coffee','2026-12-13 08:41:21.324034'),(2,'Public brand tagline','shop.tagline','Your Favorite Coffee, Just a Few Clicks Away','2026-12-13 08:41:21.330067'),(3,'Pickup / store address','shop.address','123 Coffee Lane, Poblacion, Dapit, Philippines','2026-12-13 08:41:21.334059'),(4,'Public contact number','shop.contact','+63 917 123 4567','2026-12-13 08:41:21.336139'),(5,'Public email address','shop.email','hello@dapitcoffee.com','2026-12-13 08:41:21.340151'),(6,'Store operating hours','shop.hours','Monday - Sunday, 7:00 AM - 9:00 PM','2026-12-13 08:41:21.345085'),(7,'GCash account name shown at checkout','gcash.account_name','Dapit Coffee','2026-12-13 08:41:21.349736'),(8,'GCash mobile number shown at checkout','gcash.account_number','0917 123 4567','2026-12-13 08:41:21.353820'),(9,'Payment instructions shown to customers','gcash.instructions','Send the exact amount to the Dapit Coffee GCash account. Use your order reference as the GCash message. After paying, enter the GCash Reference ID below so our staff can verify your payment.','2026-12-13 08:41:21.357836'),(10,'Typical order preparation time','order.pickup_estimate','15 - 20 minutes','2026-12-13 08:41:21.361920'),(11,'Default minimum stock for new ingredients','inventory.default_minimum','500','2026-12-13 08:41:21.366934');
/*!40000 ALTER TABLE `system_settings` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `active` bit(1) NOT NULL,
  `address` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(6) NOT NULL,
  `email` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `updated_at` datetime(6) NOT NULL,
  `role_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK6dotkott2kjsp8vw4d0m25fb7` (`email`),
  KEY `FKp56c1712k691lhsyewcssf40f` (`role_id`),
  CONSTRAINT `FKp56c1712k691lhsyewcssf40f` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,_binary '','Dapit Coffee HQ','2026-12-13 08:41:14.352673','sysadmin@dapitcoffee.com','Maria Dapit','$2a$10$pyU86eUiXRId3gh5DD0tZuGvWAvMzBILcNPTr6216EgCG0KW3Zu7i','0917 000 0001','2026-12-13 08:41:14.353674',1),(2,_binary '','123 Coffee Lane, Dapit','2026-12-13 08:41:14.613369','admin@dapitcoffee.com','Carlos Dapit','$2a$10$lW4Nfg3rllL0mGMmIAazZOvEyAQxzw5IcdYitAxOx273goF4IWcMS','0917 000 0002','2026-12-13 08:41:14.613369',2),(3,_binary '','Dapit Coffee Store','2026-12-13 08:41:14.860254','staff@dapitcoffee.com','Andrea Reyes','$2a$10$8N0SUuh.I1pGz6lgAWW7i.0HgoY7NlfrmVDVl21MDiQKd0Os2ib42','0917 000 0003','2026-12-13 08:41:14.860254',3),(4,_binary '','Dapit Coffee Store','2026-12-13 08:41:15.121241','barista@dapitcoffee.com','Miguel Santos','$2a$10$6kfZxaIpGguicoCs6kioze41mnKQax8wrlui5IiXbmkUQ4ROl2Nuq','0917 000 0004','2026-12-13 08:41:15.121241',5),(5,_binary '','Dapit Coffee Store','2026-12-13 08:41:15.388996','cashier@dapitcoffee.com','Bea Villanueva','$2a$10$947TKZFDNdjDG7d15hwLiOTcs5wk55Ju2bHVRPXrkFJBWtKkRJ7re','0917 000 0005','2026-12-13 08:41:15.388996',4),(6,_binary '','Dapit Coffee Store','2026-12-13 08:41:15.659831','inventory@dapitcoffee.com','Nico Ramos','$2a$10$X/agr9rt789s.vRkwM22ceM1ulVMzbw2.qUBv7e6Cyy57B3DKVV1a','0917 000 0006','2026-12-13 08:41:15.659831',6),(7,_binary '','Brgy. Poblacion, Dapit','2026-12-13 08:41:15.900875','customer@example.com','Liza Mendoza','$2a$10$sByhMTfOQXfhQxVsVYuRye6atm5eIKBVgzdXs.ahrrZnfCHmnkV2q','0918 111 2233','2026-12-13 08:41:15.900875',7),(8,_binary '','Brgy. San Jose, Dapit','2026-12-13 08:41:16.228988','juan@example.com','Juan Dela Cruz','$2a$10$HzW9t0i8JUx0Bxm4zYkg0OMLn9QrmI7O8rDUeOCnI8dOfgsZOL4/G','0919 222 3344','2026-12-13 08:41:16.228988',7);
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

