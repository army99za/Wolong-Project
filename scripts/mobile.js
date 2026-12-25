import { mkdirSync, copyFileSync, cpSync } from "node:fs";
import { execSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { basename } from "node:path";
mkdirSync("mobile/build", { recursive: true });
mkdirSync("dist", { recursive: true });
// A previous Flutter build can leave locked assets on Windows.
const output = mkdtempSync("mobile/build/widgetbook-");
mkdirSync("mobile/assets", { recursive: true });
for (const s of ["latin", "thai"]) {
  const name = "kanit-" + s + "-400-normal.woff";
  copyFileSync(
    "node_modules/@fontsource/kanit/files/" + name,
    "mobile/assets/" + name,
  );
}
copyFileSync("docs/attendance-review.example.json", "mobile/assets/cases.json");
copyFileSync("design/tokens.json", "mobile/assets/tokens.json");
copyFileSync(
  "node_modules/@fontsource/kanit/LICENSE",
  "dist/Kanit-LICENSE.txt",
);
execSync(
  "flutter build web --release --no-web-resources-cdn --base-href /widgetbook/ --output=build/" +
    basename(output),
  { cwd: "mobile", stdio: "inherit" },
);
cpSync(output, "dist/widgetbook", { recursive: true });
