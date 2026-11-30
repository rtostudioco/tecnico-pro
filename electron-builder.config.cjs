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
  },
};
