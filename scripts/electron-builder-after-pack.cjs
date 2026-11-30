const fs = require("node:fs/promises");
const path = require("node:path");

module.exports = async function copyPrismaCliRuntime(context) {
  const source = path.resolve(process.cwd(), "release", "installer-app", "server", "prisma-cli");
  const destination = path.join(context.appOutDir, "resources", "app", "server", "prisma-cli");
  const entrypoint = path.join(source, "node_modules", "prisma", "build", "index.js");

  await fs.access(entrypoint);
  await fs.rm(destination, { recursive: true, force: true });
  await fs.mkdir(path.dirname(destination), { recursive: true });
  await fs.cp(source, destination, { recursive: true, dereference: true });
  await fs.access(path.join(destination, "node_modules", "prisma", "build", "index.js"));

  console.log("Copied isolated Prisma CLI runtime into packaged Electron app:", destination);
};
