CREATE DATABASE IF NOT EXISTS `ibm_catalogue`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `ibm_catalogue`;

CREATE TABLE IF NOT EXISTS `courses` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NOT NULL,
  `code` VARCHAR(50) NOT NULL,
  `effort` VARCHAR(100) NULL,
  `level` VARCHAR(100) NULL,
  `topic` VARCHAR(255) NULL,
  `premium` BOOLEAN NOT NULL DEFAULT FALSE,
  `finalExam` VARCHAR(50) NULL,
  `comments` TEXT NULL,
  `featured_for_smash` BOOLEAN NOT NULL DEFAULT FALSE,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_courses_code_name` (`code`, `name`),
  KEY `idx_courses_code` (`code`),
  KEY `idx_courses_name` (`name`),
  KEY `idx_courses_level` (`level`),
  KEY `idx_courses_topic` (`topic`),
  KEY `idx_courses_premium` (`premium`),
  KEY `idx_courses_featured` (`featured_for_smash`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `guided_projects` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NOT NULL,
  `code` VARCHAR(50) NOT NULL,
  `difficulty` VARCHAR(100) NULL,
  `skills` VARCHAR(255) NULL,
  `featured_for_smash` BOOLEAN NOT NULL DEFAULT FALSE,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_guided_projects_code_name` (`code`, `name`),
  KEY `idx_guided_projects_code` (`code`),
  KEY `idx_guided_projects_name` (`name`),
  KEY `idx_guided_projects_difficulty` (`difficulty`),
  KEY `idx_guided_projects_skills` (`skills`),
  KEY `idx_guided_projects_featured` (`featured_for_smash`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
