module.exports = {
  apps: [
    {
      name: "plandeka-shop",
      script: "artifacts/api-server/dist/index.mjs",
      // .env supplies DATABASE_URL, PORT, Clerk keys, etc. Vars set in `env`
      // below win over .env (Node does not override existing variables).
      node_args: "--enable-source-maps --env-file=.env",
      cwd: __dirname,
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      max_memory_restart: "512M",
      env: {
        NODE_ENV: "production",
        SERVE_STATIC: "true",
      },
      out_file: "logs/plandeka-out.log",
      error_file: "logs/plandeka-err.log",
      merge_logs: true,
      time: true,
    },
    {
      // Daily database backup into backups/ (keeps the newest 30).
      // Runs once when started, then every day at 03:00 local time.
      name: "plandeka-backup",
      script: "scripts/db-backup.mjs",
      cwd: __dirname,
      instances: 1,
      exec_mode: "fork",
      autorestart: false,
      cron_restart: "0 3 * * *",
      watch: false,
      out_file: "logs/backup-out.log",
      error_file: "logs/backup-err.log",
      merge_logs: true,
    },
  ],
};
