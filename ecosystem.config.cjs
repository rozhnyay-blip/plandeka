module.exports = {
  apps: [
    {
      name: "plandeka-shop",
      script: "artifacts/api-server/dist/index.mjs",
      node_args: "--enable-source-maps",
      cwd: __dirname,
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      max_memory_restart: "512M",
      env: {
        NODE_ENV: "production",
        SERVE_STATIC: "true",
        PORT: 3000,
      },
      out_file: "logs/plandeka-out.log",
      error_file: "logs/plandeka-err.log",
      merge_logs: true,
      time: true,
    },
  ],
};
