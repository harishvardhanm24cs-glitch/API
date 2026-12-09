-- Run as a privileged MySQL user (e.g. root) after replacing the password placeholders.
-- Do not commit real passwords to version control.

CREATE USER IF NOT EXISTS 'catalog_reader'@'localhost' IDENTIFIED BY '<READER_PASSWORD>';
CREATE USER IF NOT EXISTS 'catalog_reader'@'127.0.0.1' IDENTIFIED BY '<READER_PASSWORD>';
GRANT SELECT ON `ibm_catalogue`.`courses` TO 'catalog_reader'@'localhost';
GRANT SELECT ON `ibm_catalogue`.`guided_projects` TO 'catalog_reader'@'localhost';
GRANT SELECT ON `ibm_catalogue`.`courses` TO 'catalog_reader'@'127.0.0.1';
GRANT SELECT ON `ibm_catalogue`.`guided_projects` TO 'catalog_reader'@'127.0.0.1';

CREATE USER IF NOT EXISTS 'catalog_importer'@'localhost' IDENTIFIED BY '<IMPORTER_PASSWORD>';
CREATE USER IF NOT EXISTS 'catalog_importer'@'127.0.0.1' IDENTIFIED BY '<IMPORTER_PASSWORD>';
GRANT SELECT, INSERT, UPDATE ON `ibm_catalogue`.`courses` TO 'catalog_importer'@'localhost';
GRANT SELECT, INSERT, UPDATE ON `ibm_catalogue`.`guided_projects` TO 'catalog_importer'@'localhost';
GRANT SELECT, INSERT, UPDATE ON `ibm_catalogue`.`courses` TO 'catalog_importer'@'127.0.0.1';
GRANT SELECT, INSERT, UPDATE ON `ibm_catalogue`.`guided_projects` TO 'catalog_importer'@'127.0.0.1';

FLUSH PRIVILEGES;
