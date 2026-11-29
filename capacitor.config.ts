import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "local.leonardo.secrets",
  appName: "Léonard de Vinci",
  webDir: "apps/web/dist",
  server: {
    androidScheme: "https",
    cleartext: true
  },
  plugins: {
    CapacitorNodeJS: {
      nodeDir: "nodejs",
      startMode: "auto"
    }
  }
};

export default config;
