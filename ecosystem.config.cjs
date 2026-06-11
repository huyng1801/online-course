module.exports = {
  apps: [
    {
      name: "online-course-api",
      cwd: "./backend",
      script: "./dist/main.js",
      env: {
        NODE_ENV: "production"
      }
    },
    {
      name: "online-course-web",
      cwd: "./frontend",
      script: "./node_modules/next/dist/bin/next",
      args: "start -p 3000",
      env: {
        NODE_ENV: "production",
        FRONTEND_PORT: "3000"
      }
    }
  ]
};
