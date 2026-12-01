// Fait lire à npm le moteur Node.js pour Android depuis un fichier déjà téléchargé
// (vendor/capacitor-nodejs.tgz), après contrôle de l'empreinte inscrite dans package-lock.json.
// Utilisé par la fabrication de l'APK : modifie package.json et package-lock.json sur place.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const LOCAL = "file:vendor/capacitor-nodejs.tgz";
const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
const entry = lock.packages["node_modules/capacitor-nodejs"];
const digest = createHash("sha512").update(readFileSync("vendor/capacitor-nodejs.tgz")).digest("base64");
if (`sha512-${digest}` !== entry.integrity) {
  throw new Error("capacitor-nodejs.tgz ne correspond pas à l'empreinte attendue.");
}
const manifest = JSON.parse(readFileSync("package.json", "utf8"));
manifest.devDependencies["capacitor-nodejs"] = LOCAL;
lock.packages[""].devDependencies["capacitor-nodejs"] = LOCAL;
entry.resolved = LOCAL;
writeFileSync("package.json", `${JSON.stringify(manifest, null, 2)}\n`);
writeFileSync("package-lock.json", `${JSON.stringify(lock, null, 2)}\n`);
console.log("Empreinte vérifiée : npm utilisera le fichier local.");
