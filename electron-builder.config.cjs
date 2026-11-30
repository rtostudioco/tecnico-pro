module.exports = {
  appId: "com.rtostudio.tecnicopro",
  productName: "Técnico Pro",
  directories: {
    app: "release/installer-app",
    output: "release/installers",
  },
  // The desktop server is launched as a child Node process from resources/app/server.
  // Keep the staged app unpacked so its real filesystem path remains executable.
  asar: false,
  npmRebuild: false,
  files: ["**/*"],
  // electron-builder excludes nested node_modules by default. The standalone Next.js
  // server and the isolated Prisma CLI each own a dependency tree; stage both explicitly.
  extraResources: [
    {
      from: "release/installer-app/server/node_modules",
      to: "app/server/node_modules",
      filter: ["**/*"],
    },
    {
      from: "release/installer-app/server/prisma-cli",
      to: "app/server/prisma-cli",
      filter: ["**/*"],
    },
  ],
  artifactName: "${productName}-${version}-${os}-${arch}.${ext}",
  win: {
    target: ["nsis"],
  },
  nsis: {
    oneClick: false,
    perMachine: false,
    allowToChangeInstallationDirectory: true,
    createDesktopShortcut: true,
    createStartMenuShortcut: true,
    shortcutName: "Técnico Pro",
  },
  linux: {
    target: ["AppImage", "deb"],
    category: "Office",
    executableName: "tecnico-pro",
    maintainer: "RTO Studio",
    syncDesktopName: true,
  },
};
