export const finalTables = {
  report_versions: {
    columns: ['id','document_id','version_no','created_at','measurement_mm','recommendation','is_signed'],
    sql: `CREATE TABLE report_versions(id INTEGER PRIMARY KEY, document_id TEXT, version_no INTEGER, created_at TEXT, measurement_mm INTEGER, recommendation TEXT, is_signed INTEGER);
      INSERT INTO report_versions VALUES
      (413,'MR-041',3,'2026-11-25 22:11',18,'REOPEN',0),(411,'MR-041',1,'2026-11-24 09:00',17,'KEEP_CLOSED',0),
      (412,'MR-041',2,'2026-11-25 14:00',18,'KEEP_CLOSED',1),(401,'MR-040',1,'2026-11-25 15:30',9,'REOPEN',1),
      (414,'MR-041',4,'2026-11-26 08:00',18,'REOPEN',0);`,
  },
  signature_registry: {
    columns: ['report_version_id','status','verified_at'],
    sql: `CREATE TABLE signature_registry(report_version_id INTEGER,status TEXT,verified_at TEXT);
      INSERT INTO signature_registry VALUES (412,'VERIFIED','2026-11-26 12:20'),(413,'UNSIGNED',NULL),(401,'VERIFIED','2026-11-25 16:00');`,
  },
  audit_events: {
    columns: ['id','report_version_id','account_id','terminal_id','occurred_at','action'],
    sql: `CREATE TABLE audit_events(id INTEGER PRIMARY KEY,report_version_id INTEGER,account_id INTEGER,terminal_id TEXT,occurred_at TEXT,action TEXT);
      INSERT INTO audit_events VALUES (51,413,1,'ENG-2','2026-11-25 22:11','EDIT'),(52,413,2,'ARCH-1','2026-11-25 22:30','VIEW'),
      (53,414,2,'ARCH-1','2026-11-26 08:00','EXPORT'),(50,412,2,'ARCH-1','2026-11-25 14:00','PUBLISH');`,
  },
  user_accounts: {
    columns: ['id','account_name'],
    sql: `CREATE TABLE user_accounts(id INTEGER PRIMARY KEY,account_name TEXT); INSERT INTO user_accounts VALUES (1,'shared_editor'),(2,'archive_desk');`,
  },
  terminal_sessions: {
    columns: ['id','terminal_id','employee_id','started_at','ended_at'],
    sql: `CREATE TABLE terminal_sessions(id INTEGER PRIMARY KEY,terminal_id TEXT,employee_id INTEGER,started_at TEXT,ended_at TEXT);
      INSERT INTO terminal_sessions VALUES (71,'ENG-2',3,'2026-11-25 21:57','2026-11-25 22:19'),
      (72,'ARCH-1',2,'2026-11-25 21:45','2026-11-25 22:40'),(73,'ENG-2',4,'2026-11-25 22:19','2026-11-25 22:45'),
      (74,'ENG-2',1,'2026-11-25 21:00','2026-11-25 21:50');`,
  },
  acceptances: {
    columns: ['id','project_id','signed_by','signed_at'],
    sql: `CREATE TABLE acceptances(id INTEGER PRIMARY KEY,project_id TEXT,signed_by INTEGER,signed_at TEXT);
      INSERT INTO acceptances VALUES (81,'BR-01',3,'2026-11-24 12:00'),(82,'BR-02',2,'2026-11-23 10:00');`,
  },
  defects: {
    columns: ['id','project_id','category','found_at','resolved_at'],
    sql: `CREATE TABLE defects(id INTEGER PRIMARY KEY,project_id TEXT,category TEXT,found_at TEXT,resolved_at TEXT);
      INSERT INTO defects VALUES (91,'BR-01','JOINT','2026-11-23 08:00',NULL),(92,'BR-01','JOINT','2026-11-23 10:00','2026-11-25 08:00'),
      (93,'BR-01','LIGHTING','2026-11-22 14:00','2026-11-24 11:00'),(94,'BR-01','DRAINAGE','2026-11-24 14:00',NULL),
      (95,'BR-01','DRAINAGE','2026-11-23 16:00',NULL),(96,'BR-02','JOINT','2026-11-22 09:00',NULL);`,
  },
  inspection_entries: {
    columns: ['defect_id','checked_at'],
    sql: `CREATE TABLE inspection_entries(defect_id INTEGER,checked_at TEXT); INSERT INTO inspection_entries VALUES
      (91,'2026-11-23 08:00'),(91,'2026-11-26 08:00'),(92,'2026-11-23 10:00'),(92,'2026-11-25 08:00'),
      (93,'2026-11-24 11:00'),(95,'2026-11-26 09:00');`,
  },
  maintenance_schedule: {
    columns: ['id','created_at','scheduled_for'],
    sql: `CREATE TABLE maintenance_schedule(id INTEGER PRIMARY KEY,created_at TEXT,scheduled_for TEXT);
      INSERT INTO maintenance_schedule VALUES (31,'2026-11-23 09:00','2026-11-25 23:17'),(32,'2026-11-22 08:00','2026-11-24 09:00');`,
  },
  power_events: {
    columns: ['id','schedule_id','occurred_at','event_type'],
    sql: `CREATE TABLE power_events(id INTEGER PRIMARY KEY,schedule_id INTEGER,occurred_at TEXT,event_type TEXT);
      INSERT INTO power_events VALUES (1,31,'2026-11-25 23:17','POWER_OFF'),(2,31,'2026-11-25 23:26','POWER_ON'),(3,32,'2026-11-24 09:00','POWER_OFF');`,
  },
  council_agenda: {
    columns: ['project_id','report_version_id'],
    sql: `CREATE TABLE council_agenda(project_id TEXT,report_version_id INTEGER);
      INSERT INTO council_agenda VALUES ('BR-01',413),('BR-02',401);`,
  },
  council_deadlines: {
    columns: ['project_id','request_deadline','vote_at'],
    sql: `CREATE TABLE council_deadlines(project_id TEXT,request_deadline TEXT,vote_at TEXT);
      INSERT INTO council_deadlines VALUES ('BR-01','2026-11-27 12:00','2026-11-29 16:00'),('BR-02','2026-11-28 12:00','2026-11-30 16:00');`,
  },
}
